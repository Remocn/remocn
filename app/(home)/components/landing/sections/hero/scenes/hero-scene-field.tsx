"use client";

import { useMemo } from "react";
import type { LandingClip as Clip } from "../../../baked/resolve";
import { LandingClip } from "../../../ui/landing-clip";
import { type FieldConfig, SceneField } from "./scene-field";
import { loopingScene } from "./sets/scene";

export function HeroSceneField({
  config,
  clips,
}: {
  config: FieldConfig;
  /** By scenario, then by slot. */
  clips: Clip[][];
}) {
  const set = useMemo(
    () =>
      clips.map((slots) =>
        Object.fromEntries(
          slots.map((clip, i) => [
            i + 1,
            loopingScene(clip.id, clip.background, (active) => (
              <LandingClip clip={clip} active={active} />
            )),
          ]),
        ),
      ),
    [clips],
  );
  return <SceneField config={config} set={set} />;
}
