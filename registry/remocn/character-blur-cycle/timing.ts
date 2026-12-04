export type TextCycleTiming = {
  text?: string;
  delayFrames?: number;
  staggerFrames?: number;
  revealFrames?: number;
  holdFrames?: number;
  exitFrames?: number;
};
export function textCycleTiming({
  text = "Introducing",
  delayFrames = 4.5,
  staggerFrames = 0.75,
  revealFrames = 3.0,
  holdFrames = 27.9,
  exitFrames = 10.8,
}: TextCycleTiming = {}) {
  const count = Array.from(text).length;
  const entranceEnd =
    delayFrames + Math.max(0, count - 1) * staggerFrames + revealFrames;
  const exitStart = entranceEnd + holdFrames;
  return { count, entranceEnd, exitStart, end: exitStart + exitFrames };
}
export function shuffledRanks(count: number, seed: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  let state = seed >>> 0;
  for (let i = count - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const ranks = new Array<number>(count);
  order.forEach((index, rank) => {
    ranks[index] = rank;
  });
  return ranks;
}
