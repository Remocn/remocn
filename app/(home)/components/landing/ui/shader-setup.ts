import {
  type DitheringParams,
  DitheringShapes,
  DitheringTypes,
  defaultObjectSizing,
  defaultPatternSizing,
  ditheringFragmentShader,
  type GrainGradientParams,
  GrainGradientShapes,
  getShaderColorFromString,
  grainGradientFragmentShader,
  type MeshGradientParams,
  meshGradientFragmentShader,
  ShaderFitOptions,
  type ShaderMountUniforms,
  type ShaderSizingParams,
} from "@paper-design/shaders";
import type { ShaderKind } from "../baked/shaders";

/** One of paper's shaders, with the props its React component takes. */
export type Shading = {
  shader: ShaderKind;
  props: Record<string, unknown>;
  speed: number;
  /** Where it starts, in ms of its own time, or where it stands at speed 0. */
  frame: number;
  minPixelRatio?: number;
};

type Setup = { fragmentShader: string; uniforms: ShaderMountUniforms };

const colorsOf = (colors: string[]) =>
  colors.map((color) => getShaderColorFromString(color));

const sizingOf = (params: Required<ShaderSizingParams>) => ({
  u_fit: ShaderFitOptions[params.fit],
  u_scale: params.scale,
  u_rotation: params.rotation,
  u_offsetX: params.offsetX,
  u_offsetY: params.offsetY,
  u_originX: params.originX,
  u_originY: params.originY,
  u_worldWidth: params.worldWidth,
  u_worldHeight: params.worldHeight,
});

function dithering(props: object): Setup {
  const params = {
    ...defaultPatternSizing,
    scale: 0.6,
    ...props,
  } as Required<DitheringParams>;
  return {
    fragmentShader: ditheringFragmentShader,
    uniforms: {
      u_colorBack: getShaderColorFromString(params.colorBack),
      u_colorFront: getShaderColorFromString(params.colorFront),
      u_shape: DitheringShapes[params.shape],
      u_type: DitheringTypes[params.type],
      u_pxSize: params.size,
      ...sizingOf(params),
    },
  };
}

/** Without `u_noiseTexture`, which has to be loaded first. */
function grainGradient(props: object): Setup {
  const params = {
    ...defaultObjectSizing,
    shape: "corners",
    ...props,
  } as Required<GrainGradientParams>;
  return {
    fragmentShader: grainGradientFragmentShader,
    uniforms: {
      u_colorBack: getShaderColorFromString(params.colorBack),
      u_colors: colorsOf(params.colors),
      u_colorsCount: params.colors.length,
      u_softness: params.softness,
      u_intensity: params.intensity,
      u_noise: params.noise,
      u_shape: GrainGradientShapes[params.shape],
      ...sizingOf(params),
    },
  };
}

function meshGradient(props: object): Setup {
  const params = {
    ...defaultObjectSizing,
    grainMixer: 0,
    grainOverlay: 0,
    ...props,
  } as Required<MeshGradientParams>;
  return {
    fragmentShader: meshGradientFragmentShader,
    uniforms: {
      u_colors: colorsOf(params.colors),
      u_colorsCount: params.colors.length,
      u_distortion: params.distortion,
      u_swirl: params.swirl,
      u_grainMixer: params.grainMixer,
      u_grainOverlay: params.grainOverlay,
      ...sizingOf(params),
    },
  };
}

const SETUPS = {
  dithering,
  "grain-gradient": grainGradient,
  "mesh-gradient": meshGradient,
} satisfies Record<ShaderKind, (props: object) => Setup>;

/**
 * What paper's React component of that name hands to its canvas. The worker
 * can't ask the component itself: that would take React along.
 */
export const setupOf = ({ shader, props }: Pick<Shading, "shader" | "props">) =>
  SETUPS[shader](props);
