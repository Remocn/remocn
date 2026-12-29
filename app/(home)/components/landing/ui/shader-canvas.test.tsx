import { act, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Shading } from "./shader-setup";
import type { ShaderMessage } from "./shader-worker";

vi.mock("./page-shader", () => ({ default: () => "drawn by the page" }));

class FakeWorker {
  sent: ShaderMessage[] = [];
  onmessage?: (event: { data: number }) => void;
  onerror?: () => void;
  constructor() {
    worker = this;
  }
  postMessage(message: ShaderMessage) {
    this.sent.push(message);
  }
}

let worker: FakeWorker;
let resizeTo: (width: number, height: number) => void;

class FakeResizeObserver {
  constructor(report: (entries: object[]) => void) {
    resizeTo = (inlineSize, blockSize) =>
      report([
        {
          borderBoxSize: [{ inlineSize, blockSize }],
          devicePixelContentBoxSize: [
            { inlineSize: inlineSize * 2, blockSize: blockSize * 2 },
          ],
        },
      ]);
  }
  observe() {}
  disconnect() {}
}

const offscreen = { offscreen: true };
const shading: Shading = {
  shader: "mesh-gradient",
  props: { colors: ["#000", "#fff"] },
  speed: 0,
  frame: 500,
};

beforeEach(() => {
  // The worker is the module's, one for the whole page.
  vi.resetModules();
  vi.stubGlobal("devicePixelRatio", 2);
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.stubGlobal("ResizeObserverEntry", class {});
  Object.assign(HTMLCanvasElement.prototype, {
    transferControlToOffscreen: () => offscreen,
  });
});

async function renderShader() {
  const { ShaderCanvas } = await import("./shader-canvas");
  const { container, rerender, unmount } = render(
    <ShaderCanvas {...shading} style={{}} />,
  );
  return {
    canvas: () => container.querySelector("canvas"),
    setSpeed: (speed: number) =>
      rerender(<ShaderCanvas {...shading} speed={speed} style={{}} />),
    unmount,
  };
}

test("the worker draws, and hears about every change", async () => {
  const { canvas, setSpeed, unmount } = await renderShader();
  expect(canvas()).not.toBeNull();
  // Nothing to draw before its size is known.
  expect(worker.sent).toEqual([]);

  resizeTo(300, 200);
  setSpeed(1);
  resizeTo(400, 200);
  unmount();

  const size = (inlineSize: number, blockSize: number) => ({
    box: { inlineSize, blockSize },
    deviceBox: { inlineSize: inlineSize * 2, blockSize: blockSize * 2 },
    pixelRatio: 2,
  });
  const id = 1;
  expect(worker.sent).toEqual([
    { id, type: "start", canvas: offscreen, shading, size: size(300, 200) },
    { id, type: "change", shading: { ...shading, speed: 1 } },
    { id, type: "resize", size: size(400, 200) },
    { id, type: "stop" },
  ]);
});

test.each([
  ["the worker has no WebGL", () => worker.onmessage?.({ data: 1 })],
  ["the worker didn't load", () => worker.onerror?.()],
])("the page draws when %s", async (_, fail) => {
  const { canvas } = await renderShader();
  resizeTo(300, 200);
  act(fail);
  expect(canvas()).toBeNull();
  await screen.findByText("drawn by the page");
});

test("the page draws when a canvas can't be handed over", async () => {
  Reflect.deleteProperty(
    HTMLCanvasElement.prototype,
    "transferControlToOffscreen",
  );
  const { canvas } = await renderShader();
  expect(canvas()).toBeNull();
  await screen.findByText("drawn by the page");
});
