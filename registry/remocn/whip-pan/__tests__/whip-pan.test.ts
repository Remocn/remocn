import { describe, expect, it } from "bun:test";

import { WHIP_PAN_TRAVEL_PERCENT, whipPanOffset } from "../index";

const directions = [{ sign: -1 }, { sign: 1 }] as const;

describe("whipPanOffset", () => {
  it("travels exactly one frame width", () => {
    expect(WHIP_PAN_TRAVEL_PERCENT).toBe(100);
  });

  it("keeps the two scenes joined for every direction and travel", () => {
    for (const { sign } of directions) {
      for (let i = 0; i <= 20; i++) {
        const travel = i / 20;
        const exiting = whipPanOffset(travel, false, sign);
        const entering = whipPanOffset(travel, true, sign);
        // The two scenes stay one frame-width apart, so their edges meet.
        expect(Math.abs(entering - exiting)).toBeCloseTo(
          WHIP_PAN_TRAVEL_PERCENT,
        );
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
      expect(Math.abs(whipPanOffset(1, false, sign))).toBe(
        WHIP_PAN_TRAVEL_PERCENT,
      );
      expect(Math.abs(whipPanOffset(0, true, sign))).toBe(
        WHIP_PAN_TRAVEL_PERCENT,
      );
    }
  });
});
