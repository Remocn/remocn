import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import saved from "../baked/clips.json";
import { type BakedClips, CLIP_JOBS } from "../baked/jobs";
import { readFilm } from "./film-reader";

const clips: BakedClips = saved;

const films = CLIP_JOBS.flatMap(({ id, durationInFrames }) =>
  clips[id].files.map(({ h264 }) => ({ name: h264, durationInFrames })),
);

test.each(films)("$name is read to the end", ({ name, durationInFrames }) => {
  const bytes = readFileSync(`public/landing/clips/${name}`);
  const file = new Uint8Array(bytes).buffer;
  const { config, frames, length } = readFilm(file);

  expect(config.codec).toMatch(/^avc1\.[0-9a-f]{6}$/);
  expect(length).toBeCloseTo(durationInFrames / 30, 6);
  expect(frames[0]).toMatchObject({ time: 0, key: true });
  let last = frames[0];
  for (const frame of frames.slice(1)) {
    expect(frame.offset).toBe(last.offset + last.size);
    expect(frame.time).toBeGreaterThan(last.time);
    last = frame;
  }
  // They fill the file from the head of their box to its end, so the sizes
  // were read right and there are no others.
  const start = bytes.indexOf("mdat", 0, "latin1") + 4;
  expect(frames[0].offset).toBe(start);
  expect(last.offset + last.size).toBe(bytes.length);
});

test("something else than a film is refused", () => {
  const page = new TextEncoder().encode("<!doctype html><title>404</title>");
  expect(() => readFilm(page.buffer)).toThrow();
});
