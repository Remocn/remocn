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

/** Explicit boundary contract, measured in 30fps reference frames. Recommendations do not auto-apply a transition. */
export function textHandoff(
  values: TextCycleTiming & {
    speed?: number;
    entranceOwner?: "component" | "transition";
    exitOwner?: "component" | "transition";
  } = {},
) {
  const t = textCycleTiming(values);
  const speed = Math.max(0.25, values.speed ?? 1);
  const entranceOwner = values.entranceOwner ?? "component";
  const exitOwner = values.exitOwner ?? "component";
  return {
    referenceFps: 30 as const,
    anchor: { x: 0.5, y: 0.5 },
    requiresOpaqueScene: true,
    entrance: {
      owner: entranceOwner,
      effect: "逐字柔焦显现",
      recommendedTransition: "paired-focus-push",
      startFrame: 0,
      endFrame: (entranceOwner === "transition" ? 0 : t.entranceEnd) / speed,
    },
    exit: {
      owner: exitOwner,
      effect: "按固定顺序逐字消失",
      recommendedTransition: "soft-focus-dissolve",
      startFrame: (exitOwner === "transition" ? t.end : t.exitStart) / speed,
      endFrame: t.end / speed,
    },
    stableStartFrame:
      (entranceOwner === "transition" ? 0 : t.entranceEnd) / speed,
    stableEndFrame: (exitOwner === "transition" ? t.end : t.exitStart) / speed,
    endFrame: t.end / speed,
  };
}
