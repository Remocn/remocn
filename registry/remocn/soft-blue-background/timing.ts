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

/** Explicit boundary contract, measured in 30fps reference frames. Recommendations do not auto-apply a transition. */
export function backgroundHandoff(
  values: BackgroundTiming & {
    speed?: number;
    entranceOwner?: "component" | "transition";
    exitOwner?: "component" | "transition";
  } = {},
) {
  const t = backgroundTiming(values);
  const speed = Math.max(0.25, values.speed ?? 1);
  const entranceOwner = values.entranceOwner ?? "component";
  const exitOwner = values.exitOwner ?? "component";
  return {
    referenceFps: 30 as const,
    anchor: { x: 0.5, y: 0.5 },
    requiresOpaqueScene: true,
    entrance: {
      owner: entranceOwner,
      effect: "柔焦背景显现",
      recommendedTransition: "soft-focus-dissolve",
      startFrame: 0,
      endFrame: (entranceOwner === "transition" ? 0 : t.entranceEnd) / speed,
    },
    exit: {
      owner: exitOwner,
      effect: "模糊、洗白并淡出",
      recommendedTransition: "white-zoom-dissolve",
      startFrame: (exitOwner === "transition" ? t.end : t.exitStart) / speed,
      endFrame: t.end / speed,
    },
    stableStartFrame:
      (entranceOwner === "transition" ? 0 : t.entranceEnd) / speed,
    stableEndFrame: (exitOwner === "transition" ? t.end : t.exitStart) / speed,
    endFrame: t.end / speed,
  };
}
