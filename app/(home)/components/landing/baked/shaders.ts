import type { ClipSpec } from "../sections/hero/tiles/config";

// Grain and dither compress badly, and the page needs the shader library for
// the backgrounds tile anyway. So clips that are nothing but a paper shader
// are drawn live by ../ui/clip-shader.tsx: no video, and no Remotion either.

export type ShaderKind = "dithering" | "grain-gradient" | "mesh-gradient";

/**
 * With the values the registry component adds when neither the clip nor the
 * component's defaults in registry/__manifest__.ts set them.
 */
const SHADERS: Record<
  string,
  { shader: ShaderKind; props: Record<string, unknown> }
> = {
  "shader-dithering": {
    shader: "dithering",
    props: { shape: "wave", type: "4x4" },
  },
  "shader-grain-gradient": {
    shader: "grain-gradient",
    props: { colors: ["#3a3a52", "#4a4a68", "#5a5a7e"] },
  },
  "shader-mesh-gradient": {
    shader: "mesh-gradient",
    props: { colors: ["#12121a", "#232338", "#3a3a5c", "#52527a"] },
  },
  "shader-mesh-gradient-dusk": {
    shader: "mesh-gradient",
    props: {
      colors: ["#1a1446", "#5b2a86", "#f2709c", "#ff9472", "#2b1e5c"],
      rotation: 200,
    },
  },
};

/** The shader behind a clip, or undefined when the clip has to be filmed. */
export function shaderOf(spec: ClipSpec) {
  return spec.end === "run" ? SHADERS[spec.name] : undefined;
}
