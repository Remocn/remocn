import { describe, expect, it } from "bun:test";

import { whipPanOffset } from "../index";

/** One frame width, in percent. */
const FRAME = 100;

const directions = [{ sign: -1 }, { sign: 1 }] as const;

describe("whipPanOffset", () => {
  it("keeps the two scenes joined for every direction and travel", () => {
    for (const { sign } of directions) {
      for (let i = 0; i <= 20; i++) {
        const travel = i / 20;
        const exiting = whipPanOffset(travel, false, sign);
        const entering = whipPanOffset(travel, true, sign);
        // The two scenes stay one frame-width apart, so their edges meet.
        expect(Math.abs(entering - exiting)).toBeCloseTo(FRAME);
        if (sign < 0) {
          expect(entering).toBeGreaterThanOrEqual(exiting);
        } else {
          expect(exiting).toBeGreaterThanOrEqual(entering);
        }
      }
    }
  });

  it("parks each scene on-frame at rest and fully off-frame at the far end", () => {
    for (const { sign } of directions) {
      expect(whipPanOffset(0, false, sign)).toBe(0);
      expect(whipPanOffset(1, true, sign)).toBe(0);
      expect(Math.abs(whipPanOffset(1, false, sign))).toBe(FRAME);
      expect(Math.abs(whipPanOffset(0, true, sign))).toBe(FRAME);
    }
  });
});
