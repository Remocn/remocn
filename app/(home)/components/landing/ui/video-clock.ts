import type { Film } from "./clip-video";

const LEEWAY_MS = 24;

/**
 * Loops an animation on a film's clock. It runs off the main thread, and steps
 * back in time with the film whenever the two drift apart.
 *
 * @param phase How far into the animation the start of the film falls, in ms.
 */
export function animateWithVideo(
  film: Film,
  element: Element,
  keyframes: Keyframe[],
  { duration, phase = 0 }: { duration: number; phase?: number },
) {
  const animation = element.animate(keyframes, {
    duration,
    iterations: Number.POSITIVE_INFINITY,
  });

  const follow = () => {
    const at = (film.currentTime * 1000 + phase) % duration;
    const drift = Math.abs((Number(animation.currentTime) % duration) - at);
    if (Math.min(drift, duration - drift) > LEEWAY_MS) {
      animation.currentTime = at;
    }
  };
  const hold = () => {
    animation.pause();
    follow();
  };
  const run = () => {
    if (film.paused) return hold();
    follow();
    animation.play();
  };
  const listeners = {
    playing: run,
    seeked: run,
    timeupdate: follow,
    // A loop starts over with a seek, and the last frame stays up meanwhile.
    seeking: hold,
    waiting: hold,
    pause: hold,
  };
  for (const [type, listener] of Object.entries(listeners)) {
    film.addEventListener(type, listener);
  }
  hold();
  return () => {
    for (const [type, listener] of Object.entries(listeners)) {
      film.removeEventListener(type, listener);
    }
    animation.cancel();
  };
}
