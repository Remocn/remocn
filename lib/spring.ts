/**
 * Springs for what follows the pointer: the header's highlights and the hero's
 * cards. Physics and units are those of `motion`, which is some eighty
 * kilobytes too many for a page that needs nothing else of it.
 */

export type Spring = { stiffness: number; damping: number; mass: number };

/** No overshoot, there in about this many seconds. */
export function directSpring(seconds: number): Spring {
  const frequency = (2 * Math.PI) / (seconds * 1.2);
  return { stiffness: frequency ** 2, damping: 2 * frequency, mass: 1 };
}

/**
 * Where a spring is `time` seconds after it stood `distance` away from its
 * target and moved at `speed`: the new distance and the new speed.
 */
export function advance(
  { stiffness, damping, mass }: Spring,
  distance: number,
  speed: number,
  time: number,
): [distance: number, speed: number] {
  const decay = damping / (2 * mass);
  const envelope = Math.exp(-decay * time);
  if (envelope < 1e-40) return [0, 0];
  const push = speed + decay * distance;
  const spread = decay ** 2 - stiffness / mass;
  const rate = Math.sqrt(Math.abs(spread));
  if (rate < 1e-3) {
    const swing = distance + push * time;
    return [envelope * swing, envelope * (push - decay * swing)];
  }
  const bends = spread < 0;
  const along = bends ? Math.cos(rate * time) : Math.cosh(rate * time);
  const across = bends ? Math.sin(rate * time) : Math.sinh(rate * time);
  const swing = distance * along + (push / rate) * across;
  const turn = push * along + (bends ? -rate : rate) * distance * across;
  return [envelope * swing, envelope * (turn - decay * swing)];
}

/**
 * A group of values that move to their targets together. A new target takes
 * over from wherever they are, at the speed they have.
 */
export function createSprings(
  start: number[],
  {
    rest,
    draw,
  }: {
    /** How close to its target a value may stop, in its own units. */
    rest: number;
    draw: (values: number[]) => void;
  },
) {
  const values = [...start];
  const speeds = start.map(() => 0);
  let targets = [...start];
  let springs: Spring[] = [];
  let frame = 0;
  let last = 0;

  const step = (now: number) => {
    // A frame's timestamp may be a little earlier than the event it answers.
    const time = Math.max(now - last, 0) / 1000;
    last = Math.max(now, last);
    let moving = false;
    for (let i = 0; i < values.length; i++) {
      const [distance, speed] = advance(
        springs[i],
        values[i] - targets[i],
        speeds[i],
        time,
      );
      const arrived = Math.abs(distance) <= rest && Math.abs(speed) <= rest * 5;
      values[i] = arrived ? targets[i] : targets[i] + distance;
      speeds[i] = arrived ? 0 : speed;
      if (!arrived) moving = true;
    }
    draw(values);
    frame = moving ? requestAnimationFrame(step) : 0;
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  return {
    values: values as readonly number[],
    stop,
    /** Puts the values in place at once. */
    jump(next: number[]) {
      stop();
      targets = [...next];
      next.forEach((value, i) => {
        values[i] = value;
        speeds[i] = 0;
      });
      draw(values);
    },
    /** Sends them there, each on its own spring or all on one. */
    to(next: number[], by: Spring | Spring[]) {
      targets = [...next];
      springs = Array.isArray(by) ? by : next.map(() => by);
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    },
  };
}
