import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { env, pipeline } from "@huggingface/transformers";
import type { ComponentRecord } from "@/lib/mcp/search";
import {
  type CatalogSearch,
  type RankAll,
  searchGroups,
  searchOne,
} from "@/lib/search/catalog-search";
import { rankByVectors, type SemanticHit } from "@/lib/search/hybrid";
import { MMR_LAMBDA } from "@/lib/search/mmr";
import {
  INDEX_META_FILE,
  INDEX_VECTORS_FILE,
  MODEL_CACHE_DIR,
  MODEL_DTYPE,
  MODEL_ID,
  QUERY_PREFIX,
  SEARCH_DIR,
  type SearchIndexMeta,
} from "@/lib/search/model";
import { loadComponentRecords, ROOT } from "./search-records.mts";

/**
 * Scores the component search against `evals/search/golden.json`: described
 * needs in English and Russian plus name and keyword lookups, each with the
 * component (or interchangeable components) it should surface. The two kinds
 * pull in opposite directions (meaning helps the first, exact words the
 * second), so a ranking change has to hold up on both. Prints how often the
 * expected component lands in the top 1, 5 and 10 for the keyword ranking
 * alone, the hybrid ranking, and the hybrid ranking with the MMR reordering
 * the docs search uses, then lists the hybrid misses. Run
 * `bun run search:build` first.
 *
 * Briefs (`kind: "brief"`) are storyboards agents sent as one query, each
 * with `queries`: the same brief split into scenes the way an agent passes
 * them to the MCP `queries` parameter, with the component each scene should
 * find (`gap: true` for a scene the catalog lacks). Scored two ways:
 * - MCP: a scene's rank inside its own group (`searchGroups`) against its
 *   rank in the ranking of the whole brief sent as one query;
 * - docs search: how many of the brief's scenes the first
 *   `DOCS_RESULTS` components cover when the brief is typed as one line,
 *   plain against MMR. `--lambda` sweeps the MMR weight.
 *
 * A golden query names one right answer in a catalog full of near siblings, so
 * a miss is sometimes a different component that fits just as well. Read the
 * numbers as a comparison between rankings, not as an absolute hit rate.
 */

interface GoldenScene {
  query: string;
  expect?: string[];
  /** The catalog has nothing for this scene; its group should read as weak. */
  gap?: boolean;
}

interface GoldenQuery {
  query: string;
  expect?: string[];
  /** `ru` or `zh` for a non-English need; the catalog itself is English. */
  lang?: string;
  /** `keyword` for a name or two bare words, `brief` for a storyboard. */
  kind?: string;
  /** `agent` for a query an agent sent to the MCP server. */
  source?: string;
  queries?: GoldenScene[];
}

const TOP = 10;
/** Components the docs search dialog shows (`COMPONENT_RESULTS` in `app/api/search`). */
const DOCS_RESULTS = 6;

const dir = path.join(ROOT, SEARCH_DIR);
const metaPath = path.join(dir, INDEX_META_FILE);
if (!existsSync(metaPath)) {
  console.error("No search index. Run `bun run search:build` first.");
  process.exit(1);
}
const meta = JSON.parse(readFileSync(metaPath, "utf8")) as SearchIndexMeta;
const file = readFileSync(path.join(dir, INDEX_VECTORS_FILE));
const vectors = new Float32Array(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
);
const firstRow = new Map<string, number>();
meta.rows.forEach((name, row) => {
  if (!firstRow.has(name)) firstRow.set(name, row);
});
function vectorOf(name: string): Float32Array | undefined {
  const row = firstRow.get(name);
  return row === undefined
    ? undefined
    : vectors.subarray(row * meta.dim, (row + 1) * meta.dim);
}

env.cacheDir = path.join(dir, MODEL_CACHE_DIR);
env.allowRemoteModels = false;
const extractor = await pipeline("feature-extraction", MODEL_ID, {
  dtype: MODEL_DTYPE,
});

const cache = new Map<string, SemanticHit[]>();
async function rankAll(queries: string[]): Promise<SemanticHit[][]> {
  const out: SemanticHit[][] = [];
  for (const query of queries) {
    let hits = cache.get(query);
    if (!hits) {
      const output = await extractor(QUERY_PREFIX + query, {
        pooling: "mean",
        normalize: true,
      });
      hits = rankByVectors(
        output.data as Float32Array,
        vectors,
        meta.rows,
        meta.dim,
      );
      cache.set(query, hits);
    }
    out.push(hits);
  }
  return out;
}
const noModel: RankAll = async () => null;

const records = loadComponentRecords();
const golden = JSON.parse(
  readFileSync(path.join(ROOT, "evals/search/golden.json"), "utf8"),
) as GoldenQuery[];
const needs = golden.filter((entry) => entry.kind !== "brief");
const briefs = golden.filter((entry) => entry.kind === "brief");

const lambdaArg = process.argv.indexOf("--lambda");
const lambdas =
  lambdaArg === -1
    ? [MMR_LAMBDA]
    : process.argv[lambdaArg + 1].split(",").map(Number);

function rankOf(names: string[], expect: string[]): number {
  const index = names.findIndex((name) => expect.includes(name));
  return index === -1 ? Number.POSITIVE_INFINITY : index + 1;
}

const names = (results: ComponentRecord[]) => results.map((r) => r.name);

function share(hits: number, total: number): string {
  return `${Math.round((hits / Math.max(1, total)) * 100)}%`.padStart(4);
}

function report(label: string, ranks: number[]) {
  const at = (k: number) =>
    share(ranks.filter((r) => r <= k).length, ranks.length);
  console.log(
    `${label.padEnd(24)} top1 ${at(1)}   top5 ${at(5)}   top10 ${at(10)}`,
  );
}

const plain = (query: string, model: RankAll = rankAll) =>
  searchOne(records, query, model, { limit: TOP });
const docs = (query: string, lambda: number, limit = TOP) =>
  searchOne(records, query, rankAll, { limit, vectorOf, lambda });

const groupOf = (entry: GoldenQuery) =>
  entry.kind ?? `described need, ${entry.lang ?? "en"}`;
const rows: {
  golden: GoldenQuery;
  keyword: number;
  hybrid: number;
  mmr: number[];
  top: string[];
}[] = [];
for (const entry of needs) {
  const expect = entry.expect ?? [];
  const hybrid = await plain(entry.query);
  const mmr: number[] = [];
  for (const lambda of lambdas)
    mmr.push(rankOf(names((await docs(entry.query, lambda)).results), expect));
  rows.push({
    golden: entry,
    keyword: rankOf(names((await plain(entry.query, noModel)).results), expect),
    hybrid: rankOf(names(hybrid.results), expect),
    mmr,
    top: names(hybrid.results).slice(0, 3),
  });
}

for (const group of new Set(needs.map(groupOf))) {
  const subset = rows.filter((r) => groupOf(r.golden) === group);
  console.log(`\n${group} (${subset.length} queries)`);
  report(
    "  keyword only",
    subset.map((r) => r.keyword),
  );
  report(
    "  hybrid",
    subset.map((r) => r.hybrid),
  );
  lambdas.forEach((lambda, i) => {
    report(
      `  hybrid + MMR λ=${lambda}`,
      subset.map((r) => r.mmr[i]),
    );
  });
}

const scored = (entry: GoldenQuery) =>
  (entry.queries ?? []).filter((scene) => scene.expect?.length);

console.log(
  `\nbriefs as MCP queries[] (${briefs.length} briefs, ${briefs.flatMap(scored).length} scored scenes)`,
);
for (const [label, model] of [
  ["hybrid", rankAll],
  ["keyword only", noModel],
] as const) {
  const whole: number[] = [];
  const grouped: number[] = [];
  let groups = 0;
  let weakGroups = 0;
  let wholeWeak = 0;
  const gaps: boolean[] = [];
  for (const entry of briefs) {
    const scenes = entry.queries ?? [];
    const one = await plain(entry.query, model);
    if (one.top?.weak) wholeWeak++;
    const answer = await searchGroups(
      records,
      scenes.map((scene) => scene.query),
      model,
      { limit: TOP },
    );
    groups += answer.groups.length;
    weakGroups += answer.groups.filter((g) => g.top?.weak).length;
    scenes.forEach((scene, i) => {
      const group = answer.groups[i];
      if (scene.gap) gaps.push(Boolean(group.top?.weak));
      if (!scene.expect?.length) return;
      whole.push(rankOf(names(one.results), scene.expect));
      grouped.push(rankOf(names(group.results), scene.expect));
    });
  }
  console.log(
    `  ${label}: ${groups} groups, ${weakGroups} weak; the brief as one query weak in ${wholeWeak} of ${briefs.length}`,
  );
  report("    brief as one query", whole);
  report("    scene in its group", grouped);
  console.log(
    `    catalog gaps flagged weak: ${gaps.filter(Boolean).length} of ${gaps.length}`,
  );
}

/** Scenes of a brief the first `DOCS_RESULTS` components cover. */
function covered(entry: GoldenQuery, search: CatalogSearch): number {
  const shown = names(search.results).slice(0, DOCS_RESULTS);
  return scored(entry).filter((scene) =>
    shown.some((name) => scene.expect?.includes(name)),
  ).length;
}

const totalScenes = briefs.flatMap(scored).length;
console.log(
  `\nbriefs typed as one line in the docs search: scenes covered by the first ${DOCS_RESULTS} components`,
);
let plainCovered = 0;
for (const entry of briefs)
  plainCovered += covered(
    entry,
    await searchOne(records, entry.query, rankAll, { limit: DOCS_RESULTS }),
  );
console.log(
  `  hybrid                   ${share(plainCovered, totalScenes)} (${plainCovered} of ${totalScenes})`,
);
for (const lambda of lambdas) {
  let count = 0;
  for (const entry of briefs)
    count += covered(entry, await docs(entry.query, lambda, DOCS_RESULTS));
  console.log(
    `  hybrid + MMR λ=${String(lambda).padEnd(9)} ${share(count, totalScenes)} (${count} of ${totalScenes})`,
  );
}

const misses = rows.filter((r) => r.hybrid > 5);
console.log(`\nhybrid misses outside the top 5: ${misses.length}`);
for (const miss of misses) {
  const rank = Number.isFinite(miss.hybrid)
    ? `rank ${miss.hybrid}`
    : "not in top 10";
  console.log(
    `  "${miss.golden.query}"\n    expected ${miss.golden.expect?.[0]} (${rank}), got ${miss.top.join(", ")}`,
  );
}
