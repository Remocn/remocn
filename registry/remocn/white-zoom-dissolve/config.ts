import type { ComponentConfig } from "@/lib/customizer-config";
export const config: ComponentConfig = {
  componentName: "whiteZoomDissolve",
  importPath: "@/components/remocn/white-zoom-dissolve",
  controls: {
    transitionFrames: {
      type: "number",
      default: 14.4,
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
    zoom: {
      type: "number",
      default: 3,
      min: 1,
      max: 6,
      step: 0.1,
      description: "Outgoing zoom",
      hiddenFromList: false,
    },
  },
  fps: 60,
  durationInFrames: 149,
  compositionWidth: 1280,
  compositionHeight: 720,
  previewBackdrop: {
    type: "color",
    value: "#f8f8f8",
  },
  getDurationInFrames: (values) => {
    const speed = typeof values.speed === "number" ? values.speed : 1;
    const transitionFrames =
      typeof values.transitionFrames === "number"
        ? values.transitionFrames
        : 14.4;
    return (
      Math.round((24 * 2) / speed) +
      Math.round((36 * 2) / speed) +
      Math.max(1, Math.round((transitionFrames * 2) / speed))
    );
  },
  snippet: (
    values,
  ) => `import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { whiteZoomDissolve } from "@/components/remocn/white-zoom-dissolve";

// Place this between your two TransitionSeries.Sequence scenes.
<TransitionSeries.Transition
  timing={linearTiming({ durationInFrames: ${Math.round((Number(values.transitionFrames ?? 14.4) * 2) / Number(values.speed ?? 1))} })}
  presentation={whiteZoomDissolve({ blur: ${values.blur ?? 24}, zoom: ${values.zoom ?? 3} })}
/>`,
};
