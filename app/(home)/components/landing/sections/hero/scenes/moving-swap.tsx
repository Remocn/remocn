"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import type { SwapTransition } from "./config";

const SWAP_EASE = [0.7, 0, 0.2, 1] as const;

/** The swaps that move the whole card's content; the rest swap in place. */
export type MovingTransition = Exclude<SwapTransition, "dither" | "cut">;

function swapVariants(transition: MovingTransition) {
  switch (transition) {
    case "whip":
      return {
        initial: { x: "105%", filter: "blur(8px)" },
        animate: { x: "0%", filter: "blur(0px)" },
        exit: { x: "-105%", filter: "blur(8px)" },
      };
    case "zoom":
      return {
        initial: { scale: 0.86, opacity: 0, filter: "blur(10px)" },
        animate: { scale: 1, opacity: 1, filter: "blur(0px)" },
        exit: { scale: 1.14, opacity: 0, filter: "blur(10px)" },
      };
    case "flip":
      return {
        initial: { rotateY: -90 },
        animate: { rotateY: 0 },
        exit: { rotateY: 90 },
      };
  }
}

/** Loaded on demand: the page itself swaps by a cut, only the lab tries these. */
export function MovingSwap({
  transition,
  scenario,
  children,
}: {
  transition: MovingTransition;
  scenario: number;
  children: ReactNode;
}) {
  return (
    <AnimatePresence
      initial={false}
      mode={transition === "flip" ? "wait" : "sync"}
    >
      <motion.div
        key={scenario}
        {...swapVariants(transition)}
        transition={{
          duration: transition === "flip" ? 0.28 : 0.5,
          ease: SWAP_EASE,
        }}
        className="absolute inset-0"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
