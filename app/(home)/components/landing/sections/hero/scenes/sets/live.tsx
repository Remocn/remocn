"use client";

import { CatalogCard } from "../../../../ui/catalog-card";
import type { ClipSpec } from "../../tiles/config";
import { DEFAULT_LIVE_CLIPS } from "../live-clips";
import { loopingScene } from "./scene";
import type { SceneSet } from "./types";

const scene = (spec: ClipSpec) =>
  loopingScene(spec.name, spec.background, (active) => (
    <CatalogCard spec={spec} active={active} />
  ));

const cache = new WeakMap<ClipSpec[][], SceneSet>();

export function liveSet(clips: ClipSpec[][]): SceneSet {
  let set = cache.get(clips);
  if (!set) {
    set = clips.map((slots) =>
      Object.fromEntries(slots.map((spec, i) => [i + 1, scene(spec)])),
    );
    cache.set(clips, set);
  }
  return set;
}

export const LIVE_SET = liveSet(DEFAULT_LIVE_CLIPS);
