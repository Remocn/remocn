"use client";
import { interpolate } from "remotion";
import { useSceneFrame } from "@/lib/remocn/frame-rate";
import { useGlide } from "@/lib/remocn/glide";
import { merchupPaths } from "./merchup-paths";
import { type LogoTiming, logoCycleTiming } from "./timing";
export interface LogoFocusCycleProps extends LogoTiming {
  label?: string;
  logoMode?: "merchup" | "text";
  color?: string;
  size?: number;
  entranceBlur?: number;
  exitBlur?: number;
  exitScale?: number;
  speed?: number;
  entranceOwner?: "component" | "transition";
  exitOwner?: "component" | "transition";
}
export function LogoFocusCycle({
  label = "MerchUp",
  logoMode = "merchup",
  color = "#ffffff",
  size = 32,
  entranceBlur = 14,
  exitBlur = 24,
  exitScale = 3,
  speed = 1,
  entranceOwner = "component",
  exitOwner = "component",
  delayFrames = 5.4,
  entranceFrames = 9.0,
  holdFrames = 52.5,
  exitFrames = 14.4,
}: LogoFocusCycleProps) {
  const t = useSceneFrame() * speed;
  const glide = useGlide();
  const tl = logoCycleTiming({
    delayFrames,
    entranceFrames,
    holdFrames,
    exitFrames,
  });
  const clamp = {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  } as const;
  const p =
    entranceOwner === "transition"
      ? 1
      : interpolate(t, [delayFrames, tl.entranceEnd], [0, 1], clamp);
  const out =
    exitOwner === "transition"
      ? 0
      : interpolate(t, [tl.exitStart, tl.end], [0, 1], clamp);
  const focus = 1 - (1 - p) ** 3;
  const zoom = out * out;
  const scale = 1 + (exitScale - 1) * zoom;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        role="img"
        aria-label={label}
        style={{
          display: "flex",
          alignItems: "center",
          gap: size * 0.2,
          color,
          opacity: focus * (1 - out ** 3),
          filter: `blur(${entranceBlur * (1 - focus) + exitBlur * zoom}px)`,
          transform: `scale(${scale})${glide(out > 0 && out < 1)}`,
          transformOrigin: "50% 50%",
        }}
      >
        {logoMode === "merchup" ? (
          <svg
            aria-hidden="true"
            width={size * 4.5}
            height={(size * 4.5 * 132) / 578}
            viewBox="0 0 578 132"
            fill={color}
          >
            {merchupPaths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </svg>
        ) : (
          <span
            style={{
              fontFamily: "Inter, Arial, sans-serif",
              fontSize: size,
              fontWeight: 600,
              letterSpacing: "-.035em",
              lineHeight: 1,
            }}
          >
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
