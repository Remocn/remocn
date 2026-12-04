export type BackgroundTiming = {
  delayFrames?: number;
  entranceFrames?: number;
  holdFrames?: number;
  exitFrames?: number;
};
export function backgroundTiming({
  delayFrames = 3.6,
  entranceFrames = 9.6,
  holdFrames = 70.2,
  exitFrames = 5.4,
}: BackgroundTiming = {}) {
  const entranceEnd = delayFrames + entranceFrames;
  const exitStart = entranceEnd + holdFrames;
  return { entranceEnd, exitStart, end: exitStart + exitFrames };
}

export type BackgroundExitMode = "white-wash" | "fade";
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => {
  const p = clamp01(n);
  return p * p * (3 - 2 * p);
};
export function backgroundExitState(
  progress: number,
  blur = 70,
  mode: BackgroundExitMode = "white-wash",
) {
  const p = clamp01(progress);
  return {
    blur: p ** 1.6 * blur,
    wash: mode === "white-wash" ? smooth((p - 0.18) / 0.68) : 0,
    opacity: mode === "white-wash" ? 1 - smooth((p - 0.72) / 0.28) : 1 - p,
  };
}
