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

/** Explicit boundary contract, measured in 30fps reference frames. Recommendations do not auto-apply a transition. */
export function logoHandoff(
  values: LogoTiming & {
    speed?: number;
    entranceOwner?: "component" | "transition";
    exitOwner?: "component" | "transition";
  } = {},
) {
  const t = logoCycleTiming(values);
  const speed = Math.max(0.25, values.speed ?? 1);
  const entranceOwner = values.entranceOwner ?? "component";
  const exitOwner = values.exitOwner ?? "component";
  return {
    referenceFps: 30 as const,
    anchor: { x: 0.5, y: 0.5 },
    requiresOpaqueScene: true,
    entrance: {
      owner: entranceOwner,
      effect: "由模糊到清晰",
      recommendedTransition: "paired-focus-push",
      startFrame: 0,
      endFrame: (entranceOwner === "transition" ? 0 : t.entranceEnd) / speed,
    },
    exit: {
      owner: exitOwner,
      effect: "放大、模糊并淡出",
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
