"use client";
import { useMemo } from "react";
import { interpolate } from "remotion";
import { useSceneFrame } from "@/lib/remocn/frame-rate";
import { shuffledRanks, type TextCycleTiming, textCycleTiming } from "./timing";

export interface CharacterBlurCycleProps extends TextCycleTiming {
  fontSize?: number;
  color?: string;
  fontFamily?: string;
  blur?: number;
  seed?: number;
  speed?: number;
  entranceOwner?: "component" | "transition";
  exitOwner?: "component" | "transition";
}
const progress = (t: number, start: number, duration: number) =>
  interpolate(t, [start, start + Math.max(0.001, duration)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
export function CharacterBlurCycle({
  text = "Introducing",
  fontSize = 31,
  color = "#202020",
  fontFamily = "Inter, Arial, sans-serif",
  blur = 6,
  seed = 17,
  speed = 1,
  entranceOwner = "component",
  exitOwner = "component",
  delayFrames = 4.5,
  staggerFrames = 0.75,
  revealFrames = 3.0,
  holdFrames = 27.9,
  exitFrames = 10.8,
}: CharacterBlurCycleProps) {
  const time = useSceneFrame() * speed;
  const chars = Array.from(text);
  const timing = textCycleTiming({
    text,
    delayFrames,
    staggerFrames,
    revealFrames,
    holdFrames,
    exitFrames,
  });
  const ranks = useMemo(
    () => shuffledRanks(chars.length, seed),
    [chars.length, seed],
  );
  const firstLine = text.split("\n")[0] ?? "";
  const fittedSize = Math.min(
    fontSize,
    1120 / Math.max(1, firstLine.length * 0.6),
  );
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
        aria-label={text}
        style={{
          fontFamily,
          fontSize: fittedSize,
          fontWeight: 400,
          color,
          whiteSpace: "pre",
          textAlign: "center",
          lineHeight: 1.35,
        }}
      >
        {chars.map((char, i) => {
          const p =
            entranceOwner === "transition"
              ? 1
              : progress(time, delayFrames + i * staggerFrames, revealFrames);
          const startOut =
            timing.exitStart +
            (ranks[i] / Math.max(1, chars.length)) *
              Math.max(0, exitFrames - 1.35);
          const out =
            exitOwner === "transition" ? 0 : progress(time, startOut, 1.35);
          // Keep original advances throughout the exitFrames; only the entrance grows the centered line.
          const visible =
            entranceOwner === "transition" ||
            time >= delayFrames + i * staggerFrames;
          return (
            <span
              key={i}
              style={{
                display: visible ? "inline-block" : "none",
                opacity: p * (1 - out),
                filter: `blur(${blur * (1 - p) ** 3}px)`,
              }}
            >
              {char === "\n" ? <br /> : char}
            </span>
          );
        })}
      </div>
    </div>
  );
}
