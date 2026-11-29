import { agentLink } from "@/lib/agent-links";
import type { ComponentRecord } from "@/lib/mcp/search";
import { describeQuery } from "@/lib/search/analytics-shape";
import type { TopMatch } from "@/lib/search/hybrid";

/**
 * Text of the MCP answers that name components. The `.md` link is what the
 * agent fetches as data and stays bare; the HTML page is what it shows the
 * person, so it carries the agent UTM tags.
 */

export const PREVIEW_LABEL = "Preview & customize";

export function componentPage(record: ComponentRecord): string {
  return record.docs.replace(/\.md$/, "");
}

export function previewLink(record: ComponentRecord, source: string): string {
  return agentLink(componentPage(record), source);
}

function lengthLabel(length: ComponentRecord["length"]): string {
  if (length === undefined) return "—";
  return typeof length === "number" ? `${length}f` : length;
}

export function formatRow(r: ComponentRecord, source: string): string {
  const facts = [r.section, r.vibe, lengthLabel(r.length), r.tier]
    .filter(Boolean)
    .join(" · ");
  const lines = [`- \`${r.name}\` — ${r.title} (${facts})`];
  if (r.useWhen[0]) lines.push(`  Use: ${r.useWhen[0]}`);
  if (r.avoidWhen[0]) lines.push(`  Avoid: ${r.avoidWhen[0]}`);
  lines.push(`  Docs: ${r.docs} · Install: \`${r.install}\``);
  lines.push(`  ${PREVIEW_LABEL}: ${previewLink(r, source)}`);
  return lines.join("\n");
}

/** The component's Markdown with the preview link under its `URL:` line. */
export function withPreviewLink(
  markdown: string,
  record: ComponentRecord,
  source: string,
): string {
  return markdown.replace(
    /^URL: .*$/m,
    (line) => `${line}\n${PREVIEW_LABEL}: ${previewLink(record, source)}`,
  );
}

/**
 * A query longer than the 2–8 words the tool asks per item. Weak answers at
 * that length are mostly briefs of several scenes sent as one string (78% of
 * queries over 10 words were weak on 2026-11-28, against 34% up to 5 words),
 * so the agent is told about `queries`; a shorter weak query is one need the
 * catalog lacks or names differently.
 */
export const SPLIT_HINT_WORDS = 9;

export type WeakHint = "split" | "rephrase";

/**
 * The line a weak single-query answer opens with: says the first rows are no
 * match and what to try next. It lands in the agent's context on every such
 * call, so it is one line. Only for a single `query`: a `queries` call is
 * already split and marks weak groups itself.
 */
export function weakHint(
  query: string,
  top: TopMatch | undefined,
): { kind: WeakHint; text: string } | undefined {
  if (!top?.weak) return undefined;
  const fit = `Weak match (${top.score.toFixed(2)}):`;
  if (describeQuery(query).query_words >= SPLIT_HINT_WORDS) {
    return {
      kind: "split",
      text: `${fit} no component fits this whole query. If it describes several scenes or effects, call search_components again with \`queries: [...]\`, one short scene per item (2–8 words).`,
    };
  }
  return {
    kind: "rephrase",
    text: `${fit} nothing fits closely. Name the effect in a few concrete words (what moves and how), or build this part in plain Remotion.`,
  };
}
