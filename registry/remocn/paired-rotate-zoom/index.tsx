"use client";
import type {
  TransitionPresentation,
  TransitionPresentationComponentProps,
} from "@remotion/transitions";
import { AbsoluteFill } from "remotion";
export type Props = {
  blur?: number;
  zoom?: number;
  angle?: number;
  direction?: "left" | "right" | "up" | "down";
  anchorX?: number;
  anchorY?: number;
};
export function transitionState(
  progress: number,
  entering: boolean,
  props: Props = {},
) {
  const p = Math.max(0, Math.min(1, progress));
  const q = p * p * (3 - 2 * p);
  const { blur = 16, zoom = 1.12, angle = 24, direction = "left" } = props;
  const remaining = entering ? 1 - q : q;
  let scale = 1,
    rotation = 0,
    x = 0,
    y = 0,
    defocus = 0;
  const opacity = entering ? q : 1;
  scale = 1 + (zoom - 1) * remaining;
  defocus = remaining * blur;
  rotation = (entering ? -1 : 1) * remaining * angle;
  return {
    opacity,
    scale,
    rotation: rotation || 0,
    x: x || 0,
    y: y || 0,
    blur: defocus,
  };
}
function Presentation({
  children,
  presentationProgress,
  presentationDirection,
  passedProps,
}: TransitionPresentationComponentProps<Props>) {
  const s = transitionState(
    presentationProgress,
    presentationDirection === "entering",
    passedProps,
  );
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          opacity: s.opacity,
          filter: `blur(${s.blur}px)`,
          transform: `translate(${s.x}%, ${s.y}%) scale(${s.scale}) rotate(${s.rotation}deg)`,
          transformOrigin: `${passedProps.anchorX ?? 50}% ${passedProps.anchorY ?? 50}%`,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
export function pairedRotateZoom(
  props: Props = {},
): TransitionPresentation<Props> {
  return { component: Presentation, props };
}
