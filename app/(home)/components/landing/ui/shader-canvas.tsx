"use client";

import dynamic from "next/dynamic";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { canvasWorker } from "./canvas-worker";
import type { Shading } from "./shader-setup";
import type { CanvasSize, ShaderMessage } from "./shader-worker";

export type ShaderCanvasProps = Shading & { style: CSSProperties };

const PageShader = dynamic(
  // A chunk that fails to load leaves the clip's background, not a crash.
  () => import("./page-shader").catch(() => ({ default: () => null })),
  { ssr: false },
);

/** One worker draws all of the page's shaders. Null when it can't. */
let worker: Worker | null | undefined;
let lastId = 0;
/** By canvas: hands it back to the page. */
const failures = new Map<number, () => void>();

function shaderWorker() {
  if (worker !== undefined) return worker;
  worker = canvasWorker(
    () =>
      new Worker(new URL("./shader-worker.ts", import.meta.url), {
        type: "module",
      }),
  );
  if (!worker) return worker;
  worker.onmessage = ({ data }: MessageEvent<number>) => failures.get(data)?.();
  worker.onerror = () => {
    worker = null;
    for (const fail of [...failures.values()]) fail();
  };
  return worker;
}

function sizeOf(entry: ResizeObserverEntry): CanvasSize {
  const [{ inlineSize, blockSize }] = entry.borderBoxSize;
  const pixelRatio = window.devicePixelRatio;
  // Safari doesn't tell the size in the screen's own pixels.
  const device = entry.devicePixelContentBoxSize?.[0] ?? {
    inlineSize: inlineSize * pixelRatio,
    blockSize: blockSize * pixelRatio,
  };
  return {
    box: { inlineSize, blockSize },
    deviceBox: { inlineSize: device.inlineSize, blockSize: device.blockSize },
    pixelRatio,
  };
}

/** Gives the worker a new canvas in `host`, once there is something to draw. */
function drawInWorker(worker: Worker, host: HTMLElement, onFail: () => void) {
  const id = ++lastId;
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 block size-full";
  host.append(canvas);

  let shading: Shading | undefined;
  let started = false;
  const send = (message: ShaderMessage, transfer: Transferable[] = []) =>
    worker.postMessage(message, transfer);

  const resize = new ResizeObserver(([entry]) => {
    const size = sizeOf(entry);
    if (started) {
      send({ id, type: "resize", size });
    } else if (shading) {
      started = true;
      const offscreen = canvas.transferControlToOffscreen();
      send({ id, type: "start", canvas: offscreen, shading, size }, [
        offscreen,
      ]);
    }
  });
  resize.observe(host, {
    // Changes with the browser's zoom too.
    box:
      "devicePixelContentBoxSize" in ResizeObserverEntry.prototype
        ? "device-pixel-content-box"
        : "content-box",
  });

  const stop = () => {
    resize.disconnect();
    canvas.remove();
    failures.delete(id);
    if (started) send({ id, type: "stop" });
  };
  failures.set(id, () => {
    stop();
    onFail();
  });

  return {
    change(next: Shading) {
      shading = next;
      if (started) send({ id, type: "change", shading });
    },
    stop,
  };
}

function WorkerShader({
  worker,
  style,
  onFail,
  ...shading
}: ShaderCanvasProps & { worker: Worker; onFail: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const drawing = useRef<ReturnType<typeof drawInWorker>>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    const drawn = drawInWorker(worker, hostRef.current, onFail);
    drawing.current = drawn;
    return drawn.stop;
  }, [worker, onFail]);

  useEffect(() => drawing.current?.change(shading));

  return <div ref={hostRef} style={style} />;
}

/** One of paper's shaders: drawn in a worker, or on the page where it has to. */
export function ShaderCanvas(props: ShaderCanvasProps) {
  const [drawer, setDrawer] = useState(shaderWorker);
  const drawOnPage = useCallback(() => setDrawer(null), []);
  return drawer ? (
    <WorkerShader {...props} worker={drawer} onFail={drawOnPage} />
  ) : (
    <PageShader {...props} />
  );
}
