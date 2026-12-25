import type { ClipSpec } from "../sections/hero/tiles/config";
import { previewOf } from "../sections/hero/tiles/previews";

// Noise is what a video keeps worst: it takes most of the file and still comes
// out as flat patches. So a scene is filmed without its grain, and the page
// draws the same grain over the video (../ui/clip-grain.tsx).

/** The `<Grain>` a scene lays over its whole 1280×720 stage. */
export type FilmGrain = {
  kind: "film";
  seed: number;
  frequency: number;
  opacity: number;
};
/** The noise in the paper around the product scene's window. */
export type PaperGrain = { kind: "paper" };
export type Grain = FilmGrain | PaperGrain;

/** As in the components' own code; the opacity depends on their theme. */
export const FILM_GRAIN: Record<
  string,
  { seed: number; frequency: number; dark: number; light: number }
> = {
  "weight-wave": { seed: 41, frequency: 0.9, dark: 0.07, light: 0.045 },
  "baseline-drop": { seed: 23, frequency: 0.9, dark: 0.07, light: 0.045 },
  "kerning-snap": { seed: 17, frequency: 0.9, dark: 0.07, light: 0.045 },
  "slit-scan": { seed: 9, frequency: 0.9, dark: 0.055, light: 0.04 },
  "stack-letters": { seed: 53, frequency: 0.9, dark: 0.08, light: 0.05 },
  "tile-wave": { seed: 17, frequency: 0.9, dark: 0.04, light: 0.04 },
  "growth-line": { seed: 11, frequency: 0.9, dark: 0.06, light: 0.045 },
  "logo-construct": { seed: 11, frequency: 0.85, dark: 0.06, light: 0.05 },
};

export const PAPER_SCENE = "multiplayer-cursors";
/** Its paper as the component sets it up by default, with the noise off. */
export const SMOOTH_PAPER = {
  colors: ["#f4c2a0", "#f9e0cc", "#f1ebe3", "#cdb8a3"],
  background: "#efebe4",
  grain: 0,
};

/** The grain the page draws for a clip, if it is one that is filmed without. */
export function grainOf(spec: ClipSpec): Grain | undefined {
  const film = FILM_GRAIN[spec.name];
  if (!film && spec.name !== PAPER_SCENE) return undefined;
  // The page draws grain for a scene that fills its box, as all of these do.
  if (spec.zoom !== 1) return undefined;
  const props = { ...previewOf(spec.name).defaults, ...spec.props };
  if (!film) {
    const own = ["ground", "groundParams", "background"];
    return props.theme === "dark" || own.some((name) => props[name])
      ? undefined
      : { kind: "paper" };
  }
  if (props.grain === false || props.background === "transparent") {
    return undefined;
  }
  return {
    kind: "film",
    seed: film.seed,
    frequency: film.frequency,
    opacity: props.theme === "light" ? film.light : film.dark,
  };
}

/** A clip as it is filmed. */
export function withoutGrain(spec: ClipSpec): ClipSpec {
  const grain = grainOf(spec);
  if (!grain) return spec;
  const off =
    grain.kind === "film" ? { grain: false } : { groundParams: SMOOTH_PAPER };
  return { ...spec, props: { ...spec.props, ...off } };
}
