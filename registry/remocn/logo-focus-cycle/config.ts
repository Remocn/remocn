import type { ComponentConfig } from "@/lib/customizer-config";
import { logoCycleTiming } from "./timing";
export const config: ComponentConfig = {
  componentName: "LogoFocusCycle",
  importPath: "@/components/remocn/logo-focus-cycle",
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
    logoMode: {
      type: "enum",
      default: "merchup",
      description: "Logo mode",
      variants: { merchup: {}, text: {} },
    },
    label: {
      type: "string",
      default: "MerchUp",
      description: "Text / accessible name",
    },
    color: {
      type: "color",
      default: "#ffffff",
      description: "Logo / text color",
    },
    size: {
      type: "number",
      default: 32,
      min: 12,
      max: 120,
      step: 1,
      description: "Logo size",
      hiddenFromList: false,
    },
    delayFrames: {
      type: "number",
      default: 5.4,
      min: 0.0,
      max: 60.0,
      step: 0.3,
      description: "Delay (f)",
      hiddenFromList: false,
    },
    entranceFrames: {
      type: "number",
      default: 9.0,
      min: 1.5,
      max: 60.0,
      step: 0.3,
      description: "Focus in (f)",
      hiddenFromList: false,
    },
    holdFrames: {
      type: "number",
      default: 52.5,
      min: 0.0,
      max: 300.0,
      step: 1.5,
      description: "Hold (f)",
      hiddenFromList: false,
    },
    exitFrames: {
      type: "number",
      default: 14.4,
      min: 1.5,
      max: 60.0,
      step: 0.3,
      description: "Zoom out (f)",
      hiddenFromList: false,
    },
    entranceBlur: {
      type: "number",
      default: 14,
      min: 0,
      max: 40,
      step: 1,
      description: "Entrance blur",
      hiddenFromList: false,
    },
    exitBlur: {
      type: "number",
      default: 24,
      min: 0,
      max: 60,
      step: 1,
      description: "Exit blur",
      hiddenFromList: false,
    },
    exitScale: {
      type: "number",
      default: 3,
      min: 1,
      max: 6,
      step: 0.1,
      description: "Exit scale",
      hiddenFromList: false,
    },
  },
  durationInFrames: 171,
  fps: 60,
  compositionWidth: 1280,
  compositionHeight: 720,
  previewBackdrop: {
    type: "color",
    value: "#87c8f5",
  },
  getDurationInFrames: (values) => {
    const timing = logoCycleTiming({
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
    return Math.ceil(((timing.end + 4.2) / speed) * 2);
  },
};
