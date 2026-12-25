import type { VideoClip } from "../baked/resolve";
import { animateWithVideo } from "./video-clock";

type Beats = NonNullable<VideoClip["beats"]>;

const FRAME = 1 / 60;

/**
 * Opacity over a remix: `levels` during each beat, and a fade over its last
 * moments. The cut is hidden for a frame before and two after it, because the
 * browser may show the video's frame a little early or late.
 */
function fades({ lengths, fade }: Beats, levels: number[], total: number) {
  const keyframes: Keyframe[] = [];
  let start = 0;
  lengths.forEach((length, i) => {
    const end = start + length;
    const steps = [
      [start, 0],
      [start + 2 * FRAME, 0],
      [start + 2 * FRAME, 1],
      [end - fade, 1],
      [end - FRAME, FRAME / fade],
      [end - FRAME, 0],
      [end, 0],
    ];
    for (const [time, opacity] of steps) {
      keyframes.push({
        opacity: opacity * levels[i],
        offset: Math.min(time / total, 1),
      });
    }
    start = end;
  });
  return keyframes;
}

/** Fades a remix out at the end of each beat, together with its grain. */
export function playBeats(
  video: HTMLVideoElement,
  grain: Element | null,
  beats: Beats,
) {
  const total = beats.lengths.reduce((sum, length) => sum + length, 0);
  const play = (element: Element, levels: number[]) =>
    animateWithVideo(video, element, fades(beats, levels, total), {
      duration: total * 1000,
    });
  const stops = [
    play(
      video,
      beats.lengths.map(() => 1),
    ),
    grain && play(grain, beats.grain),
  ];
  return () => {
    for (const stop of stops) stop?.();
  };
}
