import { COMPONENT_COUNT, TRANSITION_PRESENTATIONS } from "@/config/site";
import { buildLlmsTxt, MARKDOWN_CONTENT_TYPE } from "@/lib/agent-docs";
import { docsIndexPages } from "@/lib/docs-index";
import { agentFileResponse } from "@/lib/server/agent-files";

export const dynamic = "force-dynamic";

// The home page (and `/docs`) as Markdown: the llms.txt index, served as
// text/markdown. Agents reach it at `/` through the rewrites in next.config.ts;
// `Vary: Accept, User-Agent` is set there for the URLs that negotiate.
export function GET(request: Request) {
  return agentFileResponse(
    request,
    "/index.md",
    () =>
      new Response(
        buildLlmsTxt(docsIndexPages(), {
          components: COMPONENT_COUNT,
          transitionPresentations: TRANSITION_PRESENTATIONS,
        }),
        {
          headers: {
            "Content-Type": MARKDOWN_CONTENT_TYPE,
            // A copy of the HTML home page for agents; search should index the HTML.
            "X-Robots-Tag": "noindex",
          },
        },
      ),
  );
}
