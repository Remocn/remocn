import { type ScenesConfig, VIDEO_FRAME } from "../sections/hero/scenes/config";
import scenes from "../sections/hero/scenes/hero-scenes.json";
import {
  type ClipSpec,
  type HeroTilesConfig,
  type Reel,
  resolveReel,
  TILE_SIZE,
} from "../sections/hero/tiles/config";
import tiles from "../sections/hero/tiles/hero-tiles.json";
import {
  type BentoClips,
  type BentoSlot,
  SAVED_BENTO,
} from "../sections/whats-inside/bento-clips";
import {
  CLIP_DENSITY,
  type ClipTiming,
  cardTiming,
  remixTiming,
} from "../ui/clip-timing";
import { shaderOf } from "./shaders";

// Everything the landing page plays as video, read from the same saved
// configs the lab edits. scripts/landing-clips.mts films each job once; the
// page looks the files up by id (./resolve.ts).

export type Size = { width: number; height: number };

/** One file of a clip, in pixels. */
export type Rendition = Size & {
  /**
   * The box the clip is laid out in, when that isn't the file itself: as wide
   * as the file and centered on it. A file shorter than the box crops it.
   */
  frame?: Size;
};

export type Codec = "av1" | "h264";

/** A constant rate factor for each codec: the lower, the closer to lossless. */
export type Encoding = Record<Codec, number> & {
  /**
   * Keeps every pixel as four. Video has one color for four pixels, which
   * smudges thin colored lettering; the browser averages the four back.
   */
  doubled?: boolean;
  /**
   * Ten bits a channel, in AV1 only: eight turn a soft glow on black into
   * rings. Costs the browser about half as much again to decode.
   */
  deep?: boolean;
};

type Job = ClipTiming & {
  id: string;
  renditions: Rendition[];
  encoding: Encoding;
};

export type CardJob = Job & { kind: "card"; spec: ClipSpec };
export type RemixJob = Job & {
  kind: "remix";
  specs: ClipSpec[];
  beats: number[];
};
export type ReelJob = Job & { kind: "reel"; reel: Reel };
export type ClipJob = CardJob | RemixJob | ReelJob;

/** What clips.json holds for each job id. */
export type BakedClips = Record<
  string,
  {
    config: string;
    source: string;
    /** From the narrowest to the widest; names in public/landing/clips. */
    files: (Size & Record<Codec, string>)[];
  }
>;

export const REEL_CLIP_ID = "hero-reel";

/** Both counted from zero. */
export const heroClipId = (scenario: number, slot: number) =>
  `hero-${scenario + 1}-${slot + 1}`;

export const BENTO_CLIP_IDS: Record<keyof BentoClips, string> = {
  typography: "bento-typography",
  transitions: "bento-transitions",
  captions: "bento-captions",
  backgrounds: "bento-backgrounds",
  numbers: "bento-numbers",
  productScenes: "bento-product-scenes",
  logoStings: "bento-logo-stings",
};

// Each was set by comparing the files with their lossless frames: the highest
// numbers at which the two still look the same.
const USUAL: Encoding = { av1: 52, h264: 24 };
const DOUBLED: Encoding = { ...USUAL, doubled: true };
/** Large lettering, or a scene too busy to show what it lost. */
const STURDY: Encoding = { av1: 57, h264: 26 };
/** Hairlines and dither, the first things to go. */
const DELICATE: Encoding = { av1: 44, h264: 22 };
/** Seen at half its size or less, so artifacts shrink with it. */
const REEL: Encoding = { av1: 58, h264: 28 };

const ENCODINGS: Record<string, Encoding> = {
  "caption-cube": STURDY,
  "caption-drop": STURDY,
  "caption-word-pop": STURDY,
  "centered-word-build": DOUBLED,
  "check-list": DOUBLED,
  "chromatic-wave": DOUBLED,
  "echo-stack": DELICATE,
  "github-stars": STURDY,
  "growth-line": { ...DOUBLED, deep: true },
  "logo-construct": { av1: 49, h264: 23 },
  "matrix-decode": DOUBLED,
  "multiplayer-cursors": STURDY,
  "perspective-marquee": STURDY,
  // Light on near-black: any less, and it falls into tinted blocks.
  "shader-caustics": { av1: 28, h264: 21 },
  "shader-text-reveal": DELICATE,
  "stripe-type": DOUBLED,
  "word-stream": STURDY,
};

function card(id: string, spec: ClipSpec, renditions: Rendition[]): CardJob[] {
  if (shaderOf(spec)) return [];
  return [
    {
      id,
      kind: "card",
      spec,
      renditions,
      encoding: ENCODINGS[spec.name] ?? USUAL,
      ...cardTiming(spec),
    },
  ];
}

const heroJobs = (scenes as ScenesConfig).live.flatMap((slots, scenario) =>
  slots.flatMap((spec, i) => {
    const box = VIDEO_FRAME[i + 1];
    return card(heroClipId(scenario, i), spec, [
      { width: box.width * CLIP_DENSITY, height: box.height * CLIP_DENSITY },
    ]);
  }),
);

/** A 16:9 clip in a file `width` pixels wide. */
function wide(width: number, height: number): Rendition {
  return { width, height, frame: { width, height: (width * 9) / 16 } };
}

// The bento boxes at twice their size on a large desktop, and at three times
// their size on a phone.
const PHONE = wide(918, 518);
const TILE = wide(496, 280);
const REMIX = wide(1128, 636);
/** The product tile only ever shows the middle of its clip. */
const STRIP = wide(1128, 374);
/** The backgrounds tile is taller than it is wide, and crops to match. */
const TALL = wide(1920, 1080);

function tile(slot: BentoSlot, renditions: Rendition[]) {
  return card(BENTO_CLIP_IDS[slot], SAVED_BENTO[slot], renditions);
}

const bentoJobs: ClipJob[] = [
  ...tile("transitions", [TILE, PHONE]),
  // Close to twice the pixels of the other tile, which the thin pink of its
  // current word needs at any size (see `doubled`).
  ...tile("captions", [PHONE]),
  ...tile("backgrounds", [TALL]),
  ...tile("numbers", [TILE, PHONE]),
  ...tile("productScenes", [PHONE, STRIP]),
  ...tile("logoStings", [TILE, PHONE]),
  {
    id: BENTO_CLIP_IDS.typography,
    kind: "remix",
    specs: SAVED_BENTO.typography,
    renditions: [PHONE, REMIX],
    encoding: { ...STURDY, deep: true },
    ...remixTiming(SAVED_BENTO.typography),
  },
];

const { video } = tiles as HeroTilesConfig;
const reel = resolveReel(tiles as HeroTilesConfig);

const reelJob: ReelJob = {
  id: REEL_CLIP_ID,
  kind: "reel",
  reel,
  // The tile is always tilted, so it takes a file larger than the pixels it
  // covers for its text to stay as sharp as live text.
  renditions: [
    { width: 208, height: 208 },
    { width: 416, height: 416 },
  ],
  encoding: REEL,
  durationInFrames: reel.durationInFrames,
  stillFrame: Math.round(video.beat * 0.7),
};

export const CLIP_JOBS: ClipJob[] = [
  ...(video.mode === "reel" ? [reelJob] : []),
  ...heroJobs,
  ...bentoJobs,
];

/** The clips a job films, in the order they play. */
export function clipSpecs(job: ClipJob): ClipSpec[] {
  if (job.kind === "card") return [job.spec];
  return job.kind === "remix" ? job.specs : job.reel.clips;
}

/** The names of the components a job films. */
export function clipNames(job: ClipJob): string[] {
  return clipSpecs(job).map(({ name }) => name);
}

/** The size a job is laid out in; its files are drawn at a scale of it. */
export function layoutOf(job: ClipJob, rendition: Rendition): Size {
  return job.kind === "reel"
    ? { width: TILE_SIZE, height: TILE_SIZE }
    : { width: rendition.width, height: rendition.height };
}

/** Clips whose grain or hairlines change with the size they are drawn at. */
const SIZE_BOUND = new Set(["shader-grain-gradient", "type-wall"]);

/**
 * Whether a frame of the reel's file (counted at 30 fps) has to be drawn at
 * the size the tile shows it, half the file's own, and doubled.
 */
export function drawnAtHalf(
  { reel, stillFrame }: ReelJob,
  frame: number,
): boolean {
  // The file starts at the still, and a cut falls in the middle of its
  // transition.
  const cut = Math.round(reel.transitionFrames / 2);
  const at = (frame + stillFrame + cut) % reel.durationInFrames;
  return SIZE_BOUND.has(reel.clips[Math.floor(at / reel.beat)].name);
}
