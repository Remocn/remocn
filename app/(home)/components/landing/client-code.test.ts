import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

// The home page plays its clips as video, so that it opens without the
// libraries they are made with. One static import in one client module puts a
// library back into everyone's first load; what needs it goes behind
// next/dynamic or import().
const LAZY_ONLY =
  /^(remotion|@remotion\/.+|motion(\/.+)?|zod|@base-ui\/.+|@paper-design\/.+|@\/lib\/previews|@\/registry\/.+)$/;

const ENTRIES = [
  "app/layout.tsx",
  "app/(home)/layout.tsx",
  "app/(home)/page.tsx",
];

const transpiler = new Bun.Transpiler({ loader: "tsx" });

function resolve(specifier: string, from: string) {
  const base = specifier.startsWith("@/")
    ? specifier.slice(2)
    : path.join(path.dirname(from), specifier);
  return [".tsx", ".ts", "/index.tsx", "/index.ts"]
    .map((ending) => base + ending)
    .find((file) => existsSync(file));
}

/** "file imports library" for every static import that reaches the browser. */
function heavyImports(entries: string[]) {
  const found: string[] = [];
  const seen = new Set<string>();
  const visit = (file: string, fromClient: boolean) => {
    const source = readFileSync(file, "utf8");
    const client = fromClient || /^\s*["']use client["']/.test(source);
    const key = `${file} ${client}`;
    if (seen.has(key)) return;
    seen.add(key);
    for (const { path: specifier, kind } of transpiler.scanImports(source)) {
      if (kind !== "import-statement") continue;
      if (client && LAZY_ONLY.test(specifier)) {
        found.push(`${file} imports ${specifier}`);
        continue;
      }
      const next = /^(\.|@\/)/.test(specifier) && resolve(specifier, file);
      if (next) visit(next, client);
    }
  };
  for (const entry of entries) visit(entry, false);
  return found;
}

test("the home page opens without the libraries its clips are made with", () => {
  expect(heavyImports(ENTRIES)).toEqual([]);
});
