import { COMPONENT_COUNT, TRANSITION_PRESENTATIONS } from "@/config/site";
import { buildLlmsTxt } from "@/lib/agent-docs";
import { docsIndexPages } from "@/lib/docs-index";
import { agentFileResponse } from "@/lib/server/agent-files";

export const dynamic = "force-dynamic";

// llms.txt — curated index of the docs for LLMs (https://llmstxt.org).
// Each entry links to the page's raw Markdown (`*.md`) served by app/llms.md.
export function GET(request: Request) {
  return agentFileResponse(
    request,
    "/llms.txt",
    () =>
      new Response(
        buildLlmsTxt(docsIndexPages(), {
          components: COMPONENT_COUNT,
          transitionPresentations: TRANSITION_PRESENTATIONS,
        }),
        {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            // Agents fetch it by URL; in search it would compete with the docs.
            "X-Robots-Tag": "noindex",
          },
        },
      ),
  );
}
