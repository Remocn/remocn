import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { shaderMeshGradientDuskPreset } from "@/registry/remocn/shader-mesh-gradient-dusk";
import { previewOf } from "../sections/hero/tiles/previews";
import { SAVED_BENTO } from "../sections/whats-inside/bento-clips";
import saved from "./clips.json";
import { configHash } from "./fingerprint";
import { FILM_GRAIN, PAPER_SCENE, SMOOTH_PAPER } from "./grain";
import { type BakedClips, CLIP_JOBS } from "./jobs";
import { shaderOf } from "./shaders";
import { sourceHash } from "./sources";

const clips: BakedClips = saved;
const component = (name: string) =>
  readFileSync(`registry/remocn/${name}/index.tsx`, "utf8");

test("the clips are filmed from the current configs", () => {
  const stale = CLIP_JOBS.filter(
    (job) => clips[job.id]?.config !== configHash(job),
  ).map(({ id }) => id);
  // `bun run landing:clips` films them again. Until then the page plays these
  // live, with all the JavaScript and work the videos are there to avoid.
  expect(stale).toEqual([]);
});

test("the folder holds the files of the manifest and nothing else", () => {
  const listed = CLIP_JOBS.flatMap(({ id }) =>
    (clips[id]?.files ?? []).flatMap(({ av1, h264 }) => [av1, h264]),
  );
  expect(readdirSync("public/landing/clips").sort()).toEqual(listed.sort());
  expect(Object.keys(clips)).toEqual(CLIP_JOBS.map(({ id }) => id));
});

test("a clip whose components changed is only a warning", () => {
  for (const job of CLIP_JOBS) {
    if (clips[job.id]?.source === sourceHash(job)) continue;
    const message = `The landing clip ${job.id} was filmed from older code: see it with \`bun run landing:clips --check\`, film it again with \`bun run landing:clips\`.`;
    console.warn(
      process.env.GITHUB_ACTIONS ? `::warning::${message}` : message,
    );
  }
});

test.each(Object.entries(FILM_GRAIN))("%s keeps its grain", (name, grain) => {
  const source = component(name);
  const numbers = (pattern: RegExp) =>
    new Set(Array.from(source.matchAll(pattern), ([, value]) => Number(value)));
  expect(numbers(/ seed=\{(\d+)\}/g)).toEqual(new Set([grain.seed]));
  expect(numbers(/baseFrequency="([\d.]+)"/g)).toEqual(
    new Set([grain.frequency]),
  );
  expect(numbers(/\bgrain(?:: | opacity=\{)([\d.]+)/gi)).toEqual(
    new Set([grain.dark, grain.light]),
  );
});

test("the product scene keeps its paper", () => {
  const source = component(PAPER_SCENE).replace(/\s+/g, " ");
  const { colors, background } = SMOOTH_PAPER;
  expect(source).toContain(
    `colors: ${JSON.stringify(colors).replaceAll(",", ", ")}, background: "${background}",`,
  );
});

test("the backgrounds tile is drawn with the registry's preset", () => {
  const { backgrounds } = SAVED_BENTO;
  expect({
    ...shaderOf(backgrounds)?.props,
    ...previewOf(backgrounds.name).defaults,
  }).toMatchObject(shaderMeshGradientDuskPreset);
});
