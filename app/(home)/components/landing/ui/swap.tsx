"use client";

import { type CSSProperties, type ReactNode, useState } from "react";
import { cn } from "@/lib/utils";

const LAYER =
  "[animation-fill-mode:both] [animation-timing-function:cubic-bezier(0.25,0.46,0.45,0.94)]";

/**
 * Rolls over to new content when `value` changes: the old leaves through the
 * top while the new comes in from below, and under reduced motion they fade.
 * What it opens with is simply there. The keyframes and the custom properties
 * for the distances are in globals.css.
 */
export function Swap<Value>({
  value,
  duration,
  delay = 0,
  className,
  leavingClassName,
  children,
}: {
  value: Value;
  /** Seconds, like `delay`. */
  duration: number;
  delay?: number;
  className?: string;
  /** Takes the old content out of the layout, where they can't share a cell. */
  leavingClassName?: string;
  children: (value: Value) => ReactNode;
}) {
  const [layers, setLayers] = useState([{ value, turn: 0 }]);
  const current = layers[layers.length - 1];
  if (current.value !== value) {
    setLayers([current, { value, turn: current.turn + 1 }]);
  }

  const timing: CSSProperties = {
    animationDuration: `${duration}s`,
    animationDelay: `${delay}s`,
  };
  return layers.map((layer) => {
    const leaving = layer !== current;
    return (
      <span
        key={layer.turn}
        style={timing}
        className={cn(
          LAYER,
          className,
          leaving
            ? "[animation-name:swap-out] motion-reduce:[animation-name:swap-fade-out]"
            : layer.turn > 0 &&
                "[animation-name:swap-in] motion-reduce:[animation-name:swap-fade-in]",
          leaving && leavingClassName,
        )}
        onAnimationEnd={
          leaving
            ? (event) => {
                if (event.target !== event.currentTarget) return;
                setLayers((list) => list.filter((item) => item !== layer));
              }
            : undefined
        }
      >
        {children(layer.value)}
      </span>
    );
  });
}
