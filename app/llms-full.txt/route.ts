import { corpusResponse } from "@/lib/llms-corpus";
import { agentFileResponse } from "@/lib/server/agent-files";
import { source } from "@/source";

export const dynamic = "force-dynamic";

// llms-full.txt — every doc page concatenated as Markdown, for LLMs that want
// the entire corpus in one request. It runs to megabytes; llms.txt points
// agents at the per-section files in app/llms-full/[file] instead.
export function GET(request: Request) {
  return agentFileResponse(request, "/llms-full.txt", () =>
    corpusResponse(source.getPages()),
  );
}
