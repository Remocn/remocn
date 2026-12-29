"use client";

import { type Ref, useId } from "react";
import { cn } from "@/lib/utils";
import type { FilmGrain, Grain } from "../baked/grain";

/** The same filter as in the scenes' own `<Grain>`, on the same stage. */
function Film({ grain, ref }: { grain: FilmGrain; ref?: Ref<SVGSVGElement> }) {
  const id = useId();
  return (
    <svg
      ref={ref}
      aria-hidden
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
      style={{ opacity: grain.opacity }}
    >
      <filter id={id}>
        <feTurbulence
          type="fractalNoise"
          baseFrequency={grain.frequency}
          numOctaves={2}
          seed={grain.seed}
          stitchTiles="stitch"
        />
        <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.9 0" />
      </filter>
      <rect width="1280" height="720" filter={`url(#${id})`} />
    </svg>
  );
}

/**
 * The noise the product scene's shader adds to its paper: as often lighter as
 * darker, in another pattern ten times a second. Drawn only on either side of
 * the window, which leaves no other paper to be seen.
 */
function Paper({ playing }: { playing: boolean }) {
  const id = useId();
  return ["left-0", "right-0"].map((side) => (
    <span
      key={side}
      aria-hidden
      className={cn("absolute inset-y-0 w-[10.9%] overflow-clip", side)}
    >
      {/* The box around the svg moves: Chrome keeps an animation of the svg
          itself on the main thread, which then wakes for every frame. */}
      <span
        data-loop
        className="-top-12 -left-12 absolute block w-[50cqw] motion-safe:animate-[paper-grain_0.8s_steps(1)_infinite]"
        style={{ animationPlayState: playing ? undefined : "paused" }}
      >
        <svg viewBox="0 0 640 1200" className="block w-full">
          <filter
            id={id}
            x="0"
            y="0"
            width="1"
            height="1"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence type="fractalNoise" baseFrequency="0.3" />
            {/* One channel of the noise in all four. */}
            <feColorMatrix values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  1 0 0 0 0" />
            {/* Black below its middle, cream above it, clear in between. */}
            <feComponentTransfer>
              <feFuncR type="discrete" tableValues="0 1" />
              <feFuncG type="discrete" tableValues="0 0.96" />
              <feFuncB type="discrete" tableValues="0 0.92" />
              <feFuncA type="table" tableValues="0.07 0 0.7" />
            </feComponentTransfer>
          </filter>
          <rect width="640" height="1200" filter={`url(#${id})`} />
        </svg>
      </span>
    </span>
  ));
}

/** The grain of a scene that was filmed without it (../baked/grain.ts). */
export function ClipGrain({
  grain,
  playing,
  ref,
}: {
  grain: Grain;
  /** Whether the clip itself is playing: grain that moves stops with it. */
  playing: boolean;
  ref?: Ref<SVGSVGElement>;
}) {
  return grain.kind === "film" ? (
    <Film grain={grain} ref={ref} />
  ) : (
    <Paper playing={playing} />
  );
}
