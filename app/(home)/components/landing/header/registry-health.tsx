"use client";

import {
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  formatHealthPoints,
  REGISTRY_HEALTH_STATUS_LABEL,
  type RegistryHealth,
  type RegistryHealthStatus,
} from "@/lib/registry-health";
import { cn } from "@/lib/utils";
import { RegistryHealthCard, ShadcnMark } from "./registry-health-card";

// Healthy is the expected state and needs no signal; anything else gets a dot.
const STATUS_DOT: Partial<Record<RegistryHealthStatus, string>> = {
  observing: "bg-muted-foreground",
  degraded: "bg-amber-500",
  unavailable: "bg-destructive",
};

const OPEN_DELAY = 80;
const CLOSE_DELAY = 150;
/** A click this soon after the card opened by itself was meant to open it. */
const SAME_GESTURE = 500;

/**
 * "Healthy 98.9" header button, fed live data from the shadcn directory (see
 * `RegistryHealthBadge`). The card opens on hover, on keyboard focus and on
 * click. It hangs 7px under the button, right edge 6px past it (as in the
 * design). Like the Docs menu it sits in the header, always there and inert
 * while closed: a popover library for it alone is 60 KB on every page.
 */
export function RegistryHealthButton({ health }: { health: RegistryHealth }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const openedAt = useRef(0);
  const cardId = useId();
  const label = REGISTRY_HEALTH_STATUS_LABEL[health.status];
  const score = formatHealthPoints(health.score);
  const dot = STATUS_DOT[health.status];

  const show = (next: boolean) => {
    clearTimeout(timer.current);
    if (next && !open) openedAt.current = performance.now();
    setOpen(next);
  };
  const showLater = (next: boolean, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => show(next), delay);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return;
    const close = () => {
      clearTimeout(timer.current);
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      // The card turns inert as it closes, which would drop focus to <body>.
      const trigger = triggerRef.current;
      if (
        trigger !== document.activeElement &&
        rootRef.current?.contains(document.activeElement)
      ) {
        trigger?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  /** The button and its card hold the card open together. */
  const holder = {
    onPointerEnter(event: ReactPointerEvent) {
      if (event.pointerType === "mouse") showLater(true, OPEN_DELAY);
    },
    onPointerLeave(event: ReactPointerEvent) {
      if (event.pointerType === "mouse") showLater(false, CLOSE_DELAY);
    },
    onBlur(event: FocusEvent) {
      const next = event.relatedTarget;
      if (next && !rootRef.current?.contains(next)) show(false);
    },
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        {...holder}
        ref={triggerRef}
        type="button"
        aria-label={`Registry health: ${label}, ${score} out of 100`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={cardId}
        data-pill="right"
        onFocus={(event) => {
          // Not when Escape sends focus back here from inside the card.
          if (rootRef.current?.contains(event.relatedTarget)) return;
          if (event.currentTarget.matches(":focus-visible")) show(true);
        }}
        onClick={() => {
          if (!open) show(true);
          else if (performance.now() - openedAt.current > SAME_GESTURE) {
            show(false);
          }
        }}
        className="relative flex h-(--hdr-item-h) cursor-default items-center gap-2 rounded-(--hdr-item-r) px-[calc(var(--hdr-pad)+1px)] text-ui text-foreground-nav outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ShadcnMark className="size-[18px]" />
        {dot && (
          <span aria-hidden="true" className={cn("size-2 rounded-full", dot)} />
        )}
        {label}
        <span className="text-muted-foreground tabular-nums">{score}</span>
      </button>
      <div
        {...holder}
        id={cardId}
        role="dialog"
        aria-label="Registry health"
        inert={!open}
        className={cn(
          "absolute top-full -right-1.5 z-50 pt-[7px]",
          open
            ? "visible"
            : "pointer-events-none invisible [transition:visibility_0s_linear_150ms]",
        )}
      >
        <div
          // It grows out of the button's middle, 75px from the card's edge.
          className={cn(
            "w-[348px] origin-[calc(100%-75px)_-7px] rounded-[22px] bg-card p-2 shadow-[0_0_0_1px_rgb(14_16_18/7%),0_24px_48px_-20px_rgb(14_16_18/28%)] transition-[opacity,scale] duration-150 ease-out dark:shadow-[0_0_0_1px_rgb(255_255_255/8%),0_24px_48px_-20px_rgb(0_0_0/60%)]",
            !open && "scale-[0.98] opacity-0",
          )}
        >
          <RegistryHealthCard health={health} />
        </div>
      </div>
    </div>
  );
}
