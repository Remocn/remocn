import type { Film } from "./clip-video";
import type { Beats } from "./film-player";
import { animateWithVideo } from "./video-clock";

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

/**
 * Fades a remix out at the end of each beat, together with its grain. One drawn
 * by the worker comes faded.
 */
export function playBeats(film: Film, grain: Element | null, beats: Beats) {
  const total = beats.lengths.reduce((sum, length) => sum + length, 0);
  const play = (element: Element, levels: number[]) =>
    animateWithVideo(film, element, fades(beats, levels, total), {
      duration: total * 1000,
    });
  const stops = [
    film instanceof Element &&
      play(
        film,
        beats.lengths.map(() => 1),
      ),
    grain && play(grain, beats.grain),
  ];
  return () => {
    for (const stop of stops) if (stop) stop();
  };
}
