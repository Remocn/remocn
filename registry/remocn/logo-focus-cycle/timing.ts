export type LogoTiming = {
  delayFrames?: number;
  entranceFrames?: number;
  holdFrames?: number;
  exitFrames?: number;
};
export function logoCycleTiming({
  delayFrames = 5.4,
  entranceFrames = 9.0,
  holdFrames = 52.5,
  exitFrames = 14.4,
}: LogoTiming = {}) {
  const entranceEnd = delayFrames + entranceFrames;
  const exitStart = entranceEnd + holdFrames;
  return { entranceEnd, exitStart, end: exitStart + exitFrames };
}
