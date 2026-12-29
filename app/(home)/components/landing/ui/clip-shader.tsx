"use client";

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import type { ShaderClip } from "../baked/resolve";
import { ShaderCanvas } from "./shader-canvas";
import { useInView, useTabOpen } from "./use-near";

/** The canvas the registry components are drawn on. */
const CANVAS = { width: 1280, height: 720 };
/** The live composition is laid out at twice the size of its box. */
const DENSITY = 2;

type Box = { width: number; height: number };

/**
 * Dots and grain are drawn in canvas pixels, so their canvas keeps its size
 * and is scaled to cover the box, in the two steps of the live composition.
 * The background belongs on the box in between: Chrome averages the canvas once
 * per step only if that box paints something, and in a single pass the grain
 * comes out twice as harsh.
 */
function ScaledCanvas({
  box,
  zoom,
  background,
  children,
}: {
  box: Box;
  zoom: number;
  background: string;
  children: (style: CSSProperties) => ReactNode;
}) {
  const width = box.width * DENSITY;
  const height = box.height * DENSITY;
  const cover = Math.max(width / CANVAS.width, height / CANVAS.height);
  return (
    <span
      className="absolute top-0 left-0 block"
      style={{
        width,
        height,
        background,
        transform: `scale(${1 / DENSITY})`,
        transformOrigin: "0 0",
      }}
    >
      {children({
        position: "absolute",
        left: (width - CANVAS.width) / 2,
        top: (height - CANVAS.height) / 2,
        ...CANVAS,
        transform: `scale(${cover * zoom})`,
      })}
    </span>
  );
}

/** A gradient has no detail to lose: it's drawn once, at the size of its box. */
function coverScale({ width, height }: Box, zoom: number) {
  const cover = Math.max(width, (height * CANVAS.width) / CANVAS.height);
  return (cover * zoom) / Math.max(width, height);
}

/** Runs a clip that is nothing but a paper shader, without Remotion. */
export default function ClipShader({
  clip: { shader, props, background, zoom, start, still },
  active = true,
}: {
  clip: ShaderClip;
  active?: boolean;
}) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const inView = useInView(boxRef);
  const tabOpen = useTabOpen();
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const node = boxRef.current;
    if (!node) return;
    const resize = new ResizeObserver(() =>
      setBox({ width: node.offsetWidth, height: node.offsetHeight }),
    );
    resize.observe(node);
    return () => resize.disconnect();
  }, []);

  const speed = Number(props.speed ?? 1);
  const motion = {
    speed: active && inView && tabOpen && !reduced ? speed : 0,
    // Where it starts, in ms of its own time; it runs on by itself from there.
    frame: (reduced ? still : start) * speed * 1000,
  };

  return (
    <span ref={boxRef} className="absolute inset-0 block overflow-clip">
      {box &&
        (shader === "mesh-gradient" ? (
          <ShaderCanvas
            shader={shader}
            props={{ ...props, fit: "cover", scale: coverScale(box, zoom) }}
            {...motion}
            minPixelRatio={1}
            style={{ position: "absolute", inset: 0 }}
          />
        ) : (
          <ScaledCanvas box={box} zoom={zoom} background={background}>
            {(style) => (
              <ShaderCanvas
                shader={shader}
                props={{ ...props, fit: "cover" }}
                {...motion}
                style={style}
              />
            )}
          </ScaledCanvas>
        ))}
    </span>
  );
}
