import { type ComponentRecord, clampLimit } from "@/lib/mcp/search";
import {
  hybridSearch,
  type SemanticHit,
  type TopMatch,
  topMatch,
} from "@/lib/search/hybrid";
import { diversify, MMR_POOL, type VectorOf } from "@/lib/search/mmr";

/**
 * The component search with the model passed in, so the server
 * (`lib/search/components.ts`), the eval and the tests run the same code.
 */

/** Semantic rankings for several queries, all or none: `semanticRankAll`. */
export type RankAll = (queries: string[]) => Promise<SemanticHit[][] | null>;

export interface CatalogSearch {
  results: ComponentRecord[];
  /** `keyword` when the semantic index or model was not available. */
  mode: "hybrid" | "keyword";
  /** How well the first result fits; `undefined` for an empty query or no results. */
  top?: TopMatch;
}

export interface GroupSearch {
  /** The query this group answers, as the caller sent it. */
  query: string;
  results: ComponentRecord[];
  top?: TopMatch;
}

/**
 * A query is diversified by MMR only when it reads as several needs: nothing
 * fits it well and it runs to this many words. Described single needs are
 * up to about ten words, and below this their eval stays exactly as with the
 * plain ranking (`evals/search/golden.json`; a lower bound or any long
 * query let MMR push some of their answers out of the top 5).
 */
export const DIVERSIFY_FROM_WORDS = 12;

export async function searchOne(
  candidates: ComponentRecord[],
  query: string,
  rankAll: RankAll,
  options: {
    limit?: number;
    vectorOf?: VectorOf | null;
    /** MMR weight; the eval sweeps it, everything else takes the default. */
    lambda?: number;
  } = {},
): Promise<CatalogSearch> {
  const limit = clampLimit(options.limit);
  const semantic = query ? ((await rankAll([query]))?.[0] ?? null) : null;
  const vectorOf = semantic ? options.vectorOf : null;
  const ranked = hybridSearch(
    candidates,
    query,
    semantic,
    vectorOf ? Math.max(limit, MMR_POOL) : limit,
  );
  const top = topMatch(query, ranked[0], semantic);
  const results =
    vectorOf && semantic && wantsDiversity(query, top)
      ? diversify(ranked, vectorOf, limit, options.lambda)
      : ranked.slice(0, limit);
  return { results, mode: semantic ? "hybrid" : "keyword", top };
}

export function wantsDiversity(
  query: string,
  top: TopMatch | undefined,
): boolean {
  return (
    Boolean(top?.weak) &&
    query.trim().split(/\s+/).length >= DIVERSIFY_FROM_WORDS
  );
}

/**
 * One group per query, in order: the caller (an agent with a storyboard)
 * split its brief into scenes, and every scene is searched on its own, with
 * its own score. All groups share one ranking mode.
 */
export async function searchGroups(
  candidates: ComponentRecord[],
  queries: string[],
  rankAll: RankAll,
  options: { limit?: number } = {},
): Promise<{ mode: "hybrid" | "keyword"; groups: GroupSearch[] }> {
  const limit = clampLimit(options.limit);
  const ranked = queries.length > 0 ? await rankAll(queries) : null;
  const groups = queries.map((query, i): GroupSearch => {
    const semantic = ranked?.[i] ?? null;
    const results = hybridSearch(candidates, query, semantic, limit);
    return { query, results, top: topMatch(query, results[0], semantic) };
  });
  return { mode: ranked ? "hybrid" : "keyword", groups };
}
