import type { ComponentProps, ReactNode } from "react";
import { IntentLink } from "@/components/intent-link";
import { cn } from "@/lib/utils";
import { RemocnMark } from "../../../ui/remocn-mark";
import type { ChipTile, PickedBlock } from "./scenarios";

const TILE =
  "relative flex size-[26px] shrink-0 items-center justify-center overflow-hidden rounded-tile";
const LIGHT_TILE = `${TILE} bg-white text-[#0E1012] shadow-[0_0_0_1px_#0E101214]`;
const DARK_TILE = `${TILE} bg-[#0E1012]`;
const STILL = "motion-reduce:animate-none";

/** What comes into focus and leaves it, from the most blurred copy on. */
const FOCUS = [
  "animate-tile-focus-far blur-[3px] motion-reduce:hidden",
  "animate-tile-focus-near blur-[0.8px] motion-reduce:hidden",
  `animate-tile-focus ${STILL}`,
];

/** What blurs on its way from one picture to the next. */
const RUSH = [
  "animate-tile-rush-far blur-[1.5px] motion-reduce:hidden",
  "animate-tile-rush-near blur-[0.75px] motion-reduce:hidden",
  `animate-tile-rush ${STILL}`,
];

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/**
 * One picture under several blurs. A blur that changes is drawn by the page,
 * sixty times a second for as long as the tile loops; under blurs that stay as
 * they are, copies can trade places by opacity without it. Their opacities add
 * up to one at every moment, and `plus-lighter` adds the pictures up the same
 * way. The parent has to be `isolate`.
 */
function Copies({
  under,
  className,
  ...props
}: ComponentProps<"span"> & { under: string[] }) {
  return under.map((blur) => (
    <span
      key={blur}
      className={cn("mix-blend-plus-lighter", blur, className)}
      {...props}
    />
  ));
}

function Tile({ tile }: { tile: ChipTile }) {
  switch (tile.kind) {
    case "drift":
      return (
        <span data-tile className={TILE}>
          <span
            className={cn(
              "absolute top-0 left-0 h-[121.875%] w-[260%] animate-tile-drift bg-[length:100%_100%]",
              STILL,
            )}
            style={{ backgroundImage: tile.image }}
          />
        </span>
      );
    case "gradient":
      return (
        <span data-tile className={TILE}>
          <span
            className={cn(
              "absolute inset-y-0 left-0 w-[200%] animate-tile-pan",
              STILL,
            )}
            style={{ backgroundImage: tile.background }}
          />
        </span>
      );
    case "blur-in":
      return (
        <span data-tile className={LIGHT_TILE}>
          <span className={cn("isolate grid animate-tile-blur-in", STILL)}>
            <Copies
              under={FOCUS}
              className="col-start-1 row-start-1 text-mono font-bold tracking-[-0.04em]"
            >
              Aa
            </Copies>
          </span>
        </span>
      );
    case "typewriter":
      return (
        <span data-tile className={cn(LIGHT_TILE, "gap-px")}>
          <span className="relative text-mono font-bold tracking-[-0.04em] motion-safe:[clip-path:inset(0)]">
            Aa
            <span className="absolute inset-0 animate-tile-type bg-white motion-reduce:hidden" />
          </span>
          <span className="h-3 w-[1.5px] animate-[caret-blink_1.06s_steps(1)_infinite] rounded-full bg-primary motion-reduce:hidden" />
        </span>
      );
    case "zoom":
      return (
        <span data-tile className={cn(TILE, "bg-[#E4E4E7]")}>
          <span
            className={cn(
              "absolute inset-[5px] isolate animate-tile-zoom",
              STILL,
            )}
          >
            <Copies
              under={FOCUS}
              className="absolute inset-0 rounded-[3px] [animation-duration:2.6s]"
              style={{ backgroundColor: tile.color }}
            />
          </span>
        </span>
      );
    case "whip":
      return (
        <span data-tile className={cn(TILE, "justify-start")}>
          <span
            className={cn(
              "relative isolate h-full w-[300%] shrink-0 animate-tile-whip",
              STILL,
            )}
          >
            <Copies
              under={RUSH}
              className="absolute inset-0"
              style={{
                background: `linear-gradient(90deg, ${tile.color} 33.333%, #E4E4E7 33.333% 66.667%, ${tile.color} 66.667%)`,
              }}
            />
          </span>
        </span>
      );
    case "glitch": {
      const split = `linear-gradient(90deg, ${tile.color} 55%, #0E1012 55%)`;
      return (
        <span data-tile className={TILE} style={{ background: split }}>
          <span
            className={cn(
              "absolute inset-x-0 top-0 h-[9px] animate-tile-glitch",
              STILL,
            )}
            style={{ background: split }}
          />
          <span
            className={cn(
              "absolute inset-x-0 bottom-0 h-[8px] animate-tile-glitch [animation-delay:-0.12s] [animation-direction:reverse]",
              STILL,
            )}
            style={{ background: split }}
          />
        </span>
      );
    }
    case "caption":
      return (
        <span data-tile className={cn(DARK_TILE, "gap-[3px]")}>
          {["", "[animation-delay:-1.2s]"].map((delay) => (
            <span
              key={delay}
              className="h-1.5 w-[7px] overflow-hidden rounded-[2px]"
            >
              <span
                className={cn(
                  "block h-full w-[200%] animate-tile-karaoke bg-[linear-gradient(90deg,#F0ABFC_50%,#4A4E52_50%)]",
                  delay,
                  STILL,
                )}
              />
            </span>
          ))}
        </span>
      );
    case "terminal":
      return (
        <span data-tile className={cn(DARK_TILE, "gap-[2px] text-[#86EFAC]")}>
          <svg viewBox="0 0 24 24" className="size-3 shrink-0">
            <path d="m7 7 5 5-5 5" {...stroke} strokeWidth={2.8} />
          </svg>
          <span
            className={cn(
              "h-[2px] w-[8px] origin-left animate-tile-line rounded-full bg-[#86EFAC]",
              STILL,
            )}
          />
        </span>
      );
    case "chart":
      return (
        <span
          data-tile
          className={cn(LIGHT_TILE, "items-end gap-[2px] pb-[6px]")}
        >
          {[
            "h-1.5 bg-[#C026D3]",
            "h-2.5 bg-[#C026D3] [animation-delay:0.12s]",
            "h-3.5 bg-[#A800B7] [animation-delay:0.24s]",
          ].map((bar) => (
            <span
              key={bar}
              className={cn(
                "w-[3px] origin-bottom animate-tile-grow rounded-[1px]",
                bar,
                STILL,
              )}
            />
          ))}
        </span>
      );
    case "check":
      return (
        <span data-tile className={cn(LIGHT_TILE, "text-[#22C55E]")}>
          <span className="relative overflow-hidden">
            <svg viewBox="0 0 24 24" className="size-4">
              <path
                d="M20 6 9 17l-5-5"
                className={cn("animate-tile-fade", STILL)}
                {...stroke}
              />
            </svg>
            <span className="absolute inset-0 animate-tile-draw bg-white motion-reduce:hidden" />
          </span>
        </span>
      );
    case "cursor":
      return (
        <span data-tile className={LIGHT_TILE}>
          <span className={cn("animate-tile-cursor", STILL)}>
            <svg viewBox="0 0 24 24" className="size-3.5">
              <path
                d="M5 3l14 7.5-6.2 1.8L10 19z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </span>
      );
    case "number":
      return (
        <span data-tile className={cn(DARK_TILE, "items-start")}>
          <span
            className={cn(
              "flex animate-tile-roll flex-col text-[11px] text-white tabular-nums",
              STILL,
            )}
          >
            {["42", "43", "44", "42"].map((value, i) => (
              <span
                key={`${value}-${i}`}
                className="flex h-[26px] items-center"
              >
                {value}
              </span>
            ))}
          </span>
        </span>
      );
    case "logo":
      return (
        <span data-tile className={cn(DARK_TILE, "text-white")}>
          <span className={cn("animate-tile-pop", STILL)}>
            <RemocnMark className="h-3 w-[11px]" />
          </span>
        </span>
      );
    case "scanlines":
      return (
        <span data-tile className={cn(TILE, "animate-tile-flicker", STILL)}>
          <span
            className={cn(
              "absolute inset-x-0 -top-1 h-[calc(100%+4px)] animate-tile-scanline bg-[repeating-linear-gradient(0deg,#0E1012_0_2px,#1F3D2A_2px_4px)]",
              STILL,
            )}
          />
        </span>
      );
  }
}

/**
 * The pill shell: a link to the active block's docs page. Children stack in a
 * single grid cell (see PickedSlot), and the clip keeps the rolling content
 * inside the pill.
 */
export function PickedPill({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <IntentLink
      href={href}
      aria-label={label}
      className="grid overflow-clip rounded-control-sm bg-surface-muted py-[5px] pr-3 pl-[5px] outline-none transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </IntentLink>
  );
}

/** Tile + docs title of one picked block. */
export function PickedContent({
  block,
  sizer = false,
  className,
}: {
  block: PickedBlock;
  sizer?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "col-start-1 row-start-1 flex items-center gap-2",
        className,
      )}
    >
      {sizer ? (
        <span className="size-[26px] shrink-0" />
      ) : (
        <Tile tile={block.tile} />
      )}
      <span className="text-[13px] leading-4 whitespace-nowrap text-foreground">
        {block.title}
      </span>
    </span>
  );
}
