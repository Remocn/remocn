/**
 * Validators for the files agents poll (llms*.txt and the Markdown copies of
 * pages): an ETag from the body's hash and a Last-Modified date, and whether a
 * conditional request already holds the current body (RFC 9110, 13.1).
 */

import { createHash } from "node:crypto";

/** A strong ETag: the same body under any deploy gives the same tag. */
export function etagOf(body: string): string {
  const hash = createHash("sha256").update(body).digest("base64url");
  return `"${hash.slice(0, 27)}"`;
}

/**
 * True when the client's copy is current and the answer is 304. If-None-Match
 * wins when both are sent; the weak comparison is used, as for GET and HEAD.
 */
export function isNotModified(
  request: Headers,
  validators: { etag: string; lastModified: string },
): boolean {
  const ifNoneMatch = request.get("if-none-match");
  if (ifNoneMatch !== null) {
    return ifNoneMatch.split(",").some((tag) => {
      const value = tag.trim();
      return value === "*" || value.replace(/^W\//, "") === validators.etag;
    });
  }
  const since = Date.parse(request.get("if-modified-since") ?? "");
  return !Number.isNaN(since) && Date.parse(validators.lastModified) <= since;
}
