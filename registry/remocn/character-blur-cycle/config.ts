import type { ComponentConfig } from "@/lib/customizer-config";
import { textCycleTiming } from "./timing";
export const config: ComponentConfig = {
  componentName: "CharacterBlurCycle",
  importPath: "@/components/remocn/character-blur-cycle",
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
    text: {
      type: "text-content",
      default: "Introducing",
      description: "Text",
    },
    fontSize: {
      type: "number",
      default: 31,
      min: 12,
      max: 120,
      step: 1,
      description: "Font size",
      hiddenFromList: false,
    },
    color: {
      type: "color",
      default: "#202020",
      description: "Text color",
    },
    delayFrames: {
      type: "number",
      default: 4.5,
      min: 0.0,
      max: 60.0,
      step: 0.3,
      description: "Delay (f)",
      hiddenFromList: false,
    },
    staggerFrames: {
      type: "number",
      default: 0.75,
      min: 0.0,
      max: 4.5,
      step: 0.15,
      description: "Stagger (f)",
      hiddenFromList: false,
    },
    revealFrames: {
      type: "number",
      default: 3.0,
      min: 0.6,
      max: 18.0,
      step: 0.3,
      description: "Reveal (f)",
      hiddenFromList: false,
    },
    holdFrames: {
      type: "number",
      default: 27.9,
      min: 0.0,
      max: 300.0,
      step: 1.5,
      description: "Hold (f)",
      hiddenFromList: false,
    },
    exitFrames: {
      type: "number",
      default: 10.8,
      min: 3.0,
      max: 60.0,
      step: 0.3,
      description: "Exit (f)",
      hiddenFromList: false,
    },
    blur: {
      type: "number",
      default: 6,
      min: 0,
      max: 30,
      step: 1,
      description: "Entrance blur",
      hiddenFromList: false,
    },
    seed: {
      type: "number",
      default: 17,
      min: 0,
      max: 999,
      step: 1,
      description: "Exit random seed",
      hiddenFromList: false,
    },
  },
  durationInFrames: 116,
  fps: 60,
  compositionWidth: 1280,
  compositionHeight: 720,
  previewBackdrop: {
    type: "color",
    value: "#f8f8f8",
  },
  getDurationInFrames: (values) => {
    const timing = textCycleTiming({
      delayFrames:
        typeof values.delayFrames === "number" ? values.delayFrames : undefined,
      staggerFrames:
        typeof values.staggerFrames === "number"
          ? values.staggerFrames
          : undefined,
      revealFrames:
        typeof values.revealFrames === "number"
          ? values.revealFrames
          : undefined,
      holdFrames:
        typeof values.holdFrames === "number" ? values.holdFrames : undefined,
      exitFrames:
        typeof values.exitFrames === "number" ? values.exitFrames : undefined,
      text: typeof values.text === "string" ? values.text : undefined,
    });
    const speed =
      typeof values.speed === "number" ? Math.max(0.25, values.speed) : 1;
    return Math.ceil(((timing.end + 4.2) / speed) * 2);
  },
};
