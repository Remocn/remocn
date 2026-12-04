import type { ComponentConfig } from "@/lib/customizer-config";
export const config: ComponentConfig = {
  componentName: "softFocusDissolve",
  importPath: "@/components/remocn/soft-focus-dissolve",
  controls: {
    transitionFrames: {
      type: "number",
      default: 9.0,
      min: 3.0,
      max: 45.0,
      step: 0.3,
      description: "Transition duration (f)",
      hiddenFromList: false,
    },
    blur: {
      type: "number",
      default: 24,
      min: 0,
      max: 60,
      step: 1,
      description: "Blur",
      hiddenFromList: false,
    },
  },
  fps: 60,
  durationInFrames: 138,
  compositionWidth: 1280,
  compositionHeight: 720,
  previewBackdrop: {
    type: "color",
    value: "#f8f8f8",
  },
  getDurationInFrames: (values) => {
    const speed = typeof values.speed === "number" ? values.speed : 1;
    const transitionFrames =
      typeof values.transitionFrames === "number" ? values.transitionFrames : 9;
    return (
      Math.round((24 * 2) / speed) +
      Math.round((36 * 2) / speed) +
      Math.max(1, Math.round((transitionFrames * 2) / speed))
    );
  },
  snippet: (
    values,
  ) => `import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { softFocusDissolve } from "@/components/remocn/soft-focus-dissolve";

// Place this between your two TransitionSeries.Sequence scenes.
<TransitionSeries.Transition
  timing={linearTiming({ durationInFrames: ${Math.round((Number(values.transitionFrames ?? 9) * 2) / Number(values.speed ?? 1))} })}
  presentation={softFocusDissolve({ blur: ${values.blur ?? 24} })}
/>`,
};
