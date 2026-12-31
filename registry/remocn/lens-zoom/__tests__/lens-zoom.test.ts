import { describe, expect, it } from "bun:test";

import { lensZoomIsAtRest } from "../index";

describe("lensZoomIsAtRest", () => {
  it("treats the outgoing scene as at rest only at progress 0", () => {
    expect(lensZoomIsAtRest(true, 0)).toBe(true);
    expect(lensZoomIsAtRest(true, -0.1)).toBe(true);
    expect(lensZoomIsAtRest(true, 0.01)).toBe(false);
    expect(lensZoomIsAtRest(true, 0.49)).toBe(false);
  });

  it("treats the incoming scene as at rest only at progress 1", () => {
    expect(lensZoomIsAtRest(false, 1)).toBe(true);
    expect(lensZoomIsAtRest(false, 1.1)).toBe(true);
    expect(lensZoomIsAtRest(false, 0.99)).toBe(false);
    expect(lensZoomIsAtRest(false, 0.5)).toBe(false);
  });
});
