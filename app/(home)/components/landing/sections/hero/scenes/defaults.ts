import type { ScenesConfig } from "./config";
import { DEFAULT_LIVE_CLIPS } from "./live-clips";

/** What the lab starts from. The page plays what the lab has saved. */
export const DEFAULT_SCENES_CONFIG: ScenesConfig = {
  frame: {
    float: 6,
    floatPeriod: 9,
    floatTilt: 1,
    parallax: 14,
    depthSpread: 0.6,
  },
  swap: {
    set: "live",
    mode: "sync",
    transition: "dither",
    stagger: 140,
    duration: 900,
    cell: 3,
    band: 0.28,
    passes: 1,
    dim: 0.25,
  },
  play: {
    speed: 1,
    loopGap: 1.2,
  },
  live: DEFAULT_LIVE_CLIPS,
};
