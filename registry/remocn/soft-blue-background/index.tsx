"use client";

import { useId } from "react";
import { interpolate } from "remotion";
import { useSceneFrame } from "@/lib/remocn/frame-rate";
import {
  type BackgroundExitMode,
  type BackgroundTiming,
  backgroundExitState,
  backgroundTiming,
} from "./timing";

export interface SoftBlueBackgroundProps extends BackgroundTiming {
  baseColor?: string;
  highlightColor?: string;
  angle?: number;
  drift?: number;
  softness?: number;
  speed?: number;
  entranceOwner?: "component" | "transition";
  exitOwner?: "component" | "transition";
  exitMode?: BackgroundExitMode;
  exitBlur?: number;
  exitColor?: string;
}

export function SoftBlueBackground({
  baseColor = "#87c8f5",
  highlightColor = "#ffffff",
  angle = 18,
  drift = 45,
  softness = 22,
  speed = 1,
  entranceOwner = "component",
  exitOwner = "component",
  delayFrames = 3.6,
  entranceFrames = 9.6,
  holdFrames = 70.2,
  exitFrames = 5.4,
  exitMode = "white-wash",
  exitBlur = 70,
  exitColor = "#f8f8f8",
}: SoftBlueBackgroundProps) {
  const time = useSceneFrame() * speed;
  const id = useId().replaceAll(":", "");
  const tl = backgroundTiming({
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
      : interpolate(time, [delayFrames, tl.entranceEnd], [0, 1], clamp);
  const out =
    exitOwner === "transition"
      ? 0
      : interpolate(time, [tl.exitStart, tl.end], [0, 1], clamp);
  const eased = 1 - (1 - p) ** 3;
  const closing = backgroundExitState(out, exitBlur, exitMode);
  const offset = Math.sin((time / 30) * 0.42) * drift;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        opacity: eased * closing.opacity,
        filter: `blur(${(1 - eased) * 65 + closing.blur}px)`,
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <filter
            id={`${id}-soft`}
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feGaussianBlur stdDeviation={Math.max(12, softness)} />
          </filter>
          <filter
            id={`${id}-bloom`}
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feGaussianBlur stdDeviation={75} />
          </filter>
          <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor={highlightColor} stopOpacity=".65" />
            <stop offset=".28" stopColor={highlightColor} stopOpacity=".09" />
            <stop offset=".58" stopColor="#5197d5" stopOpacity=".23" />
            <stop offset=".8" stopColor={highlightColor} stopOpacity=".42" />
            <stop offset="1" stopColor={baseColor} stopOpacity=".1" />
          </linearGradient>
          <radialGradient id={`${id}-caustic`}>
            <stop stopColor={highlightColor} stopOpacity=".85" />
            <stop offset=".4" stopColor="#e4f6ff" stopOpacity=".38" />
            <stop offset="1" stopColor={highlightColor} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-depth`} x1="0" y1="0" x2="1" y2=".8">
            <stop stopColor="#4c94d1" stopOpacity=".35" />
            <stop offset=".5" stopColor={baseColor} stopOpacity=".05" />
            <stop offset="1" stopColor={highlightColor} stopOpacity=".48" />
          </linearGradient>
        </defs>
        <rect width="1280" height="720" fill={baseColor} />
        <g
          transform={`translate(${offset} ${offset * 0.18}) rotate(${angle - 18} 640 360)`}
        >
          <ellipse
            cx="1090"
            cy="60"
            rx="620"
            ry="540"
            fill={`url(#${id}-caustic)`}
            filter={`url(#${id}-bloom)`}
          />
          <ellipse
            cx="80"
            cy="730"
            rx="600"
            ry="330"
            fill={`url(#${id}-caustic)`}
            opacity=".7"
            filter={`url(#${id}-bloom)`}
          />
          <g filter={`url(#${id}-soft)`}>
            <path
              d="M-240 -150C200 -250 610 -20 500 270S80 590 240 930H-260Z"
              fill={`url(#${id}-glass)`}
            />
            <path
              d="M760 -220C520 20 580 220 920 280S1340 590 1080 950H1510V-220Z"
              fill={`url(#${id}-glass)`}
              opacity=".8"
            />
            <path
              d="M-160 600C240 390 380 850 780 490S1200 300 1490 510V930H-160Z"
              fill={`url(#${id}-depth)`}
              opacity=".65"
            />
            <ellipse
              cx="430"
              cy="170"
              rx="200"
              ry="340"
              transform="rotate(30 430 170)"
              fill={`url(#${id}-caustic)`}
              opacity=".55"
            />
            <ellipse
              cx="1020"
              cy="530"
              rx="320"
              ry="120"
              transform="rotate(-35 1020 530)"
              fill={`url(#${id}-caustic)`}
              opacity=".65"
            />
          </g>
        </g>
      </svg>
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background: exitColor,
          opacity: closing.wash,
        }}
      />
    </div>
  );
}
