import { describe, expect, it } from "bun:test";
import { transitionState as pull } from "./paired-focus-pull";
import { transitionState as push } from "./paired-focus-push";
import { transitionState as rotate } from "./paired-rotate-zoom";

describe("paired focus handoffs", () => {
  it("push pairs outgoing enlargement with incoming shrink", () => {
    expect(push(0, false).scale).toBe(1);
    expect(push(1, false).scale).toBe(2);
    expect(push(0, true).scale).toBe(2);
    expect(push(1, true).scale).toBe(1);
    expect(push(0, false).blur).toBe(0);
    expect(push(1, false).blur).toBe(16);
    expect(push(0, true).blur).toBe(16);
    expect(push(1, true).blur).toBe(0);
  });
  it("pull reverses the paired scales", () => {
    expect(pull(0, false).scale).toBe(2);
    expect(pull(1, false).scale).toBe(1);
    expect(pull(0, true).scale).toBe(1);
    expect(pull(1, true).scale).toBe(2);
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
