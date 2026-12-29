import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { type ClipJob, clipNames } from "./jobs";

const LANDING = "app/(home)/components/landing";

/** The landing's own code that puts components together into a clip. */
const DRAWN_BY: Record<ClipJob["kind"], string[]> = {
  card: ["sections/hero/tiles/clips.tsx"],
  remix: [
    "sections/hero/tiles/clips.tsx",
    "sections/whats-inside/type-remix.tsx",
  ],
  reel: ["sections/hero/tiles/clips.tsx", "sections/hero/tiles/video-tile.tsx"],
};

/**
 * The code a clip is drawn by, for scripts and tests. Libraries the components
 * share are left out: a change there would call for filming everything again.
 */
export function sourceHash(job: ClipJob): string {
  const files = DRAWN_BY[job.kind].map((file) => `${LANDING}/${file}`);
  for (const name of clipNames(job)) {
    const folder = `registry/remocn/${name}`;
    if (existsSync(folder)) {
      const scripts = readdirSync(folder).filter((file) =>
        /\.tsx?$/.test(file),
      );
      files.push(...scripts.sort().map((file) => `${folder}/${file}`));
    }
    const example = `components/docs/examples/${name}-example.tsx`;
    if (existsSync(example)) files.push(example);
  }
  const hash = createHash("sha256");
  for (const file of files) hash.update(readFileSync(file));
  return hash.digest("hex").slice(0, 12);
}
