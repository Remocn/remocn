import { expect, test } from "bun:test";
import {
  Dithering,
  GrainGradient,
  MeshGradient,
} from "@paper-design/shaders-react";
import type { ReactElement } from "react";
import { type ShaderKind, shaderOf } from "../baked/shaders";
import type { ScenesConfig } from "../sections/hero/scenes/config";
import scenes from "../sections/hero/scenes/hero-scenes.json";
import type { ClipSpec } from "../sections/hero/tiles/config";
import { previewOf } from "../sections/hero/tiles/previews";
import { SAVED_BENTO } from "../sections/whats-inside/bento-clips";
import { setupOf } from "./shader-setup";

const COMPONENTS = {
  dithering: Dithering,
  "grain-gradient": GrainGradient,
  "mesh-gradient": MeshGradient,
};

/** What paper's own component hands to its canvas. */
function paperSetup(shader: ShaderKind, props: object) {
  // Taken out of its `memo`, it is a plain function of the props.
  const { type } = COMPONENTS[shader] as unknown as {
    type: (props: object) => ReactElement<ReturnType<typeof setupOf>>;
  };
  const { fragmentShader, uniforms } = type(props).props;
  return { fragmentShader, uniforms };
}

const specs: ClipSpec[] = [
  ...(scenes as ScenesConfig).live.flat(),
  ...Object.values(SAVED_BENTO).flat(),
];
const clips = specs.flatMap((spec) => {
  const live = shaderOf(spec);
  if (!live) return [];
  const { defaults } = previewOf(spec.name);
  const props = { ...live.props, ...defaults, ...spec.props, fit: "cover" };
  return [[spec.name, live.shader, props] as const];
});

test("the page has shaders to check", () => {
  expect(clips).not.toBeEmpty();
});

// The worker works these out itself, so an update of the library that adds a
// uniform or changes a default has to be noticed here.
test.each(clips)("%s is set up the way paper does it", (_, shader, props) => {
  expect(setupOf({ shader, props })).toEqual(paperSetup(shader, props));
});
