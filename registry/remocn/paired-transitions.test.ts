import { describe, it, expect } from "bun:test";
import { transitionState as push } from "./paired-focus-push";
import { transitionState as pull } from "./paired-focus-pull";
import { transitionState as rotate } from "./paired-rotate-zoom";
describe("paired focus handoffs", () => {
  it("pull enlarges both scenes from 100% to 200%", () => {
    for (const entering of [true, false]) {
      expect(pull(0, entering).scale).toBe(1);
      expect(pull(1, entering).scale).toBe(2);
      expect(pull(0.5, entering).scale).toBe(1.5);
    }
  });
  it("push starts at 200% and shrinks to 100%", () => {
    for (const entering of [true, false]) {
      expect(push(0, entering).scale).toBe(2);
      expect(push(1, entering).scale).toBe(1);
      expect(push(0.5, entering).scale).toBe(1.5);
    }
  });
  it("incoming scenes become clear and opaque", () => {
    for (const state of [push, pull, rotate]) {
      expect(state(1, true).opacity).toBe(1);
      expect(state(1, true).blur).toBe(0);
      expect(state(0, true).opacity).toBe(0);
    }
  });
  it("rotation honors angle and direction", () => {
    expect(rotate(1, false, { angle: 24 }).rotation).toBe(24);
    expect(rotate(0, true, { angle: 24 }).rotation).toBe(-24);
    expect(rotate(0, true, { angle: -24 }).rotation).toBe(24);
  });
});
