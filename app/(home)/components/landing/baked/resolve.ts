import "server-only";
import type { ScenesConfig } from "../sections/hero/scenes/config";
import scenes from "../sections/hero/scenes/hero-scenes.json";
import type { ClipSpec, HeroTilesConfig } from "../sections/hero/tiles/config";
import tiles from "../sections/hero/tiles/hero-tiles.json";
import { previewOf } from "../sections/hero/tiles/previews";
import {
  type BentoSlot,
  SAVED_BENTO,
} from "../sections/whats-inside/bento-clips";
import { BEAT_FADE, cardTiming } from "../ui/clip-timing";
import saved from "./clips.json";
import { configHash } from "./fingerprint";
import { type Grain, grainOf } from "./grain";
import {
  type BakedClips,
  BENTO_CLIP_IDS,
  CLIP_JOBS,
  type ClipJob,
  heroClipId,
  REEL_CLIP_ID,
  type RemixJob,
  type Size,
} from "./jobs";
import { type ShaderKind, shaderOf } from "./shaders";

// What the page needs to know to show a clip, worked out on the server: the
// browser gets a few file names instead of the registry manifest, the configs
// and Remotion.

const FPS = 30;
const FILES = "/landing/clips/";

/** Both codecs of one rendition, by URL. */
export type ClipFile = Size & { av1: string; h264: string };

export type VideoClip = {
  kind: "video";
  id: string;
  background?: string;
  /** Width over height of the box the clip is laid out in. */
  ratio: number;
  /** Seconds into the file: the frame shown under reduced motion. */
  still: number;
  /** From the narrowest to the widest. */
  files: ClipFile[];
  /** The AV1 files have ten bits a channel. */
  deep?: boolean;
  /** Drawn over the video, which is filmed without it. */
  grain?: Grain;
  /** The clips of a remix, one after another. */
  beats?: {
    /** Seconds. */
    lengths: number[];
    /** Each fades out over this many of its last seconds. */
    fade: number;
    /** How strong the grain is in each. */
    grain: number[];
  };
};

export type ShaderClip = {
  kind: "shader";
  id: string;
  background: string;
  shader: ShaderKind;
  props: Record<string, unknown>;
  zoom: number;
  /** Seconds of the shader's own time. */
  start: number;
  still: number;
};

/** Changed since it was filmed, so the browser plays the components live. */
export type LiveClip = { kind: "live"; id: string; background?: string };

export type LandingClip = VideoClip | ShaderClip | LiveClip;

const baked: BakedClips = saved;

function backgroundOf(job: ClipJob) {
  if (job.kind === "card") return job.spec.background;
  return job.kind === "reel" ? job.reel.clips[0].background : undefined;
}

function remix({ specs, beats }: RemixJob): Pick<VideoClip, "grain" | "beats"> {
  const grains = specs.map((spec) => {
    const grain = grainOf(spec);
    return grain?.kind === "film" ? grain : undefined;
  });
  return {
    // One pattern does for all of them.
    grain: grains.find(Boolean),
    beats: {
      lengths: beats.map((beat) => beat / FPS),
      fade: BEAT_FADE / FPS,
      grain: grains.map((grain) => grain?.opacity ?? 0),
    },
  };
}

function filmed(id: string): VideoClip | LiveClip {
  const job = CLIP_JOBS.find((item) => item.id === id);
  const clip = baked[id];
  if (!job || clip?.config !== configHash(job)) {
    return { kind: "live", id, background: job && backgroundOf(job) };
  }
  const { frame = job.renditions[0] } = job.renditions[0];
  return {
    kind: "video",
    id,
    background: backgroundOf(job),
    ratio: frame.width / frame.height,
    // The reel's file starts at its still.
    still: job.kind === "reel" ? 0 : job.stillFrame / FPS,
    files: clip.files.map((file) => ({
      ...file,
      av1: FILES + file.av1,
      h264: FILES + file.h264,
    })),
    deep: job.encoding.deep,
    ...(job.kind === "card" && { grain: grainOf(job.spec) }),
    ...(job.kind === "remix" && remix(job)),
  };
}

function card(id: string, spec: ClipSpec): LandingClip {
  const live = shaderOf(spec);
  if (!live) return filmed(id);
  return {
    kind: "shader",
    id,
    background: spec.background,
    shader: live.shader,
    props: { ...live.props, ...previewOf(spec.name).defaults, ...spec.props },
    zoom: spec.zoom,
    start: spec.start / FPS,
    still: (spec.start + cardTiming(spec).stillFrame) / FPS,
  };
}

/** By scenario, then by slot. */
export const heroClips: LandingClip[][] = (scenes as ScenesConfig).live.map(
  (slots, scenario) =>
    slots.map((spec, slot) => card(heroClipId(scenario, slot), spec)),
);

export function bentoClip(slot: BentoSlot | "typography"): LandingClip {
  const id = BENTO_CLIP_IDS[slot];
  return slot === "typography" ? filmed(id) : card(id, SAVED_BENTO[slot]);
}

/** The reel in the headline's tile; the tile itself is drawn by the page. */
export type ReelTileClip = {
  clip: VideoClip | LiveClip;
  /** Of the tile's side. */
  radius: number;
  /** Degrees. */
  tilt: number;
  /** The wobble after each cut, in degrees and seconds. */
  sway: { amount: number; beat: number; phase: number };
};

export function reelTile(): ReelTileClip {
  const { video } = tiles as HeroTilesConfig;
  const job = CLIP_JOBS.find((item) => item.kind === "reel");
  const cut = job ? Math.round(job.reel.transitionFrames / 2) : 0;
  return {
    clip: filmed(REEL_CLIP_ID),
    radius: job?.reel.clips[0].radius ?? 0.25,
    tilt: video.tilt,
    sway: {
      amount: video.sway,
      beat: video.beat / FPS,
      // How far into a beat the file starts: a cut falls in the middle of its
      // transition.
      phase: ((job?.stillFrame ?? 0) + cut) / FPS,
    },
  };
}
