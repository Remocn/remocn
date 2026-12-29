import { beforeEach, expect, mock, test } from "bun:test";
import { filmPlayer } from "./film-player";

const REFRESH_MS = 1000 / 60;

/** Decodes a chunk a moment after it is given one, like the real one. */
class FakeDecoder {
  state = "unconfigured";
  constructor(private readonly on: VideoDecoderInit) {
    decoders.push(this);
  }
  configure() {
    this.state = "configured";
  }
  decode({ timestamp }: { timestamp: number }) {
    decoded.push(timestamp);
    queueMicrotask(() => {
      if (this.state !== "configured") return;
      const frame = {
        timestamp,
        displayWidth: 4,
        displayHeight: 2,
        close() {},
      };
      this.on.output(frame as VideoFrame);
    });
  }
  close() {
    this.state = "closed";
  }
  fail() {
    this.close();
    this.on.error(new DOMException());
  }
}

let decoders: FakeDecoder[];
let decoded: number[];
let now: number;
let turn: FrameRequestCallback | undefined;

Object.assign(globalThis, {
  VideoDecoder: FakeDecoder,
  EncodedVideoChunk: class {
    constructor(chunk: object) {
      Object.assign(this, chunk);
    }
  },
  requestAnimationFrame(callback: FrameRequestCallback) {
    turn = callback;
    return 1;
  },
  cancelAnimationFrame() {
    turn = undefined;
  },
});

beforeEach(() => {
  decoders = [];
  decoded = [];
  now = 1000;
  turn = undefined;
});

/** A second of film, whose only key frame is the first. */
const film = {
  config: { codec: "avc1.640028" },
  length: 1,
  frames: Array.from({ length: 60 }, (_, i) => ({
    offset: i,
    size: 1,
    time: i / 60,
    key: i === 0,
  })),
};

/** Drawn are the film's frames by number, each with its opacity. */
async function put(beats?: {
  lengths: number[];
  fade: number;
  grain: number[];
}) {
  const drawn: number[] = [];
  const opacities: number[] = [];
  const pen = {
    globalAlpha: 1,
    clearRect() {},
    drawImage({ timestamp }: VideoFrame) {
      drawn.push(Math.round((timestamp / 1e6) * 60) % 60);
      opacities.push(Math.round(pen.globalAlpha * 100) / 100);
    },
  };
  const canvas = { getContext: () => pen } as unknown as OffscreenCanvas;
  const onPlaying = mock();
  const onFail = mock();
  const player = filmPlayer(canvas, new ArrayBuffer(60), film, {
    beats,
    onPlaying,
    onFail,
  });
  const settle = () => new Promise((resolve) => setTimeout(resolve));
  await settle();
  return {
    player,
    drawn,
    opacities,
    onPlaying,
    onFail,
    settle,
    async watch(refreshes: number) {
      for (let i = 0; i < refreshes; i++) {
        now += REFRESH_MS;
        const callback = turn;
        turn = undefined;
        callback?.(now);
        await settle();
      }
    },
  };
}

test("stands on its first frame until it is played", async () => {
  const { drawn, watch } = await put();
  await watch(10);
  expect(drawn).toEqual([0]);
});

test("draws every other frame on time, and starts over at the end", async () => {
  const { player, drawn, onPlaying, watch } = await put();
  player.play();
  await watch(121);
  const everyOther = Array.from({ length: 61 }, (_, i) => (i * 2) % 60);
  expect(drawn).toEqual([0, ...everyOther]);
  // Its clock never had to be set again.
  expect(onPlaying.mock.calls).toEqual([[0]]);
});

test("goes on from where it was paused", async () => {
  const { player, drawn, onPlaying, watch } = await put();
  player.play();
  await watch(21);
  player.pause();
  await watch(600);
  expect(drawn.at(-1)).toBe(20);
  player.play();
  await watch(1);
  expect(drawn.at(-1)).toBe(21);
  expect(onPlaying.mock.lastCall?.[0]).toBeCloseTo(21 / 60, 3);
});

test("winds to a still without showing what comes before it", async () => {
  const { player, drawn, settle } = await put();
  player.seek(0.5);
  await settle();
  expect(drawn).toEqual([0, 30]);
  expect(decoders.map(({ state }) => state)).toEqual(["closed", "configured"]);
});

test("a beat fades out, and the next one is there at once", async () => {
  const beats = { lengths: [0.5, 0.5], fade: 0.1, grain: [0, 0] };
  const { player, drawn, opacities, watch } = await put(beats);
  player.play();
  await watch(61);
  const at = (frame: number) => opacities[drawn.lastIndexOf(frame)];
  expect([22, 24, 26, 28, 30].map(at)).toEqual([1, 1, 0.67, 0.33, 1]);
  expect(opacities.at(-1)).toBe(1);
  expect(drawn.at(-1)).toBe(0);
});

test("makes a new decoder when it loses one, but not over and over", async () => {
  const { player, drawn, onFail, settle, watch } = await put();
  // Taken away in the background: missed only once it is played.
  decoders[0].fail();
  await watch(5);
  expect(decoders).toHaveLength(1);
  player.play();
  await settle();
  await watch(21);
  expect(drawn.at(-1)).toBe(20);

  decoders[1].fail();
  await watch(2);
  expect(drawn.at(-1)).toBeGreaterThanOrEqual(20);
  expect(onFail).not.toHaveBeenCalled();
  decoders[2].fail();
  expect(onFail).toHaveBeenCalledTimes(1);
});
