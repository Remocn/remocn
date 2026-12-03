import { beforeEach, describe, expect, mock, test } from "bun:test";

// The read counter is replaced at its module, so nothing reaches OpenPanel,
// and `after` runs its callback at once outside a Next request.
const mockRead = mock(
  (_read: { page: string; path: string; via: string; userAgent: string }) =>
    Promise.resolve(),
);
mock.module("server-only", () => ({}));
mock.module("@/lib/server/markdown-reads", () => ({
  trackMarkdownRead: mockRead,
}));
const nextServer = await import("next/server");
mock.module("next/server", () => ({
  ...nextServer,
  after: (callback: () => unknown) => callback(),
}));

const { agentFileResponse } = await import("./agent-files");

beforeEach(() => mockRead.mockClear());

const MARK = "page=%2Fllms.txt&path=%2Fllms.txt&via=url";

let renders = 0;
const llmsTxt = () => {
  renders++;
  return new Response("# Remocn", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};

function get(headers: Record<string, string> = {}) {
  return agentFileResponse(
    new Request("https://remocn.dev/llms.txt", { headers }),
    // Bodies are kept per process: a key no route uses keeps this one apart.
    "/test/llms.txt",
    llmsTxt,
  );
}

describe("agentFileResponse", () => {
  test("answers with validators and counts the read", async () => {
    const res = await get({
      "x-remocn-markdown-read": MARK,
      "user-agent": "llmref/1.0",
    });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("# Remocn");
    expect(res.headers.get("etag")).toMatch(/^"[\w-]{27}"$/);
    expect(res.headers.get("last-modified")).toBeTruthy();
    expect(res.headers.get("cache-control")).toBe(
      "public, max-age=3600, s-maxage=31536000",
    );
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(mockRead.mock.calls).toEqual([
      [
        {
          page: "/llms.txt",
          path: "/llms.txt",
          via: "url",
          userAgent: "llmref/1.0",
        },
      ],
    ]);
  });

  test("a current copy gets a 304 and is not counted", async () => {
    const first = await get();
    const etag = first.headers.get("etag") ?? "";
    const lastModified = first.headers.get("last-modified") ?? "";

    const byTag = await get({
      "if-none-match": etag,
      "x-remocn-markdown-read": MARK,
    });
    expect(byTag.status).toBe(304);
    expect(byTag.headers.get("etag")).toBe(etag);
    expect(await byTag.text()).toBe("");

    const byDate = await get({
      "if-modified-since": lastModified,
      "x-remocn-markdown-read": MARK,
    });
    expect(byDate.status).toBe(304);
    expect(mockRead).not.toHaveBeenCalled();
  });

  test("a stale copy gets the body and is counted", async () => {
    const res = await get({
      "if-none-match": '"stale"',
      "x-remocn-markdown-read": MARK,
    });
    expect(res.status).toBe(200);
    expect(mockRead).toHaveBeenCalledTimes(1);
  });

  test("a request the proxy didn't mark is not counted", async () => {
    await get();
    expect(mockRead).not.toHaveBeenCalled();
  });

  test("renders a body once and keeps it", async () => {
    const before = renders;
    await get();
    await get();
    expect(renders).toBe(before);
  });

  test("a 404 has no validators and is not kept", async () => {
    let calls = 0;
    const missing = () => {
      calls++;
      return new Response("not found", { status: 404 });
    };
    const request = () =>
      agentFileResponse(
        new Request("https://remocn.dev/docs/nope.md", {
          headers: { "if-none-match": "*" },
        }),
        "/test/docs/nope",
        missing,
      );
    const res = await request();
    expect(res.status).toBe(404);
    expect(res.headers.get("etag")).toBeNull();
    await request();
    expect(calls).toBe(2);
  });
});
