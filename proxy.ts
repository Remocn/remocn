import { type NextRequest, NextResponse } from "next/server";
import { isHiddenLibraryPath } from "@/config/personal-library";
import { negotiate, notAcceptableBody } from "@/lib/accept";
import {
  DOCS_HOME,
  encodeMarkdownRead,
  FETCHER_USER_AGENT,
  type MarkdownRead,
  markdownLinkFor,
  markdownPathFor,
  markdownUrlPage,
  READ_HEADER,
  VARIANT_HEADER,
} from "@/lib/agent-routing";
import { migrateMotionFrameQuery } from "@/lib/motion-frame-query";

const VARY = "Accept, User-Agent";

/**
 * Markdown for agents at the same URLs people use. The home page and docs
 * pages negotiate on Accept (q-values included) and answer with Markdown,
 * HTML or 406. Elsewhere the negotiated variant is passed on as a request
 * header, so a 404 comes back as Markdown to a client that asked for it (see
 * the fallback rewrite in lib/agent-routing.ts).
 *
 * Every Markdown read is marked here, whichever way it came (`READ_HEADER`).
 * The route counts it (`markdown_read`) when it answers with the body, so a
 * 304 to a monitor's conditional request is not a read.
 */
export function proxy(request: NextRequest) {
  const migrated = request.nextUrl.clone();
  if (migrateMotionFrameQuery(migrated))
    return NextResponse.redirect(migrated, 307);
  if (isHiddenLibraryPath(request.nextUrl.pathname)) {
    return NextResponse.redirect(new URL("/components", request.url), 307);
  }

  // Only reads negotiate. Server Actions POST with their own Accept.
  if (request.method !== "GET" && request.method !== "HEAD") {
    return NextResponse.next();
  }

  const accept = request.headers.get("accept");
  const userAgent = request.headers.get("user-agent") ?? "";
  const variant = negotiate(accept, {
    preferMarkdown: FETCHER_USER_AGENT.test(userAgent),
  });
  const { pathname } = request.nextUrl;
  const markdownPath = markdownPathFor(pathname);

  if (!markdownPath) {
    const page = markdownUrlPage(pathname);
    return NextResponse.next({
      request: {
        headers: tagRequest(
          request,
          variant,
          page ? { page, path: pathname, via: "url" } : null,
        ),
      },
    });
  }

  if (variant === "none") {
    return new NextResponse(notAcceptableBody(accept ?? ""), {
      status: 406,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        Vary: VARY,
      },
    });
  }

  if (variant === "markdown") {
    const read: MarkdownRead = {
      page: pathname.replace(/(.)\/+$/, "$1"),
      path: pathname,
      // Markdown without the fetcher preference means the Accept header chose it.
      via: negotiate(accept) === "markdown" ? "accept" : "user_agent",
    };
    const response = NextResponse.rewrite(new URL(markdownPath, request.url), {
      request: { headers: tagRequest(request, variant, read) },
    });
    response.headers.set("Vary", VARY);
    return response;
  }

  // `/docs` has no HTML page; people land on the introduction.
  const response =
    pathname === "/docs"
      ? NextResponse.redirect(new URL(DOCS_HOME, request.url), 308)
      : NextResponse.next();
  response.headers.set("Vary", VARY);
  const link = markdownLinkFor(pathname);
  if (link) response.headers.set("Link", link);
  return response;
}

/**
 * Pass the variant and the read to count on, dropping any value the client
 * sent itself.
 */
function tagRequest(
  request: NextRequest,
  variant: string,
  read: MarkdownRead | null,
) {
  const headers = new Headers(request.headers);
  if (variant === "markdown") headers.set(VARIANT_HEADER, "markdown");
  else headers.delete(VARIANT_HEADER);
  if (read) headers.set(READ_HEADER, encodeMarkdownRead(read));
  else headers.delete(READ_HEADER);
  return headers;
}

export const config = {
  matcher: [
    // Everything but build assets, the preview bundle, the JSON API, MCP,
    // registry and images.
    "/((?!_next/|_previews/|api/|mcp|r/|og/|embed/|favicon\\.ico).*)",
  ],
};
