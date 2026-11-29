import "server-only";

import { OpenPanel } from "@openpanel/sdk";
import type { WeakHint } from "@/lib/mcp/format";
import { requestedName } from "@/lib/mcp/search";
import {
  classifyAgentClient,
  describeQuery,
  isCrawlerUA,
  loggedQuery,
  type SearchSurface,
  segmentsShape,
  topMatchShape,
} from "@/lib/search/analytics-shape";
import type { TopMatch } from "@/lib/search/hybrid";

let client: OpenPanel | null | undefined;

function openPanel(): OpenPanel | null {
  if (client !== undefined) return client;

  const clientId = process.env.NEXT_PUBLIC_OPENPANEL_CLIENT_ID;
  const clientSecret = process.env.OPENPANEL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    client = null;
    return client;
  }

  client = new OpenPanel({
    clientId,
    clientSecret,
    apiUrl: process.env.NEXT_PUBLIC_OPENPANEL_API_URL,
  });
  return client;
}

export function isCrawler(userAgent: string): boolean {
  return isCrawlerUA(userAgent);
}

export async function trackRegistryInstall(
  component: string,
  userAgent: string,
): Promise<void> {
  if (isCrawler(userAgent)) return;

  try {
    await openPanel()?.track("registry_install", {
      component,
      user_agent: userAgent,
    });
  } catch {
    // A metrics outage must never surface to the caller — the payload already shipped.
  }
}

export function sendEvent(
  event: string,
  properties: Record<string, unknown>,
): Promise<void> {
  // Callers don't await this: analytics must not add to a response time, and a
  // metrics outage must never reach the caller. The promise is returned only so
  // proxy.ts can hand it to `waitUntil` (via markdown-reads.ts).
  return Promise.resolve()
    .then(() => openPanel()?.track(event, properties))
    .then(
      () => {},
      () => {},
    );
}

export interface AgentSearch {
  surface: Extract<SearchSurface, "mcp" | "api">;
  userAgent: string;
  query: string;
  /** Component names in the order they were returned. */
  results: string[];
  /** `keyword` when the semantic index or model was not available. */
  mode?: "hybrid" | "keyword";
  /** How well the first result fits, from \`searchCatalog\`. */
  top?: TopMatch;
  /** One group per query of an MCP `queries` call, from `searchCatalogGroups`. */
  segments?: { top?: TopMatch }[];
  /** The weak-match hint the MCP answer opened with, from `weakHint`. */
  hint?: WeakHint;
  latencyMs: number;
  vibe?: string;
  maxLength?: number;
}

/**
 * A search made by a program: an MCP `search_components` call or a direct
 * call to `/api/search`. Same event name as the dialog's, told apart by
 * `actor` and `surface`.
 *
 * The query text is recorded, cut to `MAX_LOGGED_QUERY`. The privacy policy
 * (`app/(home)/legal/content.tsx`, "MCP server") says so and names the limit:
 * search queries only. Video briefs and component props stay out of
 * analytics, and widening this needs that paragraph changed first.
 */
export function trackAgentSearch(search: AgentSearch): void {
  if (isCrawler(search.userAgent)) return;
  void sendEvent("search_performed", {
    actor: "agent",
    surface: search.surface,
    client: classifyAgentClient(search.userAgent),
    user_agent: search.userAgent.slice(0, 200),
    query: loggedQuery(search.query),
    ...describeQuery(search.query),
    result_count: search.results.length,
    component_count: search.results.length,
    has_results: search.results.length > 0,
    top_components: search.results.slice(0, 6).join(","),
    ...(search.mode ? { mode: search.mode } : {}),
    ...(search.top ? topMatchShape(search.top) : {}),
    ...segmentsShape(search.segments),
    ...(search.hint ? { hint: search.hint } : {}),
    latency_ms: Math.round(search.latencyMs),
    ...(search.vibe ? { vibe: search.vibe } : {}),
    ...(search.maxLength !== undefined ? { max_length: search.maxLength } : {}),
  });
}

/**
 * An agent asked for one component by name (`get_component`,
 * `preview_component`). Set against the searches that returned that component,
 * it is the closest thing to a click: the agent went on to read or show it.
 * `found: false` is a name the agent made up or misread; `requested` keeps
 * that name, normalized and cut short, to show which components agents expect
 * the catalog to have.
 */
export function trackAgentComponentFetch(fetch: {
  tool: "get_component" | "preview_component";
  userAgent: string;
  /** Resolved component name, or the raw input when nothing matched. */
  component: string;
  found: boolean;
}): void {
  if (isCrawler(fetch.userAgent)) return;
  void sendEvent("component_fetched", {
    actor: "agent",
    surface: "mcp",
    client: classifyAgentClient(fetch.userAgent),
    tool: fetch.tool,
    component: fetch.found ? fetch.component : "",
    found: fetch.found,
    ...(fetch.found ? {} : { requested: requestedName(fetch.component) }),
  });
}
