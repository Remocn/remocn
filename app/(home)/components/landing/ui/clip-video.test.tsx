import { fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { VideoClip } from "../baked/resolve";
import { ClipVideo } from "./clip-video";
import type { FilmOrder, FilmReport } from "./film-worker";

const clip: VideoClip = {
  kind: "video",
  id: "demo",
  ratio: 1,
  still: 3,
  files: [
    { width: 100, height: 100, av1: "/demo.av1.mp4", h264: "/demo.h264.mp4" },
  ],
};

/** An observer that sees its element straight away. */
class Seen {
  constructor(private report: (entries: object[]) => void) {}
  observe() {
    this.report([{ isIntersecting: true }]);
  }
  disconnect() {}
}

const play = vi.spyOn(HTMLMediaElement.prototype, "play");
vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
let reduced = false;

beforeEach(() => {
  Reflect.deleteProperty(
    HTMLCanvasElement.prototype,
    "transferControlToOffscreen",
  );
  reduced = false;
  play.mockReset().mockResolvedValue();
  vi.stubGlobal("IntersectionObserver", Seen);
  vi.stubGlobal("ResizeObserver", Seen);
  vi.stubGlobal("matchMedia", () => ({
    matches: reduced,
    addEventListener() {},
    removeEventListener() {},
  }));
});

function renderClip() {
  const onFail = vi.fn();
  const { container } = render(<ClipVideo clip={clip} onFail={onFail} />);
  const video = container.querySelector("video") as HTMLVideoElement;
  const [av1, h264] = container.querySelectorAll("source");
  return { onFail, video, av1, h264 };
}

test("gives up on a clip once neither of its files plays", () => {
  const { onFail, av1, h264 } = renderClip();
  fireEvent.error(av1);
  expect(onFail).not.toHaveBeenCalled();
  fireEvent.error(h264);
  expect(onFail).toHaveBeenCalledOnce();
});

test("gives up on a clip that breaks halfway", () => {
  const { onFail, video } = renderClip();
  fireEvent.error(video);
  expect(onFail).toHaveBeenCalledOnce();
});

class FakeWorker {
  sent: FilmOrder[] = [];
  onmessage?: (event: { data: FilmReport }) => void;
  constructor() {
    worker = this;
  }
  postMessage(order: FilmOrder) {
    this.sent.push(order);
  }
  sentTo(film: number) {
    return this.sent.filter(({ id }) => id === film).map(({ type }) => type);
  }
}

let worker: FakeWorker;
const offscreen = {};
const refusal = () => new DOMException("", "NotAllowedError");

function letWorkerDraw() {
  vi.stubGlobal("Worker", FakeWorker);
  Object.assign(HTMLCanvasElement.prototype, {
    transferControlToOffscreen: () => offscreen,
  });
}

/** With modules of its own: that a browser refuses is told to all the clips. */
async function openPage() {
  vi.resetModules();
  const { ClipVideo } = await import("./clip-video");
  const onFail = vi.fn();
  return {
    onFail,
    /** A clip whose turn it is, or one that waits for it. */
    add: (active: boolean) =>
      render(<ClipVideo clip={clip} active={active} onFail={onFail} />),
  };
}

test("a worker draws the clips when the browser refuses to play them", async () => {
  letWorkerDraw();
  play.mockRejectedValue(refusal());
  const { add, onFail } = await openPage();
  const { unmount } = add(true);
  add(false);

  await waitFor(() => {
    expect(worker.sentTo(1)).toEqual(["open", "play"]);
    expect(worker.sentTo(2)).toEqual(["open"]);
  });
  const src = `${location.origin}/demo.h264.mp4`;
  expect(worker.sent[0]).toMatchObject({ canvas: offscreen, src });
  expect(document.querySelectorAll("canvas")).toHaveLength(2);
  expect(document.querySelector("video")).toBeNull();

  worker.onmessage?.({ data: { id: 2, type: "failed" } });
  expect(onFail).toHaveBeenCalledOnce();
  unmount();
  expect(worker.sentTo(1)).toEqual(["open", "play", "close"]);
});

test("a video that plays goes on when the browser refuses the next", async () => {
  letWorkerDraw();
  const { add, onFail } = await openPage();
  const playing = add(true).container.querySelector("video");
  Object.defineProperty(playing, "paused", { value: false });
  const waiting = add(false).container;
  // It agrees when it is asked, and refuses when it comes to it.
  play.mockResolvedValueOnce().mockRejectedValue(refusal());
  const due = add(true).container;

  await waitFor(() => {
    expect(waiting.querySelector("canvas")).not.toBeNull();
    expect(due.querySelector("canvas")).not.toBeNull();
  });
  expect(playing?.isConnected).toBe(true);
  expect(onFail).not.toHaveBeenCalled();
});

test("gives up when the browser neither plays it nor lets a worker draw it", async () => {
  play.mockRejectedValue(refusal());
  const { add, onFail } = await openPage();
  add(true);
  await waitFor(() => expect(onFail).toHaveBeenCalledOnce());
});

test("carries on when a pause cuts the start short", async () => {
  play.mockRejectedValue(new DOMException("", "AbortError"));
  const { onFail } = renderClip();
  await expect(play.mock.results[0].value).rejects.toThrow();
  expect(onFail).not.toHaveBeenCalled();
});

test("rests on its still under reduced motion, though Safari drops a seek", () => {
  reduced = true;
  const { video } = renderClip();
  let now = 0;
  const seek = vi.fn<(to: number) => void>().mockImplementationOnce(() => {});
  seek.mockImplementation((to) => {
    now = to;
  });
  Object.defineProperties(video, {
    readyState: { value: 4 },
    currentTime: { get: () => now, set: seek },
  });
  fireEvent.loadedMetadata(video);
  expect(video.currentTime).toBe(0);
  fireEvent.seeked(video);
  expect(video.currentTime).toBe(3);
  fireEvent.seeked(video);
  expect(seek).toHaveBeenCalledTimes(2);
  expect(play).not.toHaveBeenCalled();
});
