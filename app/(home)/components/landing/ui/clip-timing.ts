import type { ClipSpec } from "../sections/hero/tiles/config";
import { nativeDuration } from "../sections/hero/tiles/previews";

// How long the landing's clips last, in 30 fps frames: the live player and
// the videos rendered from the same clips (../baked/jobs.ts) keep one
// schedule.

/** Composition pixels per CSS pixel of the box a clip fills. */
export const CLIP_DENSITY = 2;

export type ClipTiming = {
  durationInFrames: number;
  /** The frame shown under reduced motion. */
  stillFrame: number;
};

const CARD_RUN = 300;
/** A clip that ends holds its last frame this long before it starts over. */
const CARD_HOLD = 45;

export function cardTiming(spec: ClipSpec): ClipTiming {
  const native = nativeDuration(spec.name);
  return {
    durationInFrames:
      spec.end === "run" ? CARD_RUN : native - spec.start + CARD_HOLD,
    stillFrame: Math.round(native * 0.7),
  };
}

const BEAT_HOLD = 24;
/** The last frames of a beat, over which it fades out. */
export const BEAT_FADE = 6;

export function remixTiming(
  specs: ClipSpec[],
): ClipTiming & { beats: number[] } {
  const beats = specs.map(
    (spec) => Math.max(nativeDuration(spec.name) - spec.start, 1) + BEAT_HOLD,
  );
  return {
    beats,
    durationInFrames: beats.reduce((sum, beat) => sum + beat, 0),
    stillFrame: beats.length > 0 ? beats[0] - BEAT_HOLD : 0,
  };
}
