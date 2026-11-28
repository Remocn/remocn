import { describe, expect, it } from "bun:test";
import type { ComponentRecord } from "@/lib/mcp/search";
import { searchGroups, searchOne } from "./catalog-search";
import type { SemanticHit } from "./hybrid";
import { diversify } from "./mmr";

function record(name: string): ComponentRecord {
  return {
    name,
    title: name,
    description: "",
    section: "typography",
    docs: "",
    useWhen: [],
    avoidWhen: [],
    askedAs: [],
    install: "",
  };
}

/** A unit vector along `axis`, a little tilted towards `toward`. */
function vector(axis: number, toward = axis, tilt = 0): Float32Array {
  const v = new Float32Array(4);
  v[axis] = 1;
  v[toward] += tilt;
  const norm = Math.hypot(...v);
  return v.map((x) => x / norm);
}

describe("diversify", () => {
  // Three dissolves that look alike, then a pricing table and a logo sting.
  const ranked = [
    "dissolve-a",
    "dissolve-b",
    "dissolve-c",
    "price",
    "logo",
  ].map(record);
  const vectors: Record<string, Float32Array> = {
    "dissolve-a": vector(0),
    "dissolve-b": vector(0, 1, 0.1),
    "dissolve-c": vector(0, 2, 0.1),
    price: vector(1),
    logo: vector(2),
  };
  const vectorOf = (name: string) => vectors[name];

  it("keeps the first result and brings other topics up", () => {
    expect(diversify(ranked, vectorOf, 3, 0.5).map((r) => r.name)).toEqual([
      "dissolve-a",
      "price",
      "logo",
    ]);
  });

  it("is the plain ranking at lambda 1", () => {
    expect(diversify(ranked, vectorOf, 5, 1)).toEqual(ranked);
  });

  it("leaves the ranking alone when the first result has no vector", () => {
    expect(
      diversify(
        ranked,
        (name) => (name === "dissolve-a" ? undefined : vectors[name]),
        3,
        0.5,
      ),
    ).toEqual(ranked.slice(0, 3));
  });
});

const catalog = [
  record("ink-bloom"),
  record("logo-sting"),
  record("price-page"),
  record("quote-hero"),
  ...Array.from({ length: 40 }, (_, i) => record(`filler-${i}`)),
];

const TOPICS: Record<string, string[]> = {
  logo: ["ink-bloom", "logo-sting"],
  pricing: ["price-page"],
  testimonial: ["quote-hero"],
};

/** A stand-in for the model: a query is close to the topics it names. */
async function rankAll(queries: string[]): Promise<SemanticHit[][]> {
  return queries.map((query) => {
    const named = Object.entries(TOPICS)
      .filter(([topic]) => query.includes(topic))
      .flatMap(([, names]) => names);
    const close = named.length > 2 ? 0.55 : 0.9;
    return catalog
      .map((r, i) => ({
        name: r.name,
        score: named.includes(r.name) ? close : 0.5 - i * 0.001,
      }))
      .sort((a, b) => b.score - a.score);
  });
}

describe("searchGroups", () => {
  it("answers every query with its own group and score, in order", async () => {
    const { mode, groups } = await searchGroups(
      catalog,
      ["logo reveal", "pricing table", "testimonial wall"],
      rankAll,
      { limit: 2 },
    );
    expect(mode).toBe("hybrid");
    expect(groups.map((g) => [g.query, g.results[0].name])).toEqual([
      ["logo reveal", "logo-sting"],
      ["pricing table", "price-page"],
      ["testimonial wall", "quote-hero"],
    ]);
    expect(groups.every((g) => g.results.length === 2)).toBe(true);
    expect(groups.every((g) => g.top?.weak === false)).toBe(true);
  });

  it("ranks every group by words when the model is not available", async () => {
    const { mode, groups } = await searchGroups(
      catalog,
      ["ink bloom", "price page"],
      async () => null,
    );
    expect(mode).toBe("keyword");
    expect(groups.map((g) => g.results[0].name)).toEqual([
      "ink-bloom",
      "price-page",
    ]);
  });
});

describe("searchOne", () => {
  const vectorOf = (name: string) =>
    name === "ink-bloom" || name === "logo-sting"
      ? vector(1)
      : vector(name === "price-page" ? 2 : 0);

  it("does not reorder a query that finds its component", async () => {
    const plain = await searchOne(catalog, "logo reveal", rankAll, {
      limit: 5,
    });
    const docs = await searchOne(catalog, "logo reveal", rankAll, {
      limit: 5,
      vectorOf,
    });
    expect(docs).toEqual(plain);
  });

  it("does not reorder a short weak query", async () => {
    const query = "logo and pricing";
    const plain = await searchOne(catalog, query, rankAll, { limit: 5 });
    const docs = await searchOne(catalog, query, rankAll, {
      limit: 5,
      vectorOf,
    });
    expect(plain.top?.weak).toBe(true);
    expect(docs.results).toEqual(plain.results);
  });

  it("covers more topics of a long weak query", async () => {
    const query =
      "we want a calm logo moment and after it a clean pricing section for the plans";
    const plain = await searchOne(catalog, query, rankAll, { limit: 2 });
    const docs = await searchOne(catalog, query, rankAll, {
      limit: 2,
      vectorOf,
    });
    expect(docs.top?.weak).toBe(true);
    expect(plain.results.map((r) => r.name)).toEqual([
      "logo-sting",
      "ink-bloom",
    ]);
    expect(docs.results.map((r) => r.name)).toEqual([
      "logo-sting",
      "price-page",
    ]);
  });
});
