"use client";

import { CLIP_JOBS } from "../baked/jobs";
import { TypeRemix } from "../sections/whats-inside/type-remix";
import { CatalogCard } from "./catalog-card";

/** Plays a clip with Remotion, when there is no video of it to play. */
export default function LiveClip({
  id,
  active,
}: {
  id: string;
  active?: boolean;
}) {
  const job = CLIP_JOBS.find((item) => item.id === id);
  if (job?.kind === "card") {
    return <CatalogCard spec={job.spec} active={active} />;
  }
  return job?.kind === "remix" ? <TypeRemix specs={job.specs} /> : null;
}
