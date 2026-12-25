"use client";

import { AbsoluteFill, interpolate, Series } from "remotion";
import { useCompositionFrames, useSceneFrame } from "@/lib/remocn/frame-rate";
import { LivePlayer } from "../../ui/catalog-card";
import { BEAT_FADE, remixTiming } from "../../ui/clip-timing";
import { Clip } from "../hero/tiles/clips";
import type { ClipSpec } from "../hero/tiles/config";

const STRIP = { width: 1280, height: 300 };

function Beat({
  spec,
  length,
  fade,
  box,
}: {
  spec: ClipSpec;
  length: number;
  fade: boolean;
  box: { width: number; height: number };
}) {
  const frame = useSceneFrame();
  const opacity = fade
    ? interpolate(frame, [length - BEAT_FADE, length], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  return (
    <AbsoluteFill style={{ opacity }}>
      {spec.background === "transparent" ? (
        <Clip
          spec={{ ...spec, end: "hold" }}
          frame={box}
          canvas={STRIP}
          anchor="bottom-left"
        />
      ) : (
        <Clip spec={{ ...spec, end: "hold" }} frame={box} />
      )}
    </AbsoluteFill>
  );
}

export function RemixScene({
  specs,
  width,
  height,
  fade = true,
}: {
  specs: ClipSpec[];
  width: number;
  height: number;
  /** False leaves the fades between beats out, for the page to draw. */
  fade?: boolean;
}) {
  const toFrames = useCompositionFrames();
  const { beats } = remixTiming(specs);
  return (
    <Series>
      {specs.map((spec, index) => {
        const length = beats[index];
        return (
          <Series.Sequence
            key={`${spec.name}-${index}`}
            durationInFrames={toFrames(length)}
          >
            <Beat
              spec={spec}
              length={length}
              fade={fade}
              box={{ width, height }}
            />
          </Series.Sequence>
        );
      })}
    </Series>
  );
}

export function TypeRemix({ specs }: { specs: ClipSpec[] }) {
  const { durationInFrames, stillFrame } = remixTiming(specs);
  return (
    <LivePlayer
      component={RemixScene}
      inputProps={{ specs }}
      durationInFrames={durationInFrames}
      stillFrame={stillFrame}
    />
  );
}
