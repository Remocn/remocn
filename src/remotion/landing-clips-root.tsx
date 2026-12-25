import { loadFont as loadGeistMono } from "@remotion/google-fonts/GeistMono";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import {
  AbsoluteFill,
  Composition,
  continueRender,
  delayRender,
  Freeze,
  getInputProps,
  registerRoot,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { withoutGrain } from "@/app/(home)/components/landing/baked/grain";
import {
  type ClipJob,
  clipNames,
  clipSpecs,
  type Size,
} from "@/app/(home)/components/landing/baked/jobs";
import {
  Clip,
  preloadClip,
} from "@/app/(home)/components/landing/sections/hero/tiles/clips";
import { previewOf } from "@/app/(home)/components/landing/sections/hero/tiles/previews";
import { ReelContent } from "@/app/(home)/components/landing/sections/hero/tiles/video-tile";
import { RemixScene } from "@/app/(home)/components/landing/sections/whats-inside/type-remix";
import { previewScale } from "@/lib/previews/frame-rate";

// The landing's clips, drawn by the same components the live player uses.
// scripts/landing-clips.mts films them.

const FPS = 30;
const RATE = previewScale(FPS);

/** A job laid out for one of its files. */
export type Shot = Size & {
  id: string;
  job: ClipJob;
  frame: Size;
  /** The file's width over the layout's. */
  scale: number;
};

const { shots } = getInputProps() as { shots?: Shot[] };

const geistMono = loadGeistMono("normal", { subsets: ["latin"] });

// The page around a clip, as far as a clip inherits from it.
const root = document.documentElement;
root.classList.add("antialiased", "font-sans");
root.style.setProperty("--font-geist-sans", "GeistSans, Arial");
root.style.setProperty("--font-geist-mono", geistMono.fontFamily);

function loadStylesheet(href: string) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  document.head.append(link);
  return new Promise((resolve, reject) => {
    link.onload = resolve;
    link.onerror = reject;
  });
}

// The files come from scripts/landing-clips.mts.
const page = Promise.all([
  loadStylesheet(staticFile("site.css")),
  new FontFace("GeistSans", `url(${staticFile("geist-sans.woff2")})`, {
    weight: "100 900",
  })
    .load()
    .then((face) => document.fonts.add(face)),
  geistMono.waitUntilDone(),
]);

/**
 * A component that links its own font (`fontUrl`) asks for the font as it
 * mounts. Without the stylesheet in place by then there is nothing to wait for,
 * and the whole film is shot in the fallback font.
 */
function fontSheets(job: ClipJob): string[] {
  return clipSpecs(job).flatMap(({ name, props }) => {
    const { fontUrl } = { ...previewOf(name).defaults, ...props };
    return typeof fontUrl === "string" && fontUrl ? [fontUrl] : [];
  });
}

/**
 * Waits for whatever else holds the frame back: the fonts components load with
 * `loadFont()`. A component that measures its text does so once, as it mounts,
 * and before the font is in it would measure the fallback instead.
 */
async function othersDone(own: number) {
  while (window.remotion_delayRenderHandles.some((handle) => handle !== own)) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

/** The reel sits in the headline and inherits its type. */
const HEADLINE: CSSProperties = {
  fontSize: 124,
  lineHeight: 1,
  letterSpacing: "-0.05em",
};

function Scene({ job, frame }: { job: ClipJob; frame: Size }) {
  switch (job.kind) {
    case "card":
      return <Clip spec={withoutGrain(job.spec)} frame={frame} />;
    case "remix":
      return (
        <RemixScene
          specs={job.specs.map(withoutGrain)}
          {...frame}
          fade={false}
        />
      );
    case "reel":
      return (
        <AbsoluteFill style={HEADLINE}>
          <ReelContent reel={job.reel} />
        </AbsoluteFill>
      );
  }
}

/** Starts a looping scene at `from`, wrapping around at its end. */
function StartAt({ from, children }: { from: number; children: ReactNode }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return <Freeze frame={(frame + from) % durationInFrames}>{children}</Freeze>;
}

function Stage({ job, frame }: Pick<Shot, "job" | "frame">) {
  const { width, height } = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender(`load ${job.id}`));
  useEffect(() => {
    Promise.all([
      page,
      ...fontSheets(job).map(loadStylesheet),
      ...clipNames(job).map(preloadClip),
    ])
      .then(() => othersDone(handle))
      .then(() => setReady(true));
  }, [job, handle]);
  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);
  if (!ready) return null;
  const scene = <Scene job={job} frame={frame} />;
  return (
    <AbsoluteFill
      style={{ background: job.kind === "card" ? job.spec.background : "#000" }}
    >
      <div
        style={{
          position: "absolute",
          left: (width - frame.width) / 2,
          top: (height - frame.height) / 2,
          ...frame,
        }}
      >
        {/* The tile shows its first clip from the first paint, so the file
            starts at that moment too. */}
        {job.kind === "reel" ? (
          <StartAt from={job.stillFrame * RATE}>{scene}</StartAt>
        ) : (
          scene
        )}
      </div>
    </AbsoluteFill>
  );
}

function Root() {
  return (
    <>
      {(shots ?? []).map(({ id, job, frame, width, height }) => (
        <Composition
          key={id}
          id={id}
          component={Stage}
          defaultProps={{ job, frame }}
          width={width}
          height={height}
          fps={FPS * RATE}
          durationInFrames={job.durationInFrames * RATE}
        />
      ))}
    </>
  );
}

registerRoot(Root);
