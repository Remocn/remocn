import { markdownNotFound } from "@/lib/agent-docs";
import { corpusResponse } from "@/lib/llms-corpus";
import { agentFileResponse } from "@/lib/server/agent-files";
import { source } from "@/source";

export const dynamic = "force-dynamic";

// /llms-full/<section>.txt — one docs section as a single Markdown file, small
// enough to read in one request, unlike the whole corpus at /llms-full.txt.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  return agentFileResponse(request, `/llms-full/${file}`, () => {
    const section = file.replace(/\.txt$/, "");
    const pages = source.getPages().filter((page) => page.slugs[0] === section);
    if (!file.endsWith(".txt") || pages.length === 0) {
      return markdownNotFound(`/llms-full/${file}`);
    }
    return corpusResponse(pages);
  });
}
