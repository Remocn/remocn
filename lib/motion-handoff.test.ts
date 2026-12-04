import { describe, expect, it } from "bun:test";
import { PUBLISHED_COMPONENTS } from "@/config/personal-library";
import { textHandoff } from "@/registry/remocn/character-blur-cycle/timing";
import { logoHandoff } from "@/registry/remocn/logo-focus-cycle/timing";
import { backgroundHandoff } from "@/registry/remocn/soft-blue-background/timing";

describe("component boundary contracts", () => {
  for (const handoff of [textHandoff, logoHandoff, backgroundHandoff]) {
    it(`${handoff.name}: recommendations exist and boundaries follow hold/speed`, () => {
      const a = handoff(),
        b = handoff({ holdFrames: 200 }),
        fast = handoff({ speed: 2 });
      for (const end of [a.entrance, a.exit])
        expect(
          PUBLISHED_COMPONENTS.some(
            (c) =>
              c.name === end.recommendedTransition &&
              c.category === "Transitions",
          ),
        ).toBe(true);
      expect(b.stableStartFrame).toBe(a.stableStartFrame);
      expect(b.stableEndFrame).toBeGreaterThan(a.stableEndFrame);
      expect(fast.endFrame).toBeCloseTo(a.endFrame / 2);
    });
    it(`${handoff.name}: ownership is independent on each end`, () => {
      const own = handoff(),
        entry = handoff({ entranceOwner: "transition" }),
        exit = handoff({ exitOwner: "transition" }),
        both = handoff({
          entranceOwner: "transition",
          exitOwner: "transition",
        });
      expect(entry.stableStartFrame).toBe(0);
      expect(entry.stableEndFrame).toBe(own.stableEndFrame);
      expect(exit.stableStartFrame).toBe(own.stableStartFrame);
      expect(exit.stableEndFrame).toBe(own.endFrame);
      expect(both.stableStartFrame).toBe(0);
      expect(both.stableEndFrame).toBe(both.endFrame);
    });
  }
  it("replacement text updates the stable start", () => {
    expect(
      textHandoff({ text: "A much longer title" }).stableStartFrame,
    ).toBeGreaterThan(textHandoff({ text: "Hi" }).stableStartFrame);
  });
});
