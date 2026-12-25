import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { previewMono } from "@/app/fonts/geist-mono";
import { agentLink } from "@/lib/agent-links";
import { getCatalog } from "@/lib/mcp/catalog";
import { componentPage } from "@/lib/mcp/format";
import { sitePreview } from "@/lib/previews/site-preview";
import { cn } from "@/lib/utils";
import { previewManifest } from "@/registry/__manifest__";
import { EmbedPlayer } from "./embed-player";
import { StandaloneLink } from "./standalone-link";

/**
 * Chrome-less player for one registry component, made to be iframed — the MCP
 * App view behind `preview_component` / `plan_video` loads it. Optional
 * `?props=<url-encoded JSON>` is merged over the component's demo defaults.
 * Opened in a tab of its own, it links on to the docs page. The link carries
 * neither the props nor a referrer: the docs page is tracked, the props are not.
 */

/** `utm_source` of the link from a standalone embed page; the calling agent is not known here. */
const EMBED_AGENT_SOURCE = "embed";

export const metadata: Metadata = {
  title: "Embed",
  robots: { index: false, follow: false },
};

const MAX_PROPS_JSON = 4000;

function parseProps(
  raw: string | string[] | undefined,
): Record<string, unknown> {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || value.length > MAX_PROPS_JSON) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export default async function EmbedPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { name } = await params;
  // `name` comes from the URL: `constructor` or `toString` must 404, not
  // resolve to an Object.prototype member.
  const entry = Object.hasOwn(previewManifest, name)
    ? sitePreview(name)
    : undefined;
  if (!entry) notFound();
  const props = parseProps((await searchParams).props);
  const record = getCatalog().byName.get(name);

  return (
    <main
      className={cn(
        "flex min-h-dvh w-full items-center justify-center bg-background",
        previewMono.variable,
      )}
    >
      <EmbedPlayer
        name={name}
        inputProps={{ ...entry.defaults, ...props }}
        durationInFrames={entry.durationInFrames}
        fps={entry.fps}
        compositionWidth={entry.compositionWidth}
        compositionHeight={entry.compositionHeight}
        previewBackdrop={entry.previewBackdrop}
      />
      {record && (
        <StandaloneLink
          href={agentLink(componentPage(record), EMBED_AGENT_SOURCE)}
        />
      )}
    </main>
  );
}
