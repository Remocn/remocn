import { describe, expect, test } from "bun:test";
import {
  formatRow,
  SPLIT_HINT_WORDS,
  SURVEY_LIMIT,
  SURVEY_QUERIES,
  surveyHint,
  weakHint,
  withPreviewLink,
} from "@/lib/mcp/format";
import type { ComponentRecord } from "@/lib/mcp/search";

const RECORD: ComponentRecord = {
  name: "ink-underline",
  title: "Ink Underline",
  description: "A hand-drawn underline.",
  section: "typography",
  docs: "https://remocn.dev/docs/typography/ink-underline.md",
  vibe: "playful",
  length: 30,
  tier: "remocn",
  useWhen: ["Stress one word"],
  avoidWhen: [],
  askedAs: [],
  install: "npx shadcn@latest add @remocn/ink-underline",
};

const PAGE =
  "https://remocn.dev/docs/typography/ink-underline?utm_source=claude&utm_medium=agent";

describe("formatRow", () => {
  test("gives the person a tagged page link and the agent a bare .md link", () => {
    expect(formatRow(RECORD, "claude")).toBe(
      [
        "- `ink-underline` — Ink Underline (typography · playful · 30f · remocn)",
        "  Use: Stress one word",
        "  Docs: https://remocn.dev/docs/typography/ink-underline.md · Install: `npx shadcn@latest add @remocn/ink-underline`",
        `  Preview & customize: ${PAGE}`,
      ].join("\n"),
    );
  });

  test("tags the link with the calling client", () => {
    expect(formatRow(RECORD, "mcp")).toContain(
      "ink-underline?utm_source=mcp&utm_medium=agent",
    );
  });
});

describe("withPreviewLink", () => {
  test("puts the page link under the URL line and leaves that line bare", () => {
    const markdown = [
      "# Ink Underline",
      "URL: https://remocn.dev/docs/typography/ink-underline",
      "",
      "A hand-drawn underline.",
    ].join("\n");
    expect(withPreviewLink(markdown, RECORD, "claude")).toBe(
      [
        "# Ink Underline",
        "URL: https://remocn.dev/docs/typography/ink-underline",
        `Preview & customize: ${PAGE}`,
        "",
        "A hand-drawn underline.",
      ].join("\n"),
    );
  });
});

describe("weakHint", () => {
  const WEAK = { score: 0.23, weak: true };
  const BRIEF =
    "logo reveal with glow then a typewriter tagline and an end card with url";

  test("says nothing when the first result fits", () => {
    expect(weakHint(BRIEF, { score: 0.41, weak: false })).toBeUndefined();
  });

  test("says nothing without a score", () => {
    expect(weakHint(BRIEF, undefined)).toBeUndefined();
  });

  test("tells a long weak query to split into queries", () => {
    expect(weakHint(BRIEF, WEAK)).toEqual({
      kind: "split",
      text: "Weak match (0.23): no component fits this whole query. If it describes several scenes or effects, call search_components again with `queries: [...]`, one short scene per item (2–8 words).",
    });
  });

  test("tells a short weak query to name the effect", () => {
    expect(weakHint("animated lower third", WEAK)).toEqual({
      kind: "rephrase",
      text: "Weak match (0.23): nothing fits closely. Name the effect in a few concrete words (what moves and how), or build this part in plain Remotion.",
    });
  });

  test("splits from one word past the tool's 2–8 per item", () => {
    const words = (n: number) =>
      Array.from({ length: n }, () => "fade").join(" ");
    expect(SPLIT_HINT_WORDS).toBe(9);
    expect(weakHint(words(8), WEAK)?.kind).toBe("rephrase");
    expect(weakHint(`  ${words(9)}  `, WEAK)?.kind).toBe("split");
  });
});

describe("surveyHint", () => {
  const INDEX = "https://remocn.dev/llms-components.txt";

  test("says nothing to a call for one scene", () => {
    expect(surveyHint({}, INDEX)).toBeUndefined();
    expect(surveyHint({ limit: 5 }, INDEX)).toBeUndefined();
    expect(
      surveyHint({ queries: ["logo reveal", "end card"] }, INDEX),
    ).toBeUndefined();
  });

  test("points a batch of scenes at the component index", () => {
    const queries = Array.from(
      { length: SURVEY_QUERIES },
      (_, i) => `scene ${i}`,
    );
    expect(surveyHint({ queries }, INDEX)).toContain(INDEX);
  });

  test("points a long list of rows at the component index", () => {
    expect(surveyHint({ limit: SURVEY_LIMIT }, INDEX)).toContain(INDEX);
  });

  test("leaves the index URL without UTM tags", () => {
    expect(surveyHint({ limit: SURVEY_LIMIT }, INDEX)).not.toContain("utm_");
  });
});
