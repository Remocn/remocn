"use client";

import dynamic from "next/dynamic";
import {
  type Ref,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createSprings, type Spring } from "@/lib/spring";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";
import { whenIdle } from "@/lib/when-idle";
import { SCENES, type Scene } from "../floating-scene";
import { publishComposed, useComposerSignal } from "./composer-signal";
import {
  type ScenesConfig,
  SLOT_DEPTH,
  SLOT_ORDER,
  VIDEO_FRAME,
} from "./config";
import { runDitherSweep } from "./dither-sweep";
import type { SceneSet } from "./sets/types";

const MovingSwap = dynamic(() =>
  import("./moving-swap").then((module) => module.MovingSwap),
);

export type FieldConfig = Pick<ScenesConfig, "frame" | "swap" | "play">;

const HIDDEN_MASK = {
  maskImage: "linear-gradient(#0000, #0000)",
  WebkitMaskImage: "linear-gradient(#0000, #0000)",
};

/**
 * `shown` is on top (masked while the dither sweep hasn't revealed it yet),
 * `previous` stays under it until the swap is over, `standby` is mounted ahead
 * of its turn but hidden and paused.
 */
type LayerRole = "shown" | "previous" | "standby";

const LAYER_Z: Record<LayerRole, number> = {
  shown: 2,
  previous: 1,
  standby: 0,
};

function SceneLayer({
  set,
  scenario,
  slot,
  cycle,
  speed,
  layerRef,
  role = "shown",
  hidden,
}: {
  set: SceneSet;
  scenario: number;
  slot: number;
  cycle: number;
  speed: number;
  layerRef?: Ref<HTMLDivElement>;
  role?: LayerRole;
  hidden?: boolean;
}) {
  const scene = set[scenario][slot];
  return (
    <div
      ref={layerRef}
      className={cn("absolute inset-0", scene.surface)}
      style={{
        zIndex: LAYER_Z[role],
        visibility: role === "standby" ? "hidden" : undefined,
        ...(hidden ? HIDDEN_MASK : undefined),
      }}
    >
      {scene.render({ cycle, speed }, role !== "standby")}
    </div>
  );
}

/** Lets the scene that just came in finish loading first. */
const WARM_UP_MS = 4000;

function SceneCard({
  slot,
  order,
  scenario,
  config,
  set,
  active,
  follow,
  onComposed,
}: {
  slot: Scene;
  order: number;
  scenario: number;
  config: FieldConfig;
  set: SceneSet;
  active: boolean;
  follow: Follow;
  onComposed: (order: number) => void;
}) {
  const reduced = usePrefersReducedMotion();
  const depth = 1 - (1 - SLOT_DEPTH[slot.index]) * config.frame.depthSpread;
  const reach = config.frame.parallax * depth;
  const target = config.swap.mode === "sync" ? scenario : 0;
  const [shown, setShown] = useState(target);
  const [previous, setPrevious] = useState<number | null>(null);
  // Scenarios whose layer is mounted: the one on show, the one before it until
  // the next is due, and the next one, ahead of its swap, so that swapping
  // doesn't wait for anything to load. The dither sweep has no frames to spare
  // for that at all, so with it every layer stays once it's in.
  const [warm, setWarm] = useState<number[]>(() => [target]);
  const [cycle, setCycle] = useState(0);
  const [previousCycle, setPreviousCycle] = useState(0);
  const cycleRef = useRef(0);
  cycleRef.current = cycle;
  const cardRef = useRef<HTMLDivElement>(null);
  const driftRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const incomingRef = useRef<HTMLDivElement>(null);
  const { top, left, right, rotate } = slot.float;
  const { width, height } = VIDEO_FRAME[slot.index] ?? slot.float;
  const { duration, stagger, transition, cell, band, passes } = config.swap;
  const { speed, loopGap } = config.play;
  const dither = transition === "dither" && !reduced;
  const moving =
    reduced || transition === "dither" || transition === "cut"
      ? null
      : transition;
  const scene = set[shown][slot.index];
  const dotTone = scene.dark ? "#F0ABFC" : "#A800B7";

  const mountLayer = useCallback(
    (next: number) =>
      setWarm((list) =>
        list.includes(next) ? list : [...(dither ? list : [shown]), next],
      ),
    [dither, shown],
  );

  useEffect(() => {
    if (target === shown) return;
    const swap = setTimeout(() => {
      mountLayer(target);
      setPrevious(shown);
      setPreviousCycle(cycleRef.current);
      setShown(target);
      setCycle(0);
    }, order * stagger);
    return () => clearTimeout(swap);
  }, [target, shown, order, stagger, mountLayer]);

  useEffect(() => {
    if (previous === null) return;
    const finish = () => {
      setPrevious(null);
      onComposed(order);
    };
    if (!dither) {
      const done = setTimeout(finish, 500);
      return () => clearTimeout(done);
    }
    const canvas = canvasRef.current;
    const layer = incomingRef.current;
    if (!canvas || !layer) {
      finish();
      return;
    }
    return runDitherSweep({
      canvas,
      layer,
      width,
      height,
      cell,
      band,
      passes,
      duration,
      color: dotTone,
      onDone: finish,
    });
  }, [
    previous,
    dither,
    width,
    height,
    cell,
    band,
    passes,
    duration,
    dotTone,
    order,
    onComposed,
  ]);

  // Mount the next scenario's layer while idle, ahead of its swap.
  const upcoming = (shown + 1) % set.length;
  const needsWarm =
    !moving &&
    visible &&
    config.swap.mode === "sync" &&
    previous === null &&
    !warm.includes(upcoming);
  useEffect(() => {
    if (!needsWarm) return;
    let cancel = () => {};
    const settle = setTimeout(() => {
      cancel = whenIdle(() => mountLayer(upcoming));
    }, WARM_UP_MS);
    return () => {
      clearTimeout(settle);
      cancel();
    };
  }, [needsWarm, upcoming, mountLayer]);

  useEffect(() => {
    const node = cardRef.current;
    if (!node) return;
    // A card just past the edge still shows: it drifts after the pointer,
    // floats, and has a shadow.
    const observer = new IntersectionObserver(
      ([e]) => setVisible(e.isIntersecting),
      { rootMargin: "48px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !driftRef.current) return;
    return follow(driftRef.current, reach);
  }, [reduced, follow, reach]);

  useEffect(() => {
    if (reduced || !visible) return;
    const period = (scene.duration / speed + loopGap) * 1000;
    const id = setInterval(() => setCycle((c) => c + 1), period);
    return () => clearInterval(id);
  }, [reduced, visible, scene, speed, loopGap]);

  const floatPeriod = config.frame.floatPeriod * (1 + (order % 3) * 0.13);
  const floatDelay = (order / SLOT_ORDER.length) * config.frame.floatPeriod;

  const opacity = active ? 1 : 1 - config.swap.dim;
  const [firstOpacity] = useState(opacity);
  useFade(frameRef, opacity, visible);

  const swapping = previous !== null;
  return (
    <div
      ref={cardRef}
      aria-hidden="true"
      className="absolute hidden origin-top-left xl:block"
      style={{ top, left, right, width, height, rotate: `${rotate}deg` }}
    >
      <div ref={driftRef} className="size-full">
        <div
          data-loop
          className="size-full"
          style={
            reduced || config.frame.float === 0
              ? undefined
              : {
                  ["--float-amp" as string]: `${config.frame.float * depth}px`,
                  ["--float-tilt" as string]: `${config.frame.floatTilt}deg`,
                  // Periods differ per card so the field never moves in step.
                  animation: `scene-float ${floatPeriod}s ease-in-out -${floatDelay}s infinite ${visible ? "running" : "paused"}`,
                }
          }
        >
          <div
            ref={frameRef}
            className="relative size-full overflow-hidden rounded-[10px] shadow-[0_0_0_1px_#0E10120A,0_14px_28px_-8px_#0E10121F,0_32px_64px_-24px_#0E101229] [perspective:800px]"
            style={{ opacity: firstOpacity }}
          >
            {!moving ? (
              <>
                {warm.map((layerScenario) => {
                  const role: LayerRole =
                    layerScenario === shown
                      ? "shown"
                      : layerScenario === previous
                        ? "previous"
                        : "standby";
                  const cycles: Record<LayerRole, number> = {
                    shown: cycle,
                    previous: previousCycle,
                    // Not started: it plays from the beginning in its turn.
                    standby: -1,
                  };
                  return (
                    <SceneLayer
                      key={`${config.swap.set}-${layerScenario}`}
                      set={set}
                      scenario={layerScenario}
                      slot={slot.index}
                      cycle={cycles[role]}
                      speed={speed}
                      role={role}
                      layerRef={role === "shown" ? incomingRef : undefined}
                      hidden={swapping && role === "shown" && dither}
                    />
                  );
                })}
                {dither && (
                  <canvas
                    ref={canvasRef}
                    className="pointer-events-none absolute inset-0 z-[3] size-full"
                  />
                )}
              </>
            ) : (
              <MovingSwap transition={moving} scenario={shown}>
                <SceneLayer
                  set={set}
                  scenario={shown}
                  slot={slot.index}
                  cycle={cycle}
                  speed={speed}
                />
              </MovingSwap>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SceneField({
  config,
  set,
  pinned,
}: {
  config: FieldConfig;
  set: SceneSet;
  pinned?: number;
}) {
  const signal = useComposerSignal();
  const scenario = pinned ?? signal.scenario;
  const [activeOrder, setActiveOrder] = useState(SLOT_ORDER.length - 1);
  const follow = usePointerFollowers();

  const firstScenario = useRef(scenario);
  useEffect(() => {
    if (config.swap.mode !== "sync") return;
    if (scenario === firstScenario.current) return;
    firstScenario.current = -1;
    publishComposed(0);
  }, [scenario, config.swap.mode]);

  const onComposed = useCallback((order: number) => {
    setActiveOrder(order);
    publishComposed(order + 1);
  }, []);

  return (
    <>
      {SCENES.map((slot) => {
        const order = SLOT_ORDER.indexOf(slot.index);
        return (
          <SceneCard
            key={slot.index}
            slot={slot}
            order={order}
            scenario={scenario}
            config={config}
            set={set}
            active={config.swap.mode !== "sync" || order === activeOrder}
            follow={follow}
            onComposed={onComposed}
          />
        );
      })}
    </>
  );
}

/**
 * Fades to `opacity` from wherever the last fade has got to, always over the
 * same time. A CSS transition hurries when it is turned back halfway, and a
 * wave of swaps turns every card's back. With nobody to see it there is no
 * fade: a phone hides the cards, and Chrome would run it frame by frame there.
 */
function useFade(
  ref: RefObject<HTMLElement | null>,
  opacity: number,
  visible: boolean,
) {
  const fade = useRef<Animation>(undefined);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const from = getComputedStyle(element).opacity;
    const to = `${opacity}`;
    element.style.opacity = to;
    // The new fade would cover it anyway, but two at once on one element are
    // more than the compositor takes: the page would draw every frame of both.
    fade.current?.cancel();
    if (from === to || !visible) return;
    fade.current = element.animate(
      { opacity: [from, to] },
      { duration: 400, easing: "ease-out" },
    );
  }, [ref, opacity, visible]);
}

const POINTER: Spring = { stiffness: 60, damping: 18, mass: 0.8 };

/** Has `card` drift up to `reach` px after the pointer. Returns what stops it. */
type Follow = (card: HTMLElement, reach: number) => () => void;

function usePointerFollowers(): Follow {
  const cards = useRef(new Map<HTMLElement, number>());

  useEffect(() => {
    // From -1 to 1 across the window.
    const pointer = createSprings([0, 0], {
      rest: 0.0005,
      draw([x, y]) {
        for (const [card, reach] of cards.current) {
          card.style.transform = `translate(${x * reach}px, ${y * reach * 0.6}px)`;
        }
      },
    });
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.to(
        [
          (event.clientX / window.innerWidth) * 2 - 1,
          (event.clientY / window.innerHeight) * 2 - 1,
        ],
        POINTER,
      );
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      pointer.stop();
    };
  }, []);

  return useCallback((card, reach) => {
    cards.current.set(card, reach);
    return () => {
      cards.current.delete(card);
      card.style.transform = "";
    };
  }, []);
}
