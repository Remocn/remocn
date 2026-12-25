"use client";

import { useEffect, useRef } from "react";
import { createSprings, type Spring } from "@/lib/spring";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";
import { MetalRing } from "../ui/metal-ring";

export type Rect = {
  left: number;
  width: number;
  top?: number;
  enter?: "fade" | "from-right";
  behind?: boolean;
  /** Ring the pill with the travelling `border-metal` (Sponsors). */
  metal?: boolean;
};

const LEAD: Spring = { stiffness: 560, damping: 44, mass: 0.6 };
const TRAIL: Spring = { stiffness: 170, damping: 19, mass: 0.9 };
const SWEEP: Spring = { stiffness: 420, damping: 20, mass: 0.8 };

export function StretchPill({
  rect,
  className,
}: {
  rect: Rect | null;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const pillRef = useRef<HTMLSpanElement>(null);
  const edgesRef = useRef<ReturnType<typeof createSprings>>(null);
  const shown = useRef(false);

  useEffect(() => {
    const edges = createSprings([0, 0, 0], {
      rest: 0.05,
      draw: ([left, right, top]) => {
        const pill = pillRef.current;
        if (!pill) return;
        pill.style.transform = `translate(${left}px, ${top}px)`;
        pill.style.width = `${Math.max(right - left, 0)}px`;
      },
    });
    edgesRef.current = edges;
    return edges.stop;
  }, []);

  const targetLeft = rect?.left;
  const targetRight = rect ? rect.left + rect.width : undefined;
  const targetTop = rect?.top ?? 0;
  const enter = rect?.enter ?? "fade";
  useEffect(() => {
    const edges = edgesRef.current;
    if (!edges) return;
    if (targetLeft === undefined || targetRight === undefined) {
      shown.current = false;
      return;
    }
    const target = [targetLeft, targetRight, targetTop];
    if (!shown.current || reduced) {
      shown.current = true;
      if (enter === "from-right" && !reduced) {
        edges.jump([targetRight, targetRight, targetTop]);
        edges.to(target, SWEEP);
      } else {
        edges.jump(target);
      }
      return;
    }
    const movingRight = targetLeft > edges.values[0];
    edges.to(target, movingRight ? [TRAIL, LEAD, LEAD] : [LEAD, TRAIL, LEAD]);
  }, [targetLeft, targetRight, targetTop, enter, reduced]);

  return (
    <span
      ref={pillRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-0 left-0 -z-10 h-(--hdr-item-h) w-0 rounded-(--hdr-item-r) bg-surface/55 motion-reduce:transition-none",
        rect && !rect.behind ? "opacity-100" : "opacity-0",
        rect?.behind
          ? "[transition:opacity_100ms_linear_240ms]"
          : "[transition:opacity_160ms_ease-out]",
        className,
      )}
    >
      {/* The ring sits on the pill's edge (inset by its width, so it doesn't
          grow the pill). Paused while hidden so it doesn't tick for nothing. */}
      <span
        className={cn(
          "absolute inset-0.5 rounded-[calc(var(--hdr-item-r)-2px)] [transition:opacity_200ms_ease-out] motion-reduce:transition-none",
          !rect?.metal && "opacity-0",
        )}
      >
        <MetalRing
          width={2}
          className={cn(!rect?.metal && "before:[animation-play-state:paused]")}
        />
      </span>
    </span>
  );
}
