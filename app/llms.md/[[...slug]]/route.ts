import { markdownNotFound } from "@/lib/agent-docs";
import { STATIC_AGENT_SOURCE, tagAgentLinks } from "@/lib/agent-links";
import { getLLMText } from "@/lib/get-llm-text";
import { agentFileResponse } from "@/lib/server/agent-files";
import { source } from "@/source";

export const dynamic = "force-dynamic";

// Serves the processed Markdown for a single doc page.
// Reached via the `/docs/:path*.md` rewrite in next.config.ts, so a request to
// `/docs/getting-started/introduction.md` returns raw Markdown for AI agents.
// Each page's Markdown is rendered on its first request and kept until the
// next deploy (lib/server/agent-files.ts).
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await params;
  const path = `/docs/${(slug ?? []).join("/")}`;
  return agentFileResponse(request, path, async () => {
    const page = source.getPage(slug);
    // An agent asked for Markdown, so the 404 is Markdown too.
    if (!page) return markdownNotFound(path);
    return new Response(
      tagAgentLinks(await getLLMText(page), STATIC_AGENT_SOURCE),
      {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          // A copy of the HTML page for agents; search should index the HTML.
          "X-Robots-Tag": "noindex",
        },
      },
    );
  });
}
