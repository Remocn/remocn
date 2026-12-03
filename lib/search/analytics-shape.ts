/**
 * What the search analytics may say about a query without quoting it, and who
 * is asking. Pure and shared: the docs search dialog (client) and the MCP and
 * API handlers (server) describe a search with the same fields, so one chart
 * can split any of them by `actor`.
 */

import type { TopMatch } from "@/lib/search/hybrid";

export type SearchActor = "human" | "agent";

/** Where the search came from: the ⌘K dialog, an MCP tool call, or a direct call to `/api/search`. */
export type SearchSurface = "docs_dialog" | "mcp" | "api";

export type QueryScript =
  | "latin"
  | "cyrillic"
  | "cjk"
  | "arabic"
  | "hebrew"
  | "devanagari"
  | "thai"
  | "greek"
  | "other"
  | "mixed";

/** Longest query text an event carries; the rest of a pasted paragraph is noise. */
export const MAX_LOGGED_QUERY = 200;

export interface QueryShape {
  query_words: number;
  query_chars: number;
  /** Writing system, as a stand-in for language: tells how much non-English search there is. */
  query_script: QueryScript;
}

/**
 * By Script_Extensions: a sign shared by scripts (the Japanese long-vowel
 * mark ー is Common by Script) counts with the scripts that use it.
 */
const SCRIPTS: [QueryScript, RegExp][] = [
  ["latin", /\p{Script_Extensions=Latin}/u],
  ["cyrillic", /\p{Script_Extensions=Cyrillic}/u],
  [
    "cjk",
    /[\p{Script_Extensions=Han}\p{Script_Extensions=Hiragana}\p{Script_Extensions=Katakana}\p{Script_Extensions=Hangul}]/u,
  ],
  ["arabic", /\p{Script_Extensions=Arabic}/u],
  ["hebrew", /\p{Script_Extensions=Hebrew}/u],
  ["devanagari", /\p{Script_Extensions=Devanagari}/u],
  ["thai", /\p{Script_Extensions=Thai}/u],
  ["greek", /\p{Script_Extensions=Greek}/u],
];

/**
 * Share of the letters one script needs to name the query. A brand or a
 * component name in Latin inside an Arabic paragraph keeps it Arabic; a
 * short query split between two scripts ("переход для logo") stays mixed.
 */
const DOMINANT_SCRIPT = 0.8;

export function describeQuery(query: string): QueryShape {
  const text = query.trim();
  const letters = new Map<QueryScript, number>();
  let total = 0;
  for (const char of text) {
    if (!/\p{L}/u.test(char)) continue;
    total++;
    const script =
      SCRIPTS.find(([, pattern]) => pattern.test(char))?.[0] ?? "other";
    letters.set(script, (letters.get(script) ?? 0) + 1);
  }
  const [top, count] = [...letters].sort((a, b) => b[1] - a[1])[0] ?? [
    "other",
    0,
  ];
  return {
    query_words: text ? text.split(/\s+/).length : 0,
    query_chars: text.length,
    query_script:
      total === 0 || count >= total * DOMINANT_SCRIPT ? top : "mixed",
  };
}

export function loggedQuery(query: string): string {
  return query.trim().slice(0, MAX_LOGGED_QUERY);
}

/**
 * How well a search's first result fits, as event properties. The score is
 * rounded: two decimals are all a chart can use, and `weak` already carries
 * the threshold of the mode the search ran in.
 */
export function topMatchShape(top: TopMatch): {
  top_score: number;
  weak: boolean;
} {
  return { top_score: Math.round(top.score * 100) / 100, weak: top.weak };
}

/**
 * How a search with several queries (MCP `queries`) did, query by query, as
 * event properties: how many, how many found nothing close, and each one's
 * score in order. Still one event per call; a call with a single query
 * counts as one, so `segments` is always there to group by. Such a call has
 * no `top_score`/`weak` of its own: its weak share is `weak_segments` out
 * of `segments`.
 */
export function segmentsShape(segments: { top?: TopMatch }[] | undefined): {
  segments: number;
  weak_segments?: number;
  segment_scores?: string;
} {
  if (!segments) return { segments: 1 };
  return {
    segments: segments.length,
    weak_segments: segments.filter((segment) => segment.top?.weak).length,
    segment_scores: segments
      .map((segment) =>
        segment.top ? topMatchShape(segment.top).top_score : "",
      )
      .join(","),
  };
}

/**
 * Crawlers and search bots, by User-Agent. Shared by the server events and the
 * browser filter. The named ones identify as crawlers without the word "bot":
 * Google's non-search fetchers, skill and agent-site indexers, Exa, Baidu.
 */
export const CRAWLER_UA =
  /bot\b|bot[/_-]|crawler|crawling|spider|slurp|facebookexternalhit|feedfetcher|mediapartners|googleother|google-extended|skillscan|firecrawl|webindexer|agentwebmap|exasearch|exauser|baidu/i;

/**
 * Fetchers that run because a person asked an assistant to read a page. Their
 * User-Agent links to the vendor's bot or crawler docs page
 * (`+https://openai.com/bot`), which `CRAWLER_UA` would otherwise match.
 */
const USER_FETCHER_UA =
  /ChatGPT-User|Claude-User|Perplexity-User|MistralAI-User|OpenCode-User|Google-?Agent|Gemini-Deep-Research/i;

/** A crawler, not a fetch a person set off. This is the `crawler` property of the server events. */
export function isCrawlerUA(userAgent: string): boolean {
  return CRAWLER_UA.test(userAgent) && !USER_FETCHER_UA.test(userAgent);
}

/**
 * Which program is calling, from its User-Agent. A best guess for grouping:
 * clients name themselves freely and most MCP hosts send whatever their HTTP
 * library sends, so `script` and `other` are large buckets by nature.
 *
 * AI vendors keep their own name for their crawlers too (GPTBot is
 * `chatgpt`); `crawler` on the event tells them apart. Every other crawler
 * is `crawler`, checked before `gemini` because Googlebot and GoogleOther
 * are Google's but not Gemini.
 */
const NAMED_CLIENTS: [string, RegExp][] = [
  ["codex", /codex/i],
  ["claude", /claude|anthropic/i],
  ["chatgpt", /chatgpt|openai|oai-/i],
  ["cursor", /cursor/i],
  ["vscode", /vscode|visual studio code|copilot/i],
  ["windsurf", /windsurf|codeium/i],
  ["opencode", /opencode/i],
  ["cline", /\bcline\b/i],
  ["aider", /\baider\b/i],
  ["zed", /\bzed\b/i],
  ["antigravity", /antigravity/i],
  ["perplexity", /perplexity/i],
  ["mistral", /mistral/i],
];

const AFTER_CRAWLERS: [string, RegExp][] = [
  ["gemini", /gemini|google-?agent/i],
  [
    "script",
    /node|undici|bun\/|deno|python|httpx|aiohttp|go-http|curl|wget|axios|okhttp|powershell/i,
  ],
  ["browser", /mozilla/i],
];

export function classifyAgentClient(userAgent: string): string {
  if (!userAgent.trim()) return "unknown";
  const named = NAMED_CLIENTS.find(([, pattern]) => pattern.test(userAgent));
  if (named) return named[0];
  if (isCrawlerUA(userAgent)) return "crawler";
  return (
    AFTER_CRAWLERS.find(([, pattern]) => pattern.test(userAgent))?.[0] ??
    "other"
  );
}

/**
 * Browsers an agent drives report themselves in one of two ways: the
 * automation flag (`navigator.webdriver`) or a product token in the
 * User-Agent. An agent that drives an ordinary browser with an ordinary
 * User-Agent leaves neither and is counted as a human.
 */
const AGENT_BROWSER = /Claude-Agent|Google-Agent|ChatGPT-Agent|HeadlessChrome/i;

export function browserActor(
  userAgent: string,
  webdriver: boolean,
): SearchActor {
  return webdriver || AGENT_BROWSER.test(userAgent) ? "agent" : "human";
}
