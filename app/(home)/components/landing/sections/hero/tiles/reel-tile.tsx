"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { ReelTileClip } from "../../../baked/resolve";
import { ClipVideo } from "../../../ui/clip-video";
import { animateWithVideo } from "../../../ui/video-clock";
import { LiveVideoTile } from "./live-tiles";

const KEYFRAMES_PER_SECOND = 60;

/** The tile after a cut: it swings and settles back to its tilt. */
function swayKeyframes(tilt: number, { amount, beat }: ReelTileClip["sway"]) {
  const count = Math.round(beat * KEYFRAMES_PER_SECOND);
  return Array.from({ length: count + 1 }, (_, i): Keyframe => {
    const t = ((i % count) / count) * beat * 30;
    const sway = amount * Math.sin((2 * Math.PI * t) / 16) * Math.exp(-t / 11);
    return { transform: `rotate(${tilt + sway}deg)`, offset: i / count };
  });
}

/**
 * The headline's video tile: the clip reel, in the shell VideoTileComposition
 * draws around it (./video-tile.tsx). `cqw` is a percent of the tile's side.
 */
export function ReelTile({
  tile: { clip, radius, tilt, sway },
  className,
}: {
  tile: ReelTileClip;
  className?: string;
}) {
  const shellRef = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  const keyframes = useMemo(() => swayKeyframes(tilt, sway), [tilt, sway]);
  const attach = useCallback(
    (video: HTMLVideoElement) =>
      animateWithVideo(video, shellRef.current ?? video, keyframes, {
        duration: sway.beat * 1000,
        phase: sway.phase * 1000,
      }),
    [keyframes, sway],
  );

  return (
    <span
      className={cn(
        "relative block shrink-0 [container-type:inline-size]",
        className,
      )}
    >
      {clip.kind === "video" && !failed ? (
        <span
          ref={shellRef}
          className="absolute inset-0 isolate block overflow-hidden shadow-[inset_0_1cqw_0_#FFFFFF59,0_1cqw_2cqw_#0E10120F,0_4.667cqw_9.333cqw_#0E101214,0_10.667cqw_21.333cqw_#0E101214]"
          style={{
            borderRadius: `${radius * 100}%`,
            transform: `rotate(${tilt}deg)`,
          }}
        >
          <ClipVideo clip={clip} detail={1.5} attach={attach} onFail={fail} />
          <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_1cqw_0_#FFFFFF59]" />
        </span>
      ) : (
        <LiveVideoTile className="size-full" />
      )}
    </span>
  );
}
