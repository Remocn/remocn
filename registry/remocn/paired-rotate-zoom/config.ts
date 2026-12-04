import type { ComponentConfig } from "@/lib/customizer-config";
export const config: ComponentConfig = {
  componentName: "pairedRotateZoom",
  importPath: "@/components/remocn/paired-rotate-zoom",
  controls: {
    transitionFrames: {
      type: "number",
      default: 18,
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
      default: 1.12,
      min: 1,
      max: 2,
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
    angle: {
      type: "number",
      default: 24,
      min: -180,
      max: 180,
      step: 1,
      description: "Rotation (deg)",
      hiddenFromList: false,
    },
  },
  fps: 60,
  durationInFrames: 156,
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
        Math.round((Number(values.transitionFrames ?? 18) * 2) / speed),
      )
    );
  },
  snippet: (
    values,
  ) => `import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { pairedRotateZoom } from "@/components/remocn/paired-rotate-zoom";
// Put between two opaque scenes. Set fps to your composition's output frame rate.
const fps = 60;
<TransitionSeries.Transition
 timing={linearTiming({durationInFrames: Math.max(1, Math.round(${values.transitionFrames ?? 18} * fps / 30 / ${values.speed ?? 1}))})}
 presentation={pairedRotateZoom({blur: ${JSON.stringify(values.blur ?? 16)},zoom: ${JSON.stringify(values.zoom ?? 1.12)},anchorX: ${JSON.stringify(values.anchorX ?? 50)},anchorY: ${JSON.stringify(values.anchorY ?? 50)},angle: ${JSON.stringify(values.angle ?? 24)}})}
/>`,
};
