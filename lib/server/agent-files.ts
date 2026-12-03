import "server-only";

import { statSync } from "node:fs";
import { join } from "node:path";
import { after } from "next/server";
import { decodeMarkdownRead, READ_HEADER } from "@/lib/agent-routing";
import { etagOf, isNotModified } from "@/lib/conditional-get";
import { trackMarkdownRead } from "@/lib/server/markdown-reads";

/**
 * The llms*.txt files and the Markdown copies of pages, answered with
 * validators. Monitors poll them every hour; with an ETag and Last-Modified
 * they get a 304 instead of megabytes, and a 304 is not counted as a read.
 *
 * The routes are dynamic, because a cached route never sees the request's
 * conditional headers. Each body is rendered once per server process and
 * kept, which is what the route cache did before.
 */

/** Clients may reuse a copy for an hour; shared caches keep it until a deploy. */
const CACHE_CONTROL = "public, max-age=3600, s-maxage=31536000";

/** When the running build was made: the files change only with a deploy. */
const BUILT_AT = (() => {
  try {
    return statSync(join(process.cwd(), ".next", "BUILD_ID")).mtime;
  } catch {
    return null;
  }
})();

type Validators = { etag: string; lastModified: string };

type Snapshot = {
  body: string;
  status: number;
  headers: Headers;
  /** Only a 200 has validators; a 404 is answered in full every time. */
  validators?: Validators;
};

const snapshots = new Map<string, Promise<Snapshot>>();

async function render(
  make: () => Response | Promise<Response>,
): Promise<Snapshot> {
  const response = await make();
  const body = await response.text();
  const headers = new Headers(response.headers);
  if (response.status !== 200) {
    return { body, status: response.status, headers };
  }
  const validators = {
    etag: etagOf(body),
    lastModified: (BUILT_AT ?? new Date()).toUTCString(),
  };
  headers.set("ETag", validators.etag);
  headers.set("Last-Modified", validators.lastModified);
  headers.set("Cache-Control", CACHE_CONTROL);
  return { body, status: 200, headers, validators };
}

/** Kept per process in production; dev renders every time to show edits. */
function snapshot(
  key: string,
  make: () => Response | Promise<Response>,
): Promise<Snapshot> {
  if (process.env.NODE_ENV === "development") return render(make);
  const kept = snapshots.get(key);
  if (kept) return kept;
  const pending = render(make);
  snapshots.set(key, pending);
  pending.then(
    (file) => {
      if (!file.validators) snapshots.delete(key);
    },
    () => snapshots.delete(key),
  );
  return pending;
}

/**
 * The answer for one agent file: 304 when the client's copy is current,
 * otherwise the body, counted as a `markdown_read` when proxy.ts marked the
 * request as a Markdown read. `key` names the file among the kept bodies.
 */
export async function agentFileResponse(
  request: Request,
  key: string,
  make: () => Response | Promise<Response>,
): Promise<Response> {
  const file = await snapshot(key, make);
  if (file.validators && isNotModified(request.headers, file.validators)) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: file.validators.etag,
        "Last-Modified": file.validators.lastModified,
        "Cache-Control": CACHE_CONTROL,
      },
    });
  }
  const read = decodeMarkdownRead(request.headers.get(READ_HEADER));
  if (read) {
    const userAgent = request.headers.get("user-agent") ?? "";
    after(() => trackMarkdownRead({ ...read, userAgent }));
  }
  return new Response(file.body, {
    status: file.status,
    headers: file.headers,
  });
}
