"use client";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { AbsoluteFill, Freeze } from "remotion";
import { useCompositionFrames } from "@/lib/remocn/frame-rate";
import { CharacterBlurCycle } from "@/registry/remocn/character-blur-cycle";
import { LogoFocusCycle } from "@/registry/remocn/logo-focus-cycle";
import { SoftBlueBackground } from "@/registry/remocn/soft-blue-background";
import { pairedRotateZoom } from ".";
export function PairedRotateZoomDemo({
  transitionFrames = 18,
  blur = 16,
  zoom = 1.12,
  angle = 24,
  direction = "left",
  anchorX = 50,
  anchorY = 50,
  speed = 1,
}: {
  transitionFrames?: number;
  blur?: number;
  zoom?: number;
  angle?: number;
  direction?: "left" | "right" | "up" | "down";
  anchorX?: number;
  anchorY?: number;
  speed?: number;
}) {
  const f = useCompositionFrames();
  const transition = Math.max(1, f(transitionFrames / speed));
  return (
    <AbsoluteFill style={{ background: "#f8f8f8" }}>
      <TransitionSeries>
        <TransitionSeries.Sequence
          durationInFrames={f(24 / speed) + transition}
        >
          <AbsoluteFill style={{ background: "#f8f8f8" }}>
            <Freeze frame={60}>
              <CharacterBlurCycle delayFrames={0} holdFrames={3000} />
            </Freeze>
          </AbsoluteFill>
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          timing={linearTiming({ durationInFrames: transition })}
          presentation={pairedRotateZoom({
            blur,
            zoom,
            angle,
            direction,
            anchorX,
            anchorY,
          })}
        />
        <TransitionSeries.Sequence
          durationInFrames={f(36 / speed) + transition}
        >
          <AbsoluteFill>
            <Freeze frame={60}>
              <SoftBlueBackground
                delayFrames={0}
                entranceFrames={0.03}
                holdFrames={3000}
              />
              <LogoFocusCycle
                delayFrames={0}
                entranceFrames={0.03}
                holdFrames={3000}
              />
            </Freeze>
          </AbsoluteFill>
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
}
