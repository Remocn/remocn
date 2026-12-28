"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import type { ClipFile, VideoClip } from "../baked/resolve";
import { playBeats } from "./clip-beats";
import { ClipGrain } from "./clip-grain";
import { useNear, useOnScreen } from "./use-near";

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
  /** Ties something else to the video's clock; returns its cleanup. */
  attach?: (video: HTMLVideoElement) => () => void;
  /** The browser can't play it, or won't without a tap. */
  onFail: () => void;
}) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const grainRef = useRef<SVGSVGElement>(null);
  const near = useNear(boxRef);
  const onScreen = useOnScreen(boxRef);
  const reduced = usePrefersReducedMotion();
  const [file, setFile] = useState<ClipFile | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!near || !box) return;
    // Follows the box when it grows, and keeps the larger file when it shrinks.
    const resize = new ResizeObserver(() => {
      const best = pickFile(clip, box, detail);
      setFile((current) =>
        current && current.width >= best.width ? current : best,
      );
    });
    resize.observe(box);
    return () => resize.disconnect();
  }, [near, clip, detail]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new file is a new <video>
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const stops = [
      attach?.(video),
      clip.beats && playBeats(video, grainRef.current, clip.beats),
    ];
    return () => {
      for (const stop of stops) stop?.();
    };
  }, [file, clip, attach]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new file is a new <video>
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (reduced) {
      // iOS paints nothing until the first seek, and a seek to 0 isn't one.
      const still = clip.still || 0.001;
      let tries = 5;
      const rest = () => {
        const away = Math.abs(video.currentTime - still) > 0.0005;
        if (away && video.readyState && tries-- > 0) video.currentTime = still;
      };
      video.pause();
      rest();
      // Safari may drop a seek made before it has the first frame and stay at
      // the start, so where it ended up is looked at again.
      const moments = ["loadedmetadata", "loadeddata", "seeked"];
      for (const moment of moments) video.addEventListener(moment, rest);
      return () => {
        for (const moment of moments) video.removeEventListener(moment, rest);
      };
    }
    if (!active || !onScreen) {
      video.pause();
      // Rewound now, so that its first frame is there when its turn comes.
      if (!active) video.currentTime = 0;
      return;
    }
    const play = () => {
      if (document.hidden) return;
      video.play().catch((error: Error) => {
        // An AbortError only means it was paused or removed meanwhile. iOS
        // answers NotAllowedError in Low Power Mode.
        if (error.name !== "AbortError") onFail();
      });
    };
    play();
    // Safari pauses the videos of a hidden tab and doesn't resume them.
    document.addEventListener("visibilitychange", play);
    return () => document.removeEventListener("visibilitychange", play);
  }, [file, reduced, onScreen, active, clip, onFail]);

  return (
    <span
      ref={boxRef}
      className="absolute inset-0 block overflow-clip [container-type:size]"
      style={{ background: clip.background }}
    >
      {file && (
        <video
          key={file.av1}
          ref={videoRef}
          muted
          loop
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload="auto"
          tabIndex={-1}
          className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 [&::-webkit-media-controls-start-playback-button]:hidden"
          style={{
            width: `max(100cqw, 100cqh * ${clip.ratio})`,
            aspectRatio: `${file.width} / ${file.height}`,
          }}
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
