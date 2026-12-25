"use client";

import { createContext, memo, type ReactNode, useContext, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  ClaudeCodeIcon,
  CursorIcon,
  GeminiIcon,
  OpenAIIcon,
} from "../../../ui/brand-icons";
import { Swap } from "../../../ui/swap";
import { useInView } from "../../../ui/use-near";
import { PickedContent, PickedPill } from "./picked-chip";
import { AGENT_LABEL, type AgentId, SCENARIOS } from "./scenarios";
import {
  type ComposerState,
  INITIAL,
  useComposerLoop,
} from "./use-composer-loop";

/** Picks swap as a left-to-right ripple, like a logo carousel wave. */
const PICK_DURATION = 0.45;
const PICK_STAGGER = 0.09;

type LoopContext = { state: ComposerState; reducedMotion: boolean };

const ComposerLoopContext = createContext<LoopContext | null>(null);

function useLoop() {
  const value = useContext(ComposerLoopContext);
  if (!value) throw new Error("Composer parts must render inside ComposerLoop");
  return value;
}

/** The composer `<figure>`: owns the loop, which runs only on screen. */
export function ComposerLoop({
  className,
  label,
  children,
}: {
  className?: string;
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const loop = useComposerLoop(ref);
  return (
    <ComposerLoopContext.Provider value={loop}>
      <figure ref={ref} aria-label={label} className={className}>
        {children}
      </figure>
    </ComposerLoopContext.Provider>
  );
}

const AGENT_ICON: Record<AgentId, (className: string) => ReactNode> = {
  "claude-code": (c) => <ClaudeCodeIcon className={c} />,
  codex: (c) => <OpenAIIcon className={cn(c, "text-foreground")} />,
  cursor: (c) => <CursorIcon className={cn(c, "text-foreground")} />,
  "gemini-cli": (c) => <GeminiIcon className={c} />,
};

/** "Claude Code · ~/acme-launch", swapping agents between prompts. */
export function AgentLine() {
  return <AgentSwap index={useLoop().state.agentIndex} />;
}

// The loop's state changes with every letter typed. What shows only the agent
// or the picks is memoized, so that a letter doesn't render it again.
const AgentSwap = memo(function AgentSwap({ index }: { index: number }) {
  return (
    <div className="relative flex h-5 items-center md:h-[22px]">
      <Swap
        value={index}
        duration={0.35}
        className="flex items-center gap-2 md:gap-2.5"
        leavingClassName="absolute inset-y-0 left-0"
      >
        {(shown) => <Agent {...SCENARIOS[shown]} />}
      </Swap>
    </div>
  );
});

function Agent({ agent, folder }: { agent: AgentId; folder: string }) {
  return (
    <>
      {AGENT_ICON[agent]("size-5 shrink-0 md:size-[22px]")}
      <span className="flex items-center gap-2 md:hidden">
        <span className="text-[14px] leading-[18px] text-foreground">
          {AGENT_LABEL[agent]}
        </span>
        <span className="font-mono text-mono text-muted-foreground">
          {folder}
        </span>
      </span>
      <span className="hidden text-caption whitespace-pre text-muted-foreground md:inline">
        {`${AGENT_LABEL[agent]} · `}
        <span className="font-mono">{folder}</span>
      </span>
    </>
  );
}

/**
 * The prompt being typed. Every prompt is laid out invisibly in the same grid
 * cell, so the paragraph keeps the height of the tallest one and the controls
 * below never move.
 */
export function TypedPrompt({ className }: { className?: string }) {
  const { state, reducedMotion } = useLoop();
  const prompt = SCENARIOS[state.index].prompt;
  const typed = prompt.slice(0, state.typed);
  const selectionStart = state.selectionStart ?? state.typed;
  const blinking = state.phase === "hold" || state.phase === "empty";

  return (
    <p className={cn("grid", className)}>
      <span className="sr-only">{SCENARIOS[0].prompt}</span>
      {SCENARIOS.map((scenario) => (
        <span
          key={scenario.agent}
          aria-hidden="true"
          className="invisible col-start-1 row-start-1"
        >
          {scenario.prompt}
        </span>
      ))}
      <span
        key={reducedMotion ? state.index : "typed"}
        aria-hidden="true"
        className={cn(
          "col-start-1 row-start-1",
          state !== INITIAL &&
            "motion-reduce:animate-[swap-fade-in_0.3s_ease-out]",
        )}
      >
        {typed.slice(0, selectionStart)}
        {selectionStart < typed.length && (
          // A new element for every word: one that grows to the left counts
          // as text that jumped (layout shift), though no letter moves.
          <span
            key={selectionStart}
            className="rounded-[3px] bg-primary-tint box-decoration-clone text-foreground"
          >
            {typed.slice(selectionStart)}
          </span>
        )}
        {!reducedMotion && (
          <span
            data-loop
            className={cn(
              "ml-px inline-block h-[1.05em] w-[2px] translate-y-[0.16em] rounded-full bg-primary",
              blinking && "animate-[caret-blink_1.06s_steps(1)_infinite]",
              state.selectionStart !== null && "opacity-0",
            )}
          />
        )}
      </span>
    </p>
  );
}

/** The four blocks the agent picked, swapping as a wave per prompt. */
export function PickedRow() {
  const { state } = useLoop();
  const ref = useRef<HTMLUListElement>(null);
  // The row can be below the fold while the prompt above it is typing. Its
  // icons loop, some of them with a blur, which keeps the main thread at work.
  const inView = useInView(ref);

  return (
    <ul
      ref={ref}
      data-paused={inView ? undefined : ""}
      className="flex items-center gap-2"
    >
      {[0, 1, 2, 3].map((slot) => (
        <PickedSlot key={slot} slot={slot} activeIndex={state.pickedIndex} />
      ))}
    </ul>
  );
}

/**
 * One pill. The pill itself never moves or resizes: every block that can land
 * in this slot is laid out invisibly in the same grid cell, so the pill is as
 * wide as the longest of them, and only the content rolls vertically inside
 * it (clipped), like a slot-machine reel.
 */
const PickedSlot = memo(function PickedSlot({
  slot,
  activeIndex,
}: {
  slot: number;
  activeIndex: number;
}) {
  const block = SCENARIOS[activeIndex].picked[slot];

  return (
    <li className="shrink-0">
      <PickedPill href={block.href} label={block.title}>
        {SCENARIOS.map((scenario) => (
          <PickedContent
            key={scenario.picked[slot].name}
            block={scenario.picked[slot]}
            sizer
            className="invisible"
          />
        ))}
        <Swap
          value={activeIndex}
          duration={PICK_DURATION}
          delay={slot * PICK_STAGGER}
          className="col-start-1 row-start-1 flex [--swap-blur:2px] [--swap-from:100%] [--swap-to:-100%]"
        >
          {(index) => <PickedContent block={SCENARIOS[index].picked[slot]} />}
        </Swap>
      </PickedPill>
    </li>
  );
});
