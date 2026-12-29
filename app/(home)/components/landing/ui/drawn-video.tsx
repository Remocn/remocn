"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { canvasWorker } from "./canvas-worker";
import type { Beats } from "./film-player";
import type { FilmOrder, FilmReport } from "./film-worker";

/** What the worker draws is on the screen about this much later. */
const LAG_MS = 40;

/** One worker draws all of the page's films. Null when it can't. */
let worker: Worker | null | undefined;
let lastId = 0;
const films = new Map<number, DrawnFilm>();

function filmWorker() {
  if (worker !== undefined) return worker;
  worker = canvasWorker(
    () =>
      new Worker(new URL("./film-worker.ts", import.meta.url), {
        type: "module",
      }),
  );
  if (!worker) return worker;
  worker.onmessage = ({ data }: MessageEvent<FilmReport>) =>
    films.get(data.id)?.hear(data);
  worker.onerror = () => {
    worker = null;
    for (const film of [...films.values()]) film.onFail();
  };
  return worker;
}

/** To the page a film in the worker is what a <video> would be. */
export class DrawnFilm extends EventTarget {
  readonly canvas = document.createElement("canvas");
  readonly readyState = HTMLMediaElement.HAVE_ENOUGH_DATA;
  paused = true;
  private readonly id = ++lastId;
  private time = 0;
  /** When it was at `time`. Unset while it stands. */
  private since: number | undefined;

  constructor(
    private readonly worker: Worker,
    src: string,
    beats: Beats | undefined,
    readonly onFail: () => void,
  ) {
    super();
    films.set(this.id, this);
    const canvas = this.canvas.transferControlToOffscreen();
    this.order(
      {
        id: this.id,
        type: "open",
        canvas,
        src: new URL(src, location.href).href,
        beats,
      },
      [canvas],
    );
  }

  private order(order: FilmOrder, transfer: Transferable[] = []) {
    this.worker.postMessage(order, transfer);
  }

  hear(report: FilmReport) {
    if (report.type === "failed") return this.onFail();
    if (this.paused) return;
    this.time = report.time;
    this.since = report.at + LAG_MS;
    this.dispatchEvent(new Event("playing"));
  }

  /** Seconds. Unlike a <video>'s, it counts on when the film starts over. */
  get currentTime() {
    if (this.since === undefined) return this.time;
    return this.time + Math.max(Date.now() - this.since, 0) / 1000;
  }

  set currentTime(to: number) {
    if (to === this.currentTime) return;
    this.time = to;
    this.since = undefined;
    this.order({ id: this.id, type: "seek", to });
    this.dispatchEvent(new Event("seeked"));
  }

  async play() {
    if (!this.paused) return;
    this.paused = false;
    this.order({ id: this.id, type: "play" });
  }

  pause() {
    if (this.paused) return;
    this.time = this.currentTime;
    this.since = undefined;
    this.paused = true;
    this.order({ id: this.id, type: "pause" });
    this.dispatchEvent(new Event("pause"));
  }

  close() {
    films.delete(this.id);
    this.order({ id: this.id, type: "close" });
    this.canvas.remove();
  }
}

/**
 * Stands in for a <video> where the browser won't play one: the same file,
 * decoded in a worker and drawn on a canvas (./film-player.ts).
 */
export default function DrawnVideo({
  src,
  beats,
  className,
  style,
  onFilm,
  onFail,
}: {
  /** An H.264 file of `bun run landing:clips`. */
  src: string;
  /** Has it fade out at the end of each. */
  beats?: Beats;
  className: string;
  style: CSSProperties;
  onFilm: (film: DrawnFilm | null) => void;
  onFail: () => void;
}) {
  const hostRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const worker = filmWorker();
    if (!worker) return onFail();
    const film = new DrawnFilm(worker, src, beats, onFail);
    film.canvas.className = "block size-full";
    host.append(film.canvas);
    onFilm(film);
    return () => {
      onFilm(null);
      film.close();
    };
  }, [src, beats, onFilm, onFail]);

  return <span ref={hostRef} className={className} style={style} />;
}
