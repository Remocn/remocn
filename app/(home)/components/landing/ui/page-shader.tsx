"use client";

import {
  Dithering,
  GrainGradient,
  MeshGradient,
} from "@paper-design/shaders-react";
import type { ShaderCanvasProps } from "./shader-canvas";

const SHADERS = {
  dithering: Dithering,
  "grain-gradient": GrainGradient,
  "mesh-gradient": MeshGradient,
};

/** A shader drawn by the page, for browsers whose workers can't draw it. */
export default function PageShader({
  shader,
  props,
  ...rest
}: ShaderCanvasProps) {
  const Shader = SHADERS[shader];
  return <Shader {...props} {...rest} />;
}
