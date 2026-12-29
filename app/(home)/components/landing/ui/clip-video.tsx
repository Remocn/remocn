"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";
import type { ClipFile, VideoClip } from "../baked/resolve";
import { playBeats } from "./clip-beats";
import { ClipGrain } from "./clip-grain";
import type { DrawnFilm } from "./drawn-video";
import { useNear, useOnScreen } from "./use-near";

const DrawnVideo = dynamic(
  // A chunk that fails to load leaves the clip's background, not a crash.
  () => import("./drawn-video").catch(() => ({ default: () => null })),
  { ssr: false },
);

/** A clip on its way: in a <video>, or drawn where the browser refuses one. */
export type Film = HTMLVideoElement | DrawnFilm;

/**
 * Set once the browser has refused to play a video by itself. Safari does in
 * Low Power Mode, except for the five seconds after a touch.
 */
let refused = false;
const watchers = new Set<() => void>();

function refuse() {
  refused = true;
  for (const watcher of watchers) watcher();
}

/** Asks with an empty video, so that no file sets off for nothing. */
function askToPlay() {
  if (refused) return;
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.play().catch(({ name }: Error) => {
    if (name === "NotAllowedError") refuse();
  });
  video.pause();
}

/**
 * The narrowest file that covers the box and has a pixel for each of the
 * screen's, or the widest there is.
 */
function pickFile(
  { files, ratio }: VideoClip,
  box: HTMLElement,
  detail: number,
) {
  const width = Math.max(box.offsetWidth, box.offsetHeight * ratio);
  const covering = files.filter(
    (file) => (width * file.height) / file.width >= box.offsetHeight - 1,
  );
  const pixels = width * window.devicePixelRatio * detail - 1;
  return (
    covering.find((file) => file.width >= pixels) ??
    covering.at(-1) ??
    files[files.length - 1]
  );
}

/**
 * A filmed clip, cropped to fill its box like the live composition it was
 * filmed from. Nothing loads until the box comes near the viewport.
 */
export function ClipVideo({
  clip,
  active = true,
  detail = 1,
  attach,
  onFail,
}: {
  clip: VideoClip;
  /** False keeps it loaded and paused on its first frame, ahead of its turn. */
  active?: boolean;
  /** File pixels per screen pixel; more than one when the page tilts it. */
  detail?: number;
  /** Ties something else to the film's clock; returns its cleanup. */
  attach?: (film: Film) => (() => void) | undefined;
  /** The browser can't play it in any way. */
  onFail: () => void;
}) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const grainRef = useRef<SVGSVGElement>(null);
  const [film, setFilm] = useState<Film | null>(null);
  const [drawn, setDrawn] = useState(false);
  const near = useNear(boxRef);
  const onScreen = useOnScreen(boxRef);
  const reduced = usePrefersReducedMotion();
  const [file, setFile] = useState<ClipFile | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!near || !box) return;
    if (!reduced) askToPlay();
    // Follows the box when it grows, and keeps the larger file when it shrinks.
    const resize = new ResizeObserver(() => {
      const best = pickFile(clip, box, detail);
      setFile((current) =>
        current && current.width >= best.width ? current : best,
      );
    });
    resize.observe(box);
    return () => resize.disconnect();
  }, [near, clip, detail, reduced]);

  useEffect(() => {
    // A video that got to play goes on.
    const draw = () => {
      if (!film || film.paused) setDrawn(true);
    };
    if (refused) draw();
    watchers.add(draw);
    return () => {
      watchers.delete(draw);
    };
  }, [film]);

  useEffect(() => {
    if (!film) return;
    const stops = [
      attach?.(film),
      clip.beats && playBeats(film, grainRef.current, clip.beats),
    ];
    return () => {
      for (const stop of stops) stop?.();
    };
  }, [film, clip, attach]);

  useEffect(() => {
    if (!film) return;
    if (reduced) {
      // iOS paints nothing until the first seek, and a seek to 0 isn't one.
      const still = clip.still || 0.001;
      let tries = 5;
      const rest = () => {
        const away = Math.abs(film.currentTime - still) > 0.0005;
        if (away && film.readyState && tries-- > 0) film.currentTime = still;
      };
      film.pause();
      rest();
      // Safari may drop a seek made before it has the first frame and stay at
      // the start, so where it ended up is looked at again.
      const moments = ["loadedmetadata", "loadeddata", "seeked"];
      for (const moment of moments) film.addEventListener(moment, rest);
      return () => {
        for (const moment of moments) film.removeEventListener(moment, rest);
      };
    }
    if (!active || !onScreen) {
      film.pause();
      // Rewound now, so that its first frame is there when its turn comes.
      if (!active) film.currentTime = 0;
      return;
    }
    const play = () => {
      // Safari pauses the videos of a hidden tab itself, and doesn't resume
      // them; the drawn ones it leaves alone.
      if (document.hidden) return film.pause();
      film.play().catch(({ name }: Error) => {
        if (name === "NotAllowedError") refuse();
        // An AbortError only means it was paused or removed meanwhile.
        else if (name !== "AbortError") onFail();
      });
    };
    play();
    document.addEventListener("visibilitychange", play);
    return () => document.removeEventListener("visibilitychange", play);
  }, [film, reduced, onScreen, active, clip, onFail]);

  const className = "absolute top-1/2 left-1/2 max-w-none -translate-1/2";
  const style = file && {
    width: `max(100cqw, 100cqh * ${clip.ratio})`,
    aspectRatio: `${file.width} / ${file.height}`,
  };

  return (
    <span
      ref={boxRef}
      className="absolute inset-0 block overflow-clip [container-type:size]"
      style={{ background: clip.background }}
    >
      {file && style && drawn && (
        <DrawnVideo
          src={file.h264}
          beats={clip.beats}
          className={className}
          style={style}
          onFilm={setFilm}
          onFail={onFail}
        />
      )}
      {file && style && !drawn && (
        <video
          key={file.av1}
          ref={setFilm}
          muted
          loop
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload="auto"
          tabIndex={-1}
          className={cn(
            className,
            "[&::-webkit-media-controls-start-playback-button]:hidden",
          )}
          style={style}
          onError={(event) => {
            // React bubbles a source's error up to here, and the first one
            // failing only makes it the second one's turn.
            if (event.target === event.currentTarget) onFail();
          }}
        >
          <source
            src={file.av1}
            type={`video/mp4; codecs="av01.0.09M.${clip.deep ? 10 : "08"}"`}
          />
          {/* The last source reports it when none of them would load. */}
          <source src={file.h264} type="video/mp4" onError={onFail} />
        </video>
      )}
      {file && clip.grain && (
        <ClipGrain
          ref={grainRef}
          grain={clip.grain}
          playing={active && onScreen}
        />
      )}
    </span>
  );
}
