import "server-only";

import { getCatalog } from "@/lib/mcp/catalog";
import { filterComponents, type SearchOptions } from "@/lib/mcp/search";
import {
  type CatalogSearch,
  type GroupSearch,
  searchGroups,
  searchOne,
} from "@/lib/search/catalog-search";
import { componentVectors, semanticRankAll } from "@/lib/search/semantic";

export type { CatalogSearch, GroupSearch } from "@/lib/search/catalog-search";

/** Callers are public endpoints; this bounds what one request can embed. */
const MAX_QUERY_CHARS = 500;

export interface CatalogSearchOptions extends SearchOptions {
  /**
   * Reorder a long or weak query's results by MMR so they cover its
   * different topics (`lib/search/mmr.ts`). The docs search sets it.
   */
  diversify?: boolean;
}

/**
 * Component search for everything that runs on the server: the MCP
 * `search_components` tool and the docs search endpoint share this one entry
 * point, so both rank the same way.
 */
export async function searchCatalog(
  options: CatalogSearchOptions,
): Promise<CatalogSearch> {
  return searchOne(
    filterComponents(getCatalog().records, options),
    options.query.trim().slice(0, MAX_QUERY_CHARS),
    semanticRankAll,
    {
      limit: options.limit,
      vectorOf: options.diversify ? componentVectors() : null,
    },
  );
}

/**
 * Several queries in one call, one group each: an agent's storyboard, split
 * into scenes by the agent. Filters apply to every group.
 */
export async function searchCatalogGroups(
  options: Omit<SearchOptions, "query"> & { queries: string[] },
): Promise<{ mode: "hybrid" | "keyword"; groups: GroupSearch[] }> {
  return searchGroups(
    filterComponents(getCatalog().records, options),
    options.queries.map((query) => query.trim().slice(0, MAX_QUERY_CHARS)),
    semanticRankAll,
    { limit: options.limit },
  );
}
