import type { ComponentConfig } from "@/lib/customizer-config";
import { backgroundTiming } from "./timing";
export const config: ComponentConfig = {
  componentName: "SoftBlueBackground",
  importPath: "@/components/remocn/soft-blue-background",
  controls: {
    entranceOwner: {
      type: "enum",
      default: "component",
      description: "入场控制",
      variants: { component: {}, transition: {} },
    },
    exitOwner: {
      type: "enum",
      default: "component",
      description: "退场控制",
      variants: { component: {}, transition: {} },
    },
    baseColor: {
      type: "color",
      default: "#87c8f5",
      description: "Base color",
    },
    highlightColor: {
      type: "color",
      default: "#ffffff",
      description: "Highlight",
    },
    delayFrames: {
      type: "number",
      default: 3.6,
      min: 0.0,
      max: 60.0,
      step: 0.3,
      description: "Delay (f)",
      hiddenFromList: false,
    },
    entranceFrames: {
      type: "number",
      default: 9.6,
      min: 1.5,
      max: 60.0,
      step: 0.3,
      description: "Entrance (f)",
      hiddenFromList: false,
    },
    holdFrames: {
      type: "number",
      default: 70.2,
      min: 0.0,
      max: 300.0,
      step: 1.5,
      description: "Hold (f)",
      hiddenFromList: false,
    },
    exitFrames: {
      type: "number",
      default: 5.4,
      min: 1.5,
      max: 60.0,
      step: 0.3,
      description: "Exit (f)",
      hiddenFromList: false,
    },
    exitMode: {
      type: "enum",
      default: "white-wash",
      description: "Exit style",
      variants: { "white-wash": {}, fade: {} },
    },
    exitBlur: {
      type: "number",
      default: 70,
      min: 0,
      max: 120,
      step: 1,
      description: "Exit blur",
      hiddenFromList: false,
    },
    exitColor: {
      type: "color",
      default: "#f8f8f8",
      description: "Exit wash color",
    },
    drift: {
      type: "number",
      default: 45,
      min: 0,
      max: 160,
      step: 1,
      description: "Light drift",
      hiddenFromList: false,
    },
    softness: {
      type: "number",
      default: 22,
      min: 0,
      max: 80,
      step: 1,
      description: "Light softness",
      hiddenFromList: false,
    },
    angle: {
      type: "number",
      default: 18,
      min: -60,
      max: 60,
      step: 1,
      description: "Light angle",
      hiddenFromList: false,
    },
  },
  durationInFrames: 186,
  fps: 60,
  compositionWidth: 1280,
  compositionHeight: 720,
  previewBackdrop: {
    type: "color",
    value: "#f8f8f8",
  },
  getDurationInFrames: (values) => {
    const timing = backgroundTiming({
      delayFrames:
        typeof values.delayFrames === "number" ? values.delayFrames : undefined,
      entranceFrames:
        typeof values.entranceFrames === "number"
          ? values.entranceFrames
          : undefined,
      holdFrames:
        typeof values.holdFrames === "number" ? values.holdFrames : undefined,
      exitFrames:
        typeof values.exitFrames === "number" ? values.exitFrames : undefined,
    });
    const speed =
      typeof values.speed === "number" ? Math.max(0.25, values.speed) : 1;
    return Math.ceil(((timing.end + 4.2) / speed) * 2 - 1e-6);
  },
};
