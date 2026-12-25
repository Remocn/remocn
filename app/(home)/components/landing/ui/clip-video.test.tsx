import { fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { VideoClip } from "../baked/resolve";
import { ClipVideo } from "./clip-video";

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

test("gives up when the browser won't play without a tap", async () => {
  play.mockRejectedValue(new DOMException("", "NotAllowedError"));
  const { onFail } = renderClip();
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
