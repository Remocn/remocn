import { describe, expect, test } from "bun:test";
import { spring as motionSpring } from "motion";
import { advance, directSpring, type Spring } from "./spring";

const SPRINGS: Record<string, Spring> = {
  overdamped: { stiffness: 560, damping: 44, mass: 0.6 },
  underdamped: { stiffness: 170, damping: 19, mass: 0.9 },
  critical: directSpring(0.06),
};

describe("advance", () => {
  for (const [name, spring] of Object.entries(SPRINGS)) {
    for (const velocity of [0, 900, -900]) {
      test(`${name}, starting at ${velocity} px/s, moves like motion`, () => {
        const reference = motionSpring({
          keyframes: [0, 300],
          velocity,
          ...spring,
          // Never call it finished: the last fraction of a pixel counts too.
          restDelta: 1e-9,
          restSpeed: 1e-9,
        });
        let distance = -300;
        let speed = velocity;
        for (let ms = 0; ms <= 1500; ms += 8) {
          expect(300 + distance).toBeCloseTo(reference.next(ms).value, 4);
          [distance, speed] = advance(spring, distance, speed, 0.008);
        }
      });
    }
  }

  test("one long step ends where many short ones do", () => {
    for (const spring of Object.values(SPRINGS)) {
      let state: [number, number] = [-120, 400];
      for (let i = 0; i < 30; i++) state = advance(spring, ...state, 0.01);
      const once = advance(spring, -120, 400, 0.3);
      expect(state[0]).toBeCloseTo(once[0], 6);
      expect(state[1]).toBeCloseTo(once[1], 6);
    }
  });

  test("a tab that slept for an hour finds everything in place", () => {
    for (const spring of Object.values(SPRINGS)) {
      expect(advance(spring, -300, 900, 3600)).toEqual([0, 0]);
    }
  });
});

test("directSpring is motion's visualDuration without bounce", () => {
  const reference = motionSpring({
    keyframes: [0, 200],
    visualDuration: 0.06,
    bounce: 0,
    restDelta: 1e-9,
    restSpeed: 1e-9,
  });
  for (let ms = 0; ms <= 300; ms += 4) {
    const [distance] = advance(directSpring(0.06), -200, 0, ms / 1000);
    expect(200 + distance).toBeCloseTo(reference.next(ms).value, 4);
  }
});
