import type { VideoClip } from "../baked/resolve";
import type { FilmFile } from "./film-reader";

export type Beats = NonNullable<VideoClip["beats"]>;

/** How many frames are decoded ahead of their time. */
const AHEAD = 4;

/**
 * Makes thirty pictures a second of sixty. Putting one up costs several times
 * what decoding it does, and in Low Power Mode Safari draws the page itself no
 * more often.
 */
const REST_MS = 30;

/** Frames are shown for the refresh they are nearest to. */
const HALF_FRAME_MS = 1000 / 120;

/** A film this far behind goes on from where it is: the computer was asleep. */
const LATE_MS = 500;

/** Each beat of a remix fades out over its last moments. */
function opacityAt({ lengths, fade }: Beats, time: number) {
  let left = -time;
  for (const length of lengths) {
    left += length;
    if (left > 0.001) return Math.min(left / fade, 1);
  }
  return 1;
}

/** Puts a film on a canvas, where it stands on its first frame until played. */
export function filmPlayer(
  canvas: OffscreenCanvas,
  file: ArrayBuffer,
  { frames, length, config }: FilmFile,
  {
    beats,
    onPlaying,
    onFail,
  }: {
    beats?: Beats;
    /** It is `time` seconds into the film right now, laps included. */
    onPlaying: (time: number) => void;
    onFail: () => void;
  },
) {
  let pen: OffscreenCanvasRenderingContext2D | null = null;
  let decoder: VideoDecoder | undefined;
  let ready: VideoFrame[] = [];
  /** Given to the decoder and not back yet. */
  let decoding = 0;
  /** The frame it gets next, counted on from lap to lap. */
  let next = 0;
  /** Microseconds. What comes before is only decoded on the way there. */
  let from = 0;
  /** Seconds into the film of the frame that is up. */
  let time = 0;
  let shown = false;
  /** When it would have been at the start of the film; unset while it stands. */
  let start: number | undefined;
  let drawnAt = 0;
  /** The next refresh it waits for. None while it stands. */
  let turn = 0;
  let retries = 0;

  /** In microseconds, and never before a lap or a beat that it opens. */
  const due = (i: number) => {
    const lap = Math.floor(i / frames.length);
    return Math.ceil((lap * length + frames[i % frames.length].time) * 1e6);
  };

  const feed = () => {
    while (decoder?.state === "configured" && ready.length + decoding < AHEAD) {
      const { offset, size, key } = frames[next % frames.length];
      decoder.decode(
        new EncodedVideoChunk({
          type: key ? "key" : "delta",
          timestamp: due(next),
          data: new Uint8Array(file, offset, size),
        }),
      );
      next += 1;
      decoding += 1;
    }
  };

  const draw = (frame: VideoFrame) => {
    if (!pen) {
      canvas.width = frame.displayWidth;
      canvas.height = frame.displayHeight;
      // Not any sooner: it may be black before something is drawn.
      pen = canvas.getContext("2d", { alpha: beats !== undefined });
    }
    time = (frame.timestamp / 1e6) % length;
    if (beats && pen) {
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.globalAlpha = opacityAt(beats, time);
    }
    pen?.drawImage(frame, 0, 0);
    shown = true;
  };

  const drop = () => {
    if (decoder && decoder.state !== "closed") decoder.close();
    for (const frame of ready) frame.close();
    ready = [];
    decoding = 0;
  };

  /** Goes to the frame that is up at `to` seconds. */
  const seek = (to: number) => {
    drop();
    const at = frames.findLastIndex((frame) => frame.time <= to + 0.001);
    from = due(at);
    next = frames.findLastIndex(({ key }, i) => key && i <= at);
    shown = false;
    start = undefined;
    decoder = new VideoDecoder({
      output(frame) {
        decoding -= 1;
        if (frame.timestamp < from) {
          frame.close();
        } else {
          ready.push(frame);
          if (!shown) draw(frame);
        }
        feed();
      },
      error() {
        // Nobody misses it before it is played.
        if (!turn) return;
        if (retries-- > 0) seek(time);
        else onFail();
      },
    });
    decoder.configure(config);
    feed();
  };

  const tick = (now: number) => {
    turn = requestAnimationFrame(tick);
    if (ready.length === 0 || now - drawnAt < REST_MS) return;
    const first = ready[0].timestamp / 1000;
    if (start === undefined || now - start - first > LATE_MS) {
      start = now - first;
      onPlaying(first / 1000);
    }
    const passed = now - start + HALF_FRAME_MS;
    let frame: VideoFrame | undefined;
    while (ready.length > 0 && ready[0].timestamp / 1000 <= passed) {
      frame?.close();
      frame = ready.shift();
    }
    if (!frame) return;
    draw(frame);
    frame.close();
    drawnAt = now;
    feed();
  };

  const pause = () => {
    cancelAnimationFrame(turn);
    turn = 0;
    start = undefined;
  };

  seek(0);
  return {
    play() {
      pause();
      retries = 1;
      turn = requestAnimationFrame(tick);
      // A phone takes the decoders away from a tab in the background.
      if (decoder?.state === "closed") seek(time);
    },
    pause,
    seek,
    close() {
      pause();
      drop();
    },
  };
}
