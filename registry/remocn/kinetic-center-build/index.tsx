"use client";

import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { continueRender, delayRender, Easing, interpolate } from "remotion";
import { useSceneConfig, useSceneFrame } from "@/lib/remocn/frame-rate";
import { useGlide } from "@/lib/remocn/glide";
import { type Timing, useTimeline } from "@/lib/remocn/timeline";
import {
  type KineticCenterBuildElementId,
  kineticCenterBuildTimeline,
  wordsOf,
} from "./timeline";

export interface KineticCenterBuildProps {
  text: string;
  entryOffset?: number;
  fontSize?: number;
  color?: string;
  fontWeight?: number;
  speed?: number;
  className?: string;
  /**
   * Moves, trims or stretches single words, by the ids in `./timeline`.
   * Frames on the scene timeline, after `speed`.
   */
  timing?: Timing<KineticCenterBuildElementId>;
}

// The variable carries the fallback inside it: without it the whole
// declaration is invalid at computed-value time and the words fall back
// to the browser's serif default instead of a sans stack.
const FONT_FAMILY =
  'var(--font-geist-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif)';

const FALLBACK_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

/** Letter-spacing of the drawn words; measuring uses the same tracking. */
const TRACKING_EM = -0.03;

/** The first family in a font-family list, respecting quoted names. */
function primaryFamily(list: string): string {
  let quote = "";
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (quote) {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ",") {
      return list.slice(0, i).trim();
    }
  }
  return list.trim();
}

const midway = (p: number) => p > 5e-4 && p < 1 - 5e-4;

function measureWidths(
  words: string[],
  fontSize: number,
  fontWeight: number,
  family: string,
): number[] {
  if (typeof document === "undefined") {
    return words.map((w) => w.length * fontSize * 0.55);
  }
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return words.map((w) => w.length * fontSize * 0.55);
  ctx.font = `${fontWeight} ${fontSize}px ${family}`;
  ctx.letterSpacing = `${TRACKING_EM * fontSize}px`;
  return words.map((w) => ctx.measureText(w).width);
}

/**
 * Word widths measured in the stack the words are drawn in: the
 * `--font-geist-sans` variable resolved against the component's own
 * subtree, over the system sans fallback. The frame is held with
 * `delayRender` until that font has loaded, so a late-arriving Geist
 * does not leave widths measured in the fallback face.
 */
function useWordWidths(
  words: string[],
  fontSize: number,
  fontWeight: number,
  scope: RefObject<HTMLDivElement | null>,
): number[] | null {
  const key = words.join("\u0001");
  const [state, setState] = useState<{
    key: string;
    widths: number[];
  } | null>(null);
  const [handle] = useState(() =>
    delayRender("kinetic-center-build: measuring"),
  );
  const released = useRef(false);
  useEffect(() => {
    let live = true;
    (async () => {
      let family = FALLBACK_FONT;
      if (typeof document !== "undefined") {
        const fromVar = scope.current
          ? getComputedStyle(scope.current)
              .getPropertyValue("--font-geist-sans")
              .trim()
          : "";
        if (fromVar) family = `${fromVar}, ${FALLBACK_FONT}`;
        const primary = fromVar ? primaryFamily(fromVar) : "";
        try {
          await Promise.all([
            document.fonts.ready,
            primary
              ? document.fonts.load(`${fontWeight} ${fontSize}px ${primary}`)
              : null,
          ]);
        } catch {
          // Measure with whatever is available (the fallback stack).
        }
      }
      if (!live) return;
      setState({
        key,
        widths: measureWidths(words, fontSize, fontWeight, family),
      });
      if (!released.current) {
        released.current = true;
        continueRender(handle);
      }
    })();
    return () => {
      live = false;
    };
  }, [key, handle, fontSize, fontWeight, scope, words]);
  return state && state.key === key ? state.widths : null;
}

export function KineticCenterBuild(props: KineticCenterBuildProps) {
  const {
    text,
    entryOffset = 88,
    fontSize = 72,
    color = "#171717",
    fontWeight = 600,
    speed = 1,
    className,
    timing,
  } = props;
  const glide = useGlide();
  const frame = useSceneFrame() * speed;
  const { durationInFrames } = useSceneConfig();
  const tl = useTimeline(
    kineticCenterBuildTimeline,
    props,
    durationInFrames * speed,
    timing,
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const words = useMemo(() => wordsOf(text), [text]);
  const widths = useWordWidths(words, fontSize, fontWeight, rootRef);

  const gap = 10;
  const entryScale = 0.992;
  const entryBlur = 3.5;
  const reflowBlur = 0.8;
  const firstWordY = 6;
  const easing = Easing.bezier(0.2, 0.8, 0.2, 1);

  const positionsAt = useMemo(() => {
    if (!widths) return [];
    const out: number[][] = [];
    for (let k = 1; k <= words.length; k++) {
      let total = gap * (k - 1);
      for (let j = 0; j < k; j++) total += widths[j];
      let cursor = -total / 2;
      const xs: number[] = [];
      for (let j = 0; j < k; j++) {
        xs.push(cursor + widths[j] / 2);
        cursor += widths[j] + gap;
      }
      out.push(xs);
    }
    return out;
  }, [words, widths]);

  const n = words.length;

  return (
    <div
      ref={rootRef}
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "transparent",
      }}
    >
      {widths ? (
        <div
          className={className}
          style={{
            position: "relative",
            fontSize,
            fontWeight,
            color,
            letterSpacing: `${TRACKING_EM}em`,
            fontFamily: FONT_FAMILY,
            whiteSpace: "nowrap",
          }}
        >
          {words.map((word, j) => {
            const entry = tl.get(`word:${j}`);
            const entryStart = entry.start;
            const entryEnd = entry.end;
            const targetX = positionsAt[j][j];
            const xFrom = j === 0 ? 0 : targetX + entryOffset;

            let x = targetX;
            let opacity = 1;
            let scale = 1;
            let blur = 0;
            let y = 0;
            let moving = false;

            if (frame < entryStart) {
              opacity = 0;
              x = xFrom;
              scale = entryScale;
              blur = entryBlur;
              y = j === 0 ? firstWordY : 0;
            } else if (frame <= entryEnd) {
              const range: [number, number] = [entryStart, entryEnd];
              const travelRange: [number, number] = [
                entryStart,
                Math.min(entryStart + entry.beat("travel"), entryEnd),
              ];
              const opts = {
                extrapolateLeft: "clamp" as const,
                extrapolateRight: "clamp" as const,
                easing,
              };
              x = interpolate(frame, travelRange, [xFrom, targetX], opts);
              opacity = interpolate(frame, range, [0, 1], opts);
              moving = midway(opacity);
              scale = interpolate(frame, range, [entryScale, 1], opts);
              blur = interpolate(frame, range, [entryBlur, 0], opts);
              y =
                j === 0
                  ? interpolate(frame, travelRange, [firstWordY, 0], opts)
                  : 0;
            } else {
              for (let w = j + 1; w < n; w++) {
                const push = tl.get(`word:${w}`);
                const pushStart = push.start;
                const pushEnd = push.end;
                const fromX = positionsAt[w - 1][j];
                const toX = positionsAt[w][j];
                if (frame >= pushEnd) {
                  x = toX;
                } else if (frame >= pushStart) {
                  x = interpolate(
                    frame,
                    [
                      pushStart,
                      Math.min(pushStart + push.beat("travel"), pushEnd),
                    ],
                    [fromX, toX],
                    {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing,
                    },
                  );
                  blur = interpolate(
                    frame,
                    [pushStart, (pushStart + pushEnd) / 2, pushEnd],
                    [0, reflowBlur, 0],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                  );
                  break;
                } else {
                  x = fromX;
                  break;
                }
              }
            }

            return (
              <span
                key={j}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  whiteSpace: "nowrap",
                  backfaceVisibility: "hidden",
                  transform: `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) scale(${scale})${glide(moving)}`,
                  filter: `blur(${blur}px)`,
                  opacity,
                }}
              >
                {word}
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
