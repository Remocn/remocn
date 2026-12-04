import { describe, expect, it } from "bun:test";
import { shuffledRanks, textCycleTiming } from "./character-blur-cycle/timing";
import { logoCycleTiming } from "./logo-focus-cycle/timing";
import {
  backgroundExitState,
  backgroundTiming,
} from "./soft-blue-background/timing";

describe("full-lifecycle motion timing", () => {
  it("extends the hold without stretching either animation", () => {
    const baseline = textCycleTiming();
    const longer = textCycleTiming({ holdFrames: 87.9 });
    expect(longer.entranceEnd).toBe(baseline.entranceEnd);
    expect(longer.exitStart - baseline.exitStart).toBeCloseTo(60);
    expect(longer.end - baseline.end).toBeCloseTo(60);
  });
  it("includes every character of replacement copy before the reading hold", () => {
    const copy = "Meet your next customer";
    const tl = textCycleTiming({ text: copy });
    expect(tl.entranceEnd).toBeCloseTo(4.5 + (copy.length - 1) * 0.75 + 3);
    expect(tl.exitStart).toBeGreaterThan(tl.entranceEnd);
    expect(textCycleTiming({ text: "" }).end).toBeGreaterThan(0);
  });
  it("gives every character exactly one repeatable exit slot", () => {
    const a = shuffledRanks(23, 17);
    expect(a).toEqual(shuffledRanks(23, 17));
    expect(new Set(a).size).toBe(23);
    expect([...a].sort((x, y) => x - y)).toEqual(
      Array.from({ length: 23 }, (_, i) => i),
    );
    expect(a).not.toEqual(shuffledRanks(23, 18));
  });
  for (const [name, timeline] of [
    ["logo", logoCycleTiming],
    ["background", backgroundTiming],
  ] as const) {
    it(`${name} retains its complete exit after a longer hold`, () => {
      const base = timeline();
      const longer = timeline({ holdFrames: 150 });
      expect(longer.entranceEnd).toBe(base.entranceEnd);
      expect(longer.end - longer.exitStart).toBeCloseTo(
        base.end - base.exitStart,
      );
    });
  }
});

describe("reference-matched background exit", () => {
  it("stays fully present until the reference exit starts", () => {
    const tl = backgroundTiming();
    expect(tl.exitStart).toBeCloseTo(83.4);
    expect(tl.end).toBeCloseTo(88.8);
    expect(backgroundExitState(0)).toEqual({ blur: 0, wash: 0, opacity: 1 });
  });
  it("defocuses and whitens before fading away", () => {
    const middle = backgroundExitState(0.6);
    expect(middle.blur).toBeGreaterThan(0);
    expect(middle.wash).toBeGreaterThan(0.5);
    expect(middle.opacity).toBe(1);
    const end = backgroundExitState(1);
    expect(end.wash).toBe(1);
    expect(end.opacity).toBe(0);
    expect(end.blur).toBe(70);
  });
  it("supports an ordinary fade without a white layer", () => {
    expect(backgroundExitState(0.5, 40, "fade")).toMatchObject({
      wash: 0,
      opacity: 0.5,
    });
  });
});
