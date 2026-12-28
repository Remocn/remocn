import { type Beats, filmPlayer } from "./film-player";
import { readFilm } from "./film-reader";

// Plays the page's films on its canvases, for a browser that won't play a video
// by itself. Safari is one while it is in Low Power Mode.

export type FilmOrder = { id: number } & (
  | {
      type: "open";
      canvas: OffscreenCanvas;
      /** The whole address: this worker may have none to complete it with. */
      src: string;
      beats?: Beats;
    }
  | { type: "play" | "pause" | "close" }
  | { type: "seek"; to: number }
);

export type FilmReport = { id: number } & (
  | {
      type: "playing";
      /** Seconds into the film, laps included. */
      time: number;
      /** When it was there, by the clock on the wall. */
      at: number;
    }
  | { type: "failed" }
);

type Player = ReturnType<typeof filmPlayer>;

const players = new Map<number, Promise<Player | null>>();

async function open({
  id,
  canvas,
  src,
  beats,
}: Extract<FilmOrder, { type: "open" }>) {
  const tell = (report: FilmReport) => postMessage(report);
  const onFail = () => tell({ id, type: "failed" });
  try {
    const response = await fetch(src);
    const file = await response.arrayBuffer();
    return filmPlayer(canvas, file, readFilm(file), {
      beats,
      onPlaying: (time) => tell({ id, type: "playing", time, at: Date.now() }),
      onFail,
    });
  } catch {
    onFail();
    return null;
  }
}

addEventListener("message", async ({ data }: MessageEvent<FilmOrder>) => {
  if (data.type === "open") {
    players.set(data.id, open(data));
    return;
  }
  const player = await players.get(data.id);
  if (data.type === "close") players.delete(data.id);
  if (data.type === "seek") player?.seek(data.to);
  else player?.[data.type]();
});
