"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { createSprings, directSpring } from "@/lib/spring";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

const FOLLOW = directSpring(0.06);

const TONES = {
  sunken: { color: "var(--surface)", radius: 12 },
  plain: { color: "var(--surface-muted)", radius: 10 },
} as const;

const TARGET = "[data-menu-link]:not([data-no-highlight])";

export function HoverZone({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  const zoneRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const zone = zoneRef.current;
    const mark = markRef.current;
    if (!zone || !mark) return;
    const box = createSprings([0, 0, 0, 0, TONES.plain.radius], {
      rest: 0.05,
      draw: ([x, y, width, height, radius]) => {
        mark.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        mark.style.width = `${width}px`;
        mark.style.height = `${height}px`;
        mark.style.borderRadius = `${radius}px`;
      },
    });
    let current: Element | null = null;
    let visible = false;

    const follow = (target: EventTarget | null) => {
      const link = target instanceof Element ? target.closest(TARGET) : null;
      if (!link || !zone.contains(link) || link === current) return;
      current = link;
      const zoneRect = zone.getBoundingClientRect();
      const rect = link.getBoundingClientRect();
      const toneName = link.closest<HTMLElement>("[data-tone]")?.dataset.tone;
      const tone = toneName === "sunken" ? TONES.sunken : TONES.plain;
      const next = [
        rect.left - zoneRect.left,
        rect.top - zoneRect.top,
        rect.width,
        rect.height,
        tone.radius,
      ];
      const appears = !visible || reduced;
      // It fades in with its color already on.
      mark.style.transitionProperty = reduced
        ? "none"
        : appears
          ? "opacity"
          : "";
      mark.style.backgroundColor = tone.color;
      if (appears) {
        box.jump(next);
        visible = true;
        setShown(true);
      } else {
        box.to(next, FOLLOW);
      }
    };

    const hide = () => {
      current = null;
      visible = false;
      setShown(false);
    };

    const onOver = (event: PointerEvent) => follow(event.target);
    const onFocusIn = (event: FocusEvent) => follow(event.target);
    const onFocusOut = (event: FocusEvent) => {
      if (!zone.contains(event.relatedTarget as Node | null)) hide();
    };

    zone.addEventListener("pointerover", onOver);
    zone.addEventListener("pointerleave", hide);
    zone.addEventListener("focusin", onFocusIn);
    zone.addEventListener("focusout", onFocusOut);
    return () => {
      box.stop();
      zone.removeEventListener("pointerover", onOver);
      zone.removeEventListener("pointerleave", hide);
      zone.removeEventListener("focusin", onFocusIn);
      zone.removeEventListener("focusout", onFocusOut);
    };
  }, [reduced]);

  return (
    <div ref={zoneRef} className={cn("relative isolate", className)}>
      <span
        ref={markRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-0 motion-reduce:transition-none",
          shown
            ? "[transition:opacity_100ms_ease-out,background-color_90ms_ease-out]"
            : "opacity-0 [transition:opacity_160ms_ease-out]",
        )}
      />
      {children}
    </div>
  );
}
