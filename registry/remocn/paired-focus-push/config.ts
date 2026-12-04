import type { ComponentConfig } from "@/lib/customizer-config";
export const config: ComponentConfig = {
  componentName: "pairedFocusPush",
  importPath: "@/components/remocn/paired-focus-push",
  controls: {
    transitionFrames: {
      type: "number",
      default: 12,
      min: 3,
      max: 60,
      step: 1,
      description: "Transition duration (f)",
      hiddenFromList: false,
    },
    blur: {
      type: "number",
      default: 16,
      min: 0,
      max: 60,
      step: 1,
      description: "Blur (px)",
      hiddenFromList: false,
    },
    zoom: {
      type: "number",
      default: 2,
      min: 1,
      max: 4,
      step: 0.01,
      description: "Scale ratio",
      hiddenFromList: false,
    },
    anchorX: {
      type: "number",
      default: 50,
      min: 0,
      max: 100,
      step: 1,
      description: "anchorX (%)",
      hiddenFromList: false,
    },
    anchorY: {
      type: "number",
      default: 50,
      min: 0,
      max: 100,
      step: 1,
      description: "anchorY (%)",
      hiddenFromList: false,
    },
  },
  fps: 60,
  durationInFrames: 144,
  compositionWidth: 1280,
  compositionHeight: 720,
  previewBackdrop: { type: "color", value: "#f8f8f8" },
  getDurationInFrames: (values) => {
    const speed =
      typeof values.speed === "number" ? Math.max(0.25, values.speed) : 1;
    return (
      Math.round(48 / speed) +
      Math.round(72 / speed) +
      Math.max(
        1,
        Math.round((Number(values.transitionFrames ?? 12) * 2) / speed),
      )
    );
  },
  snippet: (
    values,
  ) => `import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { pairedFocusPush } from "@/components/remocn/paired-focus-push";
// Put between two opaque scenes. Set fps to your composition's output frame rate.
const fps = 60;
<TransitionSeries.Transition
 timing={linearTiming({durationInFrames: Math.max(1, Math.round(${values.transitionFrames ?? 12} * fps / 30 / ${values.speed ?? 1}))})}
 presentation={pairedFocusPush({blur: ${JSON.stringify(values.blur ?? 16)},zoom: ${JSON.stringify(values.zoom ?? 2)},anchorX: ${JSON.stringify(values.anchorX ?? 50)},anchorY: ${JSON.stringify(values.anchorY ?? 50)}})}
/>`,
};
