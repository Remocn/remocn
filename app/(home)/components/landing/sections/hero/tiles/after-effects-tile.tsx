import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { AfterEffectsMark } from "./ae-mark";
import { aeDuration, FPS, type HeroTilesConfig } from "./config";
import saved from "./hero-tiles.json";
import { LiveAeTile } from "./live-tiles";

const config = saved as HeroTilesConfig;

/** The percent the stalled render creeps up by after it has stalled. */
const CREEP = 0.8;

/**
 * The headline's After Effects tile. A stalled render is drawn in CSS, as the
 * same picture as AeTileComposition's (./ae-tile.tsx); `cqw` is a percent of
 * the tile's side.
 */
export function AfterEffectsTile({ className }: { className?: string }) {
  const { mode, tilt, stallAt, delay } = config.ae;
  if (mode !== "stalled") return <LiveAeTile className={className} />;
  const total = aeDuration(config);
  return (
    <span
      className={cn(
        "relative block shrink-0 [container-type:inline-size]",
        className,
      )}
    >
      <span className="absolute inset-x-[10%] top-[104%] block h-[8cqw] rounded-[50%] bg-[#00005B] opacity-32 blur-[4.667cqw]" />
      <span
        className="absolute inset-0 block origin-bottom overflow-hidden rounded-[18%]"
        style={{ transform: `rotate(${tilt}deg)` }}
      >
        <AfterEffectsMark className="block size-full" />
        <span className="absolute inset-x-[14%] bottom-[12%] block h-[4.667cqw] overflow-hidden rounded-[2.333cqw] bg-[#00005B99] shadow-[inset_0_0_0_0.667cqw_#9999FF66]">
          <span
            data-loop
            className="block size-full animate-[tile-stall_linear_infinite] rounded-[inherit] bg-[#9999FF] motion-reduce:[animation-play-state:paused]"
            style={
              {
                "--stall-at": `${stallAt - 100}%`,
                "--stall-end": `${Math.min(stallAt + CREEP, 99.9) - 100}%`,
                animationDuration: `${total / FPS}s`,
                // The page opens on the middle of the loop, already stalled.
                animationDelay: `${(delay - 1.5 * total) / FPS}s`,
              } as CSSProperties
            }
          />
        </span>
      </span>
    </span>
  );
}
