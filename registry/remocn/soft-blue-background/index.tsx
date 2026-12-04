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
  const p = interpolate(time, [delayFrames, tl.entranceEnd], [0, 1], clamp);
  const out = interpolate(time, [tl.exitStart, tl.end], [0, 1], clamp);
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
            x="-100%"
            y="-50%"
            width="300%"
            height="200%"
          >
            <feGaussianBlur stdDeviation={softness} />
          </filter>
          <filter
            id={`${id}-bloom`}
            x="-100%"
            y="-100%"
            width="300%"
            height="300%"
          >
            <feGaussianBlur stdDeviation={70} />
          </filter>
          <linearGradient id={`${id}-edge`}>
            <stop stopColor={highlightColor} />
            <stop offset=".6" stopColor={highlightColor} stopOpacity=".8" />
            <stop offset="1" stopColor={highlightColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1280" height="720" fill={baseColor} />
        <g transform={`translate(${offset} 0) rotate(${angle - 18} 640 360)`}>
          <ellipse
            cx="1400"
            cy="250"
            rx="400"
            ry="760"
            fill={highlightColor}
            opacity=".58"
            filter={`url(#${id}-bloom)`}
          />
          <path
            d="M-180 -160H390C330 40 245 390 100 880H-180Z"
            fill={`url(#${id}-edge)`}
            filter={`url(#${id}-soft)`}
          />
          <path
            d="M350 -120C305 80 230 390 80 850"
            fill="none"
            stroke={highlightColor}
            strokeWidth="24"
            opacity=".64"
            filter={`url(#${id}-soft)`}
          />
          <path
            d="M379 -120C334 80 259 390 109 850"
            fill="none"
            stroke={highlightColor}
            strokeWidth="3.5"
            opacity=".82"
          />
          <path
            d="M310 -120C265 80 190 390 40 850"
            fill="none"
            stroke={baseColor}
            strokeWidth="27"
            opacity=".35"
            filter={`url(#${id}-soft)`}
          />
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
