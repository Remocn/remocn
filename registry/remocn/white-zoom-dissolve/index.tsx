"use client";
import type {
  TransitionPresentation,
  TransitionPresentationComponentProps,
} from "@remotion/transitions";
import { AbsoluteFill } from "remotion";
import { useGlide } from "@/lib/remocn/glide";
export type WhiteZoomDissolveProps = { blur?: number; zoom?: number };
function Presentation({
  children,
  presentationProgress: p,
  presentationDirection,
  passedProps: { blur = 24, zoom = 3 },
}: TransitionPresentationComponentProps<WhiteZoomDissolveProps>) {
  const entering = presentationDirection === "entering";
  const glide = useGlide();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#ffffff",
        opacity: entering ? p : 1 - p ** 3,
        filter: `blur(${entering ? (1 - p) * blur * 0.5 : p * p * blur}px)`,
        transform: `scale(${entering ? 1 : 1 + (zoom - 1) * p * p})${glide(!entering && p > 0 && p < 1)}`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
}
export function whiteZoomDissolve(
  props: WhiteZoomDissolveProps = {},
): TransitionPresentation<WhiteZoomDissolveProps> {
  return { component: Presentation, props };
}
