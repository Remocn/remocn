"use client";
import type {
  TransitionPresentation,
  TransitionPresentationComponentProps,
} from "@remotion/transitions";
import { AbsoluteFill } from "remotion";
export type SoftFocusDissolveProps = { blur?: number };
function Presentation({
  children,
  presentationProgress: p,
  presentationDirection,
  passedProps: { blur = 24 },
}: TransitionPresentationComponentProps<SoftFocusDissolveProps>) {
  const entering = presentationDirection === "entering";
  const eased = 1 - (1 - p) ** 3;
  return (
    <AbsoluteFill
      style={{
        opacity: entering ? eased : 1 - p * p,
        filter: `blur(${entering ? (1 - eased) * blur : p * 4}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
}
export function softFocusDissolve(
  props: SoftFocusDissolveProps = {},
): TransitionPresentation<SoftFocusDissolveProps> {
  return { component: Presentation, props };
}
