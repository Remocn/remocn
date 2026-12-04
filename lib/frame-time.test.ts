import { describe, expect, it } from "bun:test";
import {
  formatFrame,
  frameRulerMarks,
  toOutputFrames,
  toReferenceFrames,
} from "./frame-time";
import { migrateMotionFrameQuery } from "./motion-frame-query";

describe("30 fps author-facing coordinates", () => {
  it("preserves time across 30 and 60 fps outputs", () => {
    expect(toReferenceFrames(60, 60)).toBe(30);
    expect(toReferenceFrames(30, 30)).toBe(30);
    expect(toOutputFrames(30, 60)).toBe(60);
    expect(toOutputFrames(5.4, 60)).toBe(11);
  });
  it("labels full cycles in frames and preserves subframes", () => {
    const marks = frameRulerMarks(90)
      .filter((m) => m.label)
      .map((m) => m.label);
    expect(marks).toEqual(["0f", "30f", "60f", "90f"]);
    expect(formatFrame(52.5)).toBe("52.5f");
  });
  it("migrates an old saved URL without losing unrelated settings", () => {
    const url = new URL(
      "http://localhost:3000/docs/logo-stings/logo-focus-cycle?logo_focus_cycle_delay=0.3&logo_focus_cycle_hold=2&logo_focus_cycle_size=52",
    );
    expect(migrateMotionFrameQuery(url)).toBe(true);
    expect(url.searchParams.get("logo_focus_cycle_delayFrames")).toBe("9");
    expect(url.searchParams.get("logo_focus_cycle_holdFrames")).toBe("60");
    expect(url.searchParams.get("logo_focus_cycle_size")).toBe("52");
    expect(url.searchParams.has("logo_focus_cycle_delay")).toBe(false);
    expect(migrateMotionFrameQuery(url)).toBe(false);
  });
  it("keeps explicitly edited frame values when old keys also exist", () => {
    const url = new URL(
      "http://localhost:3000/docs/transitions/soft-focus-dissolve?soft_focus_dissolve_duration=0.3&soft_focus_dissolve_transitionFrames=12",
    );
    migrateMotionFrameQuery(url);
    expect(url.searchParams.get("soft_focus_dissolve_transitionFrames")).toBe(
      "12",
    );
  });
});
