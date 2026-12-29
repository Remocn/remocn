import { getShaderNoiseTexture, ShaderMount } from "@paper-design/shaders";
import { type Shading, setupOf } from "./shader-setup";

// Draws the page's shaders away from it. On the page each of their frames is a
// frame of the page as well: Chrome goes over its styles, layout and layers
// sixty times a second, though only a canvas has changed.

type Box = { inlineSize: number; blockSize: number };

export type CanvasSize = {
  /** In CSS pixels. */
  box: Box;
  /** In the screen's own. */
  deviceBox: Box;
  pixelRatio: number;
};

export type ShaderMessage = { id: number } & (
  | {
      type: "start";
      canvas: OffscreenCanvas;
      shading: Shading;
      size: CanvasSize;
    }
  | { type: "change"; shading: Shading }
  | { type: "resize"; size: CanvasSize }
  | { type: "stop" }
);

type Drawing = {
  mount: ShaderMount;
  shading: Shading;
  resize: (size: CanvasSize) => void;
  stop: () => void;
};

// Paper's ShaderMount expects a page around it. These are the parts of one it
// touches; the element it draws in is in `start`.
type Host = { onResize?: (entries: object[]) => void };

Object.assign(globalThis, {
  window: globalThis,
  visualViewport: undefined,
  HTMLImageElement: ImageBitmap,
  Image: class {
    src = "";
  },
  ResizeObserver: class {
    onResize: Host["onResize"];
    constructor(onResize: Host["onResize"]) {
      this.onResize = onResize;
    }
    observe(host: Host) {
      host.onResize = this.onResize;
    }
    disconnect() {}
  },
});

/** Paper's noise as an image a worker can have. */
async function noiseTexture() {
  const { src } = getShaderNoiseTexture() as HTMLImageElement;
  const file = await (await fetch(src)).blob();
  const image = await createImageBitmap(file, {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  return Object.assign(image, {
    src,
    complete: true,
    naturalWidth: image.width,
    naturalHeight: image.height,
  }) as unknown as HTMLImageElement;
}

async function start(
  canvas: OffscreenCanvas,
  shading: Shading,
  size: CanvasSize,
): Promise<Drawing> {
  const { fragmentShader, uniforms } = setupOf(shading);
  if (shading.shader === "grain-gradient") {
    uniforms.u_noiseTexture = await noiseTexture();
  }
  const ignore = () => {};
  const host: Host & Record<string, unknown> = {
    nodeType: 1,
    prepend: ignore,
    setAttribute: ignore,
    ownerDocument: {
      hidden: false,
      // Its style sheet: the page has the canvas styled already.
      querySelector: () => true,
      createElement: () => Object.assign(canvas, { remove: ignore }),
      addEventListener: ignore,
      removeEventListener: ignore,
    },
  };
  const mount = new ShaderMount(
    host as unknown as HTMLElement,
    fragmentShader,
    uniforms,
    undefined,
    shading.speed,
    shading.frame,
    shading.minPixelRatio,
  );
  const resize = ({ box, deviceBox, pixelRatio }: CanvasSize) => {
    Object.assign(globalThis, { devicePixelRatio: pixelRatio });
    host.onResize?.([
      { borderBoxSize: [box], devicePixelContentBoxSize: [deviceBox] },
    ]);
  };
  resize(size);
  return {
    mount,
    shading,
    resize,
    stop() {
      mount.dispose();
      // Chrome lets a worker hold four of these and takes the oldest away when
      // there are more. One left to the garbage collector still counts.
      const context = canvas.getContext("webgl2");
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

const drawings = new Map<number, Promise<Drawing | null>>();

addEventListener("message", async ({ data }: MessageEvent<ShaderMessage>) => {
  const { id } = data;
  if (data.type === "start") {
    const starting = start(data.canvas, data.shading, data.size).catch(() => {
      // No WebGL here: the page draws this one itself.
      postMessage(id);
      return null;
    });
    drawings.set(id, starting);
    return;
  }

  const drawing = await drawings.get(id);
  if (data.type === "stop") drawings.delete(id);
  if (!drawing) return;
  if (data.type === "stop") return drawing.stop();
  if (data.type === "resize") return drawing.resize(data.size);

  const { mount, shading } = drawing;
  const next = data.shading;
  mount.setUniforms(setupOf(next).uniforms);
  mount.setSpeed(next.speed);
  if (next.frame !== shading.frame) mount.setFrame(next.frame);
  drawing.shading = next;
});
