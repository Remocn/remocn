import type { ComponentRecord } from "@/lib/mcp/search";

/**
 * Maximal marginal relevance for the docs search: a long or weak query
 * ("end card with logo, lower third, screen recording in a window frame")
 * sits close to many components, and the plain ranking fills the first
 * screen with near neighbours of one of them. MMR picks each next result for
 * fitting the query while differing from what is already picked, so the
 * results cover the query's different topics. Nothing is split or guessed:
 * it only reorders the components the hybrid ranking already found.
 *
 * Pure: the vectors come in through `vectorOf`, from `lib/search/semantic.ts`
 * on the server and from the index file in the eval.
 */

/** Components the reordering picks from: the hybrid ranking's top. */
export const MMR_POOL = 30;

/**
 * Weight of fitting the query against differing from the picked results;
 * 1 is the plain ranking. Measured on `evals/search/golden.json`
 * (`bun run search:eval -- --lambda 0.3,0.5,0.7,0.85,1`): 0.5 and 0.7 cover
 * the most scenes of the briefs, and 0.5 already pushes single needs past
 * the top 10.
 */
export const MMR_LAMBDA = 0.7;

export type VectorOf = (name: string) => Float32Array | undefined;

function dot(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

/** Scales values to 0..1 within their own spread; e5 cosines sit in a narrow band. */
function spread(values: number[]): (value: number) => number {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return max > min ? (value) => (value - min) / (max - min) : () => 0;
}

/**
 * `ranked` reordered by MMR, `limit` long. Fit is the place in the hybrid
 * ranking, likeness the cosine between the components' own vectors, both
 * scaled to their spread within the pool. The first result stays the
 * ranking's first, so the best match never moves; components without a
 * vector follow the reordered ones in ranking order.
 */
export function diversify(
  ranked: ComponentRecord[],
  vectorOf: VectorOf,
  limit: number,
  lambda = MMR_LAMBDA,
): ComponentRecord[] {
  const pool = ranked.slice(0, MMR_POOL);
  const withVector = pool.filter((record) => vectorOf(record.name));
  if (withVector.length < 3 || limit < 2 || withVector[0] !== ranked[0])
    return ranked.slice(0, limit);

  // Fit is the hybrid rank, not the cosine: the ranking already weighs the
  // words against the meaning, and at `lambda` 1 the order stays its own.
  const fits = withVector.map((_, i) => withVector.length - i);
  const fit = spread(fits);
  const vectors = withVector.map(
    (record) => vectorOf(record.name) as Float32Array,
  );
  const pairs: number[] = [];
  const similarity = vectors.map((a, i) =>
    vectors.map((b, j) => {
      const value = i === j ? 1 : dot(a, b);
      if (i < j) pairs.push(value);
      return value;
    }),
  );
  const alike = spread(pairs);

  const picked = [0];
  const left = new Set(withVector.map((_, i) => i).slice(1));
  while (picked.length < Math.min(limit, withVector.length)) {
    let best = -1;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const i of left) {
      const nearest = Math.max(...picked.map((j) => alike(similarity[i][j])));
      const score = lambda * fit(fits[i]) - (1 - lambda) * nearest;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    picked.push(best);
    left.delete(best);
  }

  const chosen = picked.map((i) => withVector[i]);
  const names = new Set(chosen.map((record) => record.name));
  const rest = ranked.filter((record) => !names.has(record.name));
  return [...chosen, ...rest].slice(0, limit);
}
