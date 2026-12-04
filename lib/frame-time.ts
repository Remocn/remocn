/** All author-facing times use a 30 fps reference, independent of output fps. */
export const REFERENCE_FPS = 30;
export const toReferenceFrames = (frame: number, fps: number) =>
  (frame * REFERENCE_FPS) / fps;
export const toOutputFrames = (frame: number, fps: number) =>
  Math.round((frame * fps) / REFERENCE_FPS);
export function formatFrame(frame: number): string {
  return `${Number(Math.max(0, frame).toFixed(2))}f`;
}
export type FrameMark = {
  at: number;
  label?: string;
  phone?: boolean;
  desktop?: boolean;
};
export function frameRulerMarks(duration: number): FrameMark[] {
  if (duration <= 0) return [];
  const step =
    [30, 60, 150, 300, 450, 900, 1800].find((s) => duration / s <= 6) ?? 1800;
  const marks: FrameMark[] = [];
  for (let t = 0; t < duration - step * 0.4; t += step)
    marks.push({ at: t, label: formatFrame(t) });
  marks.push({ at: duration, label: formatFrame(duration) });
  for (let t = 0; t + step <= duration; t += step)
    marks.push(
      { at: t + step / 3, desktop: true },
      { at: t + (step * 2) / 3, desktop: true },
      { at: t + step / 2, phone: true },
    );
  return marks;
}
