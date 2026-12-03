import { describe, expect, test } from "bun:test";
import { etagOf, isNotModified } from "./conditional-get";

const LAST_MODIFIED = "Wed, 02 Dec 2026 10:00:00 GMT";
const validators = { etag: etagOf("# llms.txt"), lastModified: LAST_MODIFIED };
const check = (headers: Record<string, string>) =>
  isNotModified(new Headers(headers), validators);

describe("etagOf", () => {
  test("follows the body, not the moment it was rendered", () => {
    expect(etagOf("# llms.txt")).toBe(etagOf("# llms.txt"));
    expect(etagOf("# llms.txt")).not.toBe(etagOf("# llms.txt\n"));
    expect(etagOf("a")).toMatch(/^"[\w-]{27}"$/);
  });
});

describe("isNotModified", () => {
  test("an unconditional request gets the body", () => {
    expect(check({})).toBe(false);
  });

  test("a matching If-None-Match is a 304, weak or in a list", () => {
    expect(check({ "if-none-match": validators.etag })).toBe(true);
    expect(check({ "if-none-match": `W/${validators.etag}` })).toBe(true);
    expect(check({ "if-none-match": `"old", ${validators.etag}` })).toBe(true);
    expect(check({ "if-none-match": "*" })).toBe(true);
  });

  test("a stale ETag gets the body, whatever If-Modified-Since says", () => {
    expect(
      check({
        "if-none-match": '"old"',
        "if-modified-since": "Thu, 03 Dec 2026 10:00:00 GMT",
      }),
    ).toBe(false);
  });

  test("If-Modified-Since at or after Last-Modified is a 304", () => {
    expect(check({ "if-modified-since": LAST_MODIFIED })).toBe(true);
    expect(
      check({ "if-modified-since": "Thu, 03 Dec 2026 10:00:00 GMT" }),
    ).toBe(true);
    expect(
      check({ "if-modified-since": "Tue, 01 Dec 2026 10:00:00 GMT" }),
    ).toBe(false);
    expect(check({ "if-modified-since": "yesterday" })).toBe(false);
  });
});
