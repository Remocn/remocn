// `bun run landing:clips [--names hero-1-2,bento-numbers] [--all] [--check] [--frames dir] [--concurrency 6]`
//
// Films the clips the landing page plays (baked/jobs.ts) as looping videos in
// public/landing/clips and lists them in baked/clips.json. Without flags only
// what is out of date is filmed: clips whose config or component has changed.
// `--check` lists those and films nothing. `--frames` keeps the lossless
// frames in a folder, to compare the videos with.
//
// Needs an ffmpeg with SVT-AV1 and zscale in PATH; the one Remotion brings has
// only libaom, which leaves flat pale areas in tinted blocks at any quality.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { bundle } from "@remotion/bundler";
import {
  getCompositions,
  makeCancelSignal,
  openBrowser,
  renderFrames,
} from "@remotion/renderer";
import tailwind from "@tailwindcss/postcss";
import postcss from "postcss";
import baked from "../app/(home)/components/landing/baked/clips.json";
import { configHash } from "../app/(home)/components/landing/baked/fingerprint";
import {
  type BakedClips,
  CLIP_JOBS,
  type ClipJob,
  type Codec,
  clipNames,
  drawnAtHalf,
  layoutOf,
  type Rendition,
} from "../app/(home)/components/landing/baked/jobs";
import { sourceHash } from "../app/(home)/components/landing/baked/sources";
import { FPS } from "../app/(home)/components/landing/sections/hero/tiles/config";
import { previewScale } from "../lib/previews/frame-rate";
import type { Shot } from "../src/remotion/landing-clips-root";
import { tsconfigWebpackAlias } from "./tsconfig-webpack-alias.mts";

const flag = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
};
const root = process.cwd();
const temp = path.join(root, "out/.landing-clips");
const clipsDir = path.join(root, "public/landing/clips");
const manifestFile = path.join(
  root,
  "app/(home)/components/landing/baked/clips.json",
);
const framesDir = path.resolve(flag("frames") ?? path.join(temp, "frames"));
const concurrency = Number(flag("concurrency") ?? "6");
const rate = FPS * previewScale(FPS);
const manifest: BakedClips = { ...(baked as BakedClips) };

/** Why a clip has to be filmed again, when it does. */
function outdated(job: ClipJob): string | undefined {
  const clip = manifest[job.id];
  if (!clip) return "not filmed yet";
  if (clip.config !== configHash(job)) return "its config changed";
  if (clip.source !== sourceHash(job)) return "its code changed";
  const files = clip.files.flatMap(({ av1, h264 }) => [av1, h264]);
  if (!files.every((file) => existsSync(path.join(clipsDir, file)))) {
    return "a file is missing";
  }
}

const only = flag("names")?.split(",");
const jobs = CLIP_JOBS.filter((job) =>
  only
    ? only.includes(job.id)
    : process.argv.includes("--all") || outdated(job),
);
for (const job of jobs) {
  console.log(`${job.id}: ${outdated(job) ?? "up to date"}`);
}
if (process.argv.includes("--check")) process.exit(jobs.some(outdated) ? 1 : 0);

/** The entries of `registry/__index__.tsx` for `names`, as a module of its own. */
function registrySubset(names: string[]): string {
  const index = readFileSync(path.join(root, "registry/__index__.tsx"), "utf8");
  const entries = names.map((name) => {
    const quoted = index.indexOf(`\n  ${JSON.stringify(name)}: {\n`);
    const start = quoted === -1 ? index.indexOf(`\n  ${name}: {\n`) : quoted;
    if (start === -1) throw new Error(`No preview named "${name}"`);
    return index.slice(start + 1, index.indexOf("\n  },\n", start) + 5);
  });
  const file = path.join(temp, "registry-subset.tsx");
  writeFileSync(
    file,
    `import type { RegistryEntry } from "@/registry/__index__";

const registry: Record<string, RegistryEntry> = {
${entries.join("\n")}
};

export default registry;
`,
  );
  return file;
}

/** What a clip inherits from the site: its stylesheet and its font. */
async function siteFiles(): Promise<string> {
  const dir = path.join(temp, "public");
  mkdirSync(dir, { recursive: true });
  const from = path.join(root, "app/globals.css");
  const to = path.join(dir, "site.css");
  const { css } = await postcss([tailwind()]).process(
    readFileSync(from, "utf8"),
    { from, to },
  );
  writeFileSync(to, css);
  copyFileSync(
    path.join(
      root,
      "node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
    ),
    path.join(dir, "geist-sans.woff2"),
  );
  return dir;
}

/** Everything a job is drawn at: its files and, for the reel, their halves. */
function shotsOf(job: ClipJob): Shot[] {
  const sizes: Rendition[] = [...job.renditions];
  if (job.kind === "reel") {
    for (const { width, height } of job.renditions) {
      if (sizes.some((size) => size.width === width / 2)) continue;
      sizes.push({ width: width / 2, height: height / 2 });
    }
  }
  return sizes.map((size) => {
    const layout = layoutOf(job, size);
    return {
      id: `${job.id}-${size.width}`,
      job,
      frame: size.frame ?? layout,
      ...layout,
      scale: size.width / layout.width,
    };
  });
}

function frameFile(shot: string, frame: number) {
  return path.join(framesDir, shot, `${String(frame).padStart(5, "0")}.png`);
}

/**
 * The frames of one file, as a list for ffmpeg. The still at the end of a clip
 * becomes a single long frame, so the browser has nothing to decode in it.
 *
 * The reel keeps every frame. Chrome takes a page with several videos for a
 * video call and draws all of it at the rate of the fastest one, averaged over
 * the last frames. A long frame makes a clip look slow, and the reel, always on
 * screen next to the cards, is what keeps the page at 60 fps while they rest.
 */
function frameList(job: ClipJob, { width }: Rendition): string {
  const files = Array.from(
    { length: (job.durationInFrames * rate) / FPS },
    (_, i) => {
      const half = job.kind === "reel" && drawnAtHalf(job, (i * FPS) / rate);
      return frameFile(`${job.id}-${half ? width / 2 : width}`, i);
    },
  );
  const closing = files.length - 1;
  const last = readFileSync(files[closing]);
  let still = closing;
  if (job.kind !== "reel") {
    while (still > 0 && readFileSync(files[still - 1]).equals(last)) still -= 1;
  }
  const lines = ["ffconcat version 1.0"];
  const add = (file: string, frames: number) =>
    lines.push(
      `file '${file}'`,
      `option framerate ${rate}`,
      `duration ${(frames / rate).toFixed(6)}`,
    );
  for (const file of files.slice(0, still)) add(file, 1);
  if (still < closing) add(files[still], closing - still);
  // ffmpeg ignores the duration of the last entry, so it gets an ordinary one.
  add(files[closing], 1);
  const list = path.join(temp, `${job.id}-${width}.txt`);
  writeFileSync(list, `${lines.join("\n")}\n`);
  return list;
}

const run = promisify(execFile);

const ENCODERS: Record<Codec, string> = {
  // Variance boost spends more on faint detail: hairlines, soft edges, paper.
  // The temporal filter would leave the first frame in blocks.
  av1: "-c:v libsvtav1 -preset 2 -svtav1-params enable-variance-boost=1:variance-boost-strength=3:variance-octile=4:enable-tf=0",
  // The tune is for the same faint detail. With B-frames the long closing
  // frame would give the stream a wrong duration.
  h264: "-c:v libx264 -preset slower -tune stillimage -bf 0",
};

async function checkFfmpeg() {
  const lists = await Promise.all(
    ["-encoders", "-filters"].map((list) =>
      run("ffmpeg", ["-hide_banner", list]).then(
        ({ stdout }) => stdout,
        () => "",
      ),
    ),
  );
  const missing = ["libsvtav1", "libx264", "zscale"].filter(
    (part) => !lists.some((list) => list.includes(` ${part} `)),
  );
  if (missing.length > 0) {
    throw new Error(`No ffmpeg with ${missing.join(" and ")} in PATH`);
  }
}

/** Encodes a list of frames, and names the file after its content. */
async function encode(
  list: string,
  { encoding }: ClipJob,
  { width, height }: Rendition,
  codec: Codec,
): Promise<string> {
  const out = `${list}.${codec}.mp4`;
  const side = encoding.doubled ? 2 : 1;
  const pixels = encoding.deep && codec === "av1" ? "yuv420p10le" : "yuv420p";
  const filters = [
    // Doubles what is kept doubled: such a clip, and the reel's halves.
    `scale=${width * side}:${height * side}:flags=neighbor`,
    "zscale=matrixin=gbr:primariesin=709:transferin=iec61966-2-1:rangein=full:matrix=709:primaries=709:transfer=iec61966-2-1:range=limited",
  ];
  await run("ffmpeg", [
    ..."-loglevel error -y -f concat -safe 0 -i".split(" "),
    list,
    "-vf",
    filters.join(","),
    ...`-pix_fmt ${pixels} -fps_mode passthrough`.split(" "),
    ...`-enc_time_base 1:${rate} -video_track_timescale ${rate}`.split(" "),
    ...`${ENCODERS[codec]} -crf ${encoding[codec]} -g 900`.split(" "),
    ..."-movflags +faststart -an".split(" "),
    out,
  ]);
  const hash = createHash("sha256").update(readFileSync(out)).digest("hex");
  const name = `${path.basename(list, ".txt")}.${hash.slice(0, 8)}.${codec}.mp4`;
  renameSync(out, path.join(clipsDir, name));
  return name;
}

/** Lists the clips in the order of the jobs, without the ones that are gone. */
function saveManifest() {
  const clips = CLIP_JOBS.flatMap(({ id }) =>
    manifest[id] ? [[id, manifest[id]]] : [],
  );
  writeFileSync(
    manifestFile,
    `${JSON.stringify(Object.fromEntries(clips), null, 2)}\n`,
  );
}

const seconds = (since: number) => ((Date.now() - since) / 1000).toFixed(0);

if (jobs.length > 0) {
  await checkFfmpeg();
  mkdirSync(temp, { recursive: true });
  mkdirSync(clipsDir, { recursive: true });
  const names = [...new Set(jobs.flatMap(clipNames))];
  const serveUrl = await bundle({
    entryPoint: path.join(root, "src/remotion/landing-clips-root.tsx"),
    publicDir: await siteFiles(),
    webpackOverride: (config) => ({
      ...config,
      resolve: {
        ...config.resolve,
        alias: [
          {
            name: "@/lib/previews",
            alias: registrySubset(names),
            onlyModule: true,
          },
          ...Object.entries(config.resolve?.alias ?? {}).map(
            ([name, alias]) => ({
              name: name.replace(/\$$/, ""),
              alias: alias as string,
              onlyModule: name.endsWith("$"),
            }),
          ),
          ...tsconfigWebpackAlias(root),
        ],
      },
    }),
  });
  const browser = await openBrowser("chrome", {
    chromiumOptions: { gl: "angle" },
  });
  const inputProps = { shots: jobs.flatMap(shotsOf) };
  try {
    const compositions = await getCompositions(serveUrl, {
      inputProps,
      puppeteerInstance: browser,
    });
    for (const job of jobs) {
      const started = Date.now();
      const shots = shotsOf(job);
      for (const shot of shots) {
        const composition = compositions.find(({ id }) => id === shot.id);
        if (!composition) throw new Error(`No composition for ${shot.id}`);
        mkdirSync(path.join(framesDir, shot.id), { recursive: true });
        // A component that throws leaves renderFrames waiting for good.
        const { cancelSignal, cancel } = makeCancelSignal();
        const deadline = setTimeout(
          cancel,
          60_000 + composition.durationInFrames * 1_000,
        );
        await renderFrames({
          cancelSignal,
          serveUrl,
          composition,
          inputProps,
          outputDir: null,
          imageFormat: "png",
          scale: shot.scale,
          concurrency,
          puppeteerInstance: browser,
          chromiumOptions: { gl: "angle" },
          onStart: () => undefined,
          onFrameUpdate: () => undefined,
          onFrameBuffer: (buffer, frame) =>
            writeFileSync(frameFile(shot.id, frame), buffer),
        }).finally(() => clearTimeout(deadline));
      }
      const filmed = seconds(started);
      const files = await Promise.all(
        job.renditions.map(async (rendition) => {
          const list = frameList(job, rendition);
          const [av1, h264] = await Promise.all([
            encode(list, job, rendition, "av1"),
            encode(list, job, rendition, "h264"),
          ]);
          return {
            width: rendition.width,
            height: rendition.height,
            av1,
            h264,
          };
        }),
      );
      manifest[job.id] = {
        config: configHash(job),
        source: sourceHash(job),
        files,
      };
      saveManifest();
      if (!flag("frames")) {
        for (const { id } of shots) {
          rmSync(path.join(framesDir, id), { recursive: true });
        }
      }
      const kilobytes = files.flatMap(({ av1, h264 }) =>
        [av1, h264].map((file) =>
          Math.round(statSync(path.join(clipsDir, file)).size / 1024),
        ),
      );
      console.log(
        `${job.id}: filmed in ${filmed} s, done in ${seconds(started)} s, ${kilobytes.join(" / ")} KB`,
      );
    }
  } finally {
    await browser.close({ silent: true });
    rmSync(serveUrl, { recursive: true, force: true });
    rmSync(temp, { recursive: true, force: true });
  }
}

// Removed after every run, since a clip can also just be gone from the page.
saveManifest();
const used = new Set(
  CLIP_JOBS.flatMap(({ id }) =>
    (manifest[id]?.files ?? []).flatMap(({ av1, h264 }) => [av1, h264]),
  ),
);
for (const file of existsSync(clipsDir) ? readdirSync(clipsDir) : []) {
  if (!used.has(file)) rmSync(path.join(clipsDir, file));
}
