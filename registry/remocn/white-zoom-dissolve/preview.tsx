"use client";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { AbsoluteFill, Freeze } from "remotion";
import { useCompositionFrames } from "@/lib/remocn/frame-rate";
import { LogoFocusCycle } from "@/registry/remocn/logo-focus-cycle";
import { SoftBlueBackground } from "@/registry/remocn/soft-blue-background";
import { whiteZoomDissolve } from ".";
export function WhiteZoomDissolveDemo({
  transitionFrames = 14.4,
  blur = 24,
  zoom = 3,
  speed = 1,
}: {
  transitionFrames?: number;
  blur?: number;
  zoom?: number;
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
        <TransitionSeries.Transition
          timing={linearTiming({ durationInFrames: transition })}
          presentation={whiteZoomDissolve({ blur, zoom })}
        />
        <TransitionSeries.Sequence
          durationInFrames={f(36 / speed) + transition}
        >
          <AbsoluteFill
            style={{
              background: "#f8f8f8",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "Arial, sans-serif",
              fontSize: 31,
              color: "#202020",
            }}
          >
            Discover what’s next.
          </AbsoluteFill>
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
}
