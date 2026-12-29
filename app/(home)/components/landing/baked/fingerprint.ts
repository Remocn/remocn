import { createHash } from "node:crypto";
import { previewOf } from "../sections/hero/tiles/previews";
import { withoutGrain } from "./grain";
import { type ClipJob, clipNames, clipSpecs } from "./jobs";

/**
 * What a clip is filmed from: its job, and the size and default props of its
 * components. A file filmed from anything else is out of date.
 */
export function configHash(job: ClipJob): string {
  return createHash("sha256")
    .update(
      JSON.stringify([
        job,
        clipSpecs(job).map(withoutGrain),
        clipNames(job).map(previewOf),
      ]),
    )
    .digest("hex")
    .slice(0, 12);
}
