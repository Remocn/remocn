const LEGACY_KEYS: Record<string, string[]> = {
  "character-blur-cycle": ["delay", "stagger", "reveal", "hold", "exit"],
  "soft-blue-background": ["delay", "entrance", "hold", "exit"],
  "logo-focus-cycle": ["delay", "entrance", "hold", "exit"],
  "soft-focus-dissolve": ["duration"],
  "white-zoom-dissolve": ["duration"],
};
/** Preserve previously shared second-based links while exposing explicit frame props. */
export function migrateMotionFrameQuery(url: URL): boolean {
  const slug = url.pathname.split("/").at(-1) ?? "";
  const keys = LEGACY_KEYS[slug];
  if (!keys) return false;
  const prefix = slug.replaceAll("-", "_");
  let changed = false;
  for (const key of keys) {
    const old = `${prefix}_${key}`;
    const raw = url.searchParams.get(old);
    if (raw === null) continue;
    const next = `${prefix}_${key === "duration" ? "transitionFrames" : `${key}Frames`}`;
    const value = Number(raw);
    if (Number.isFinite(value) && value >= 0 && !url.searchParams.has(next))
      url.searchParams.set(next, String(Number((value * 30).toFixed(8))));
    url.searchParams.delete(old);
    changed = true;
  }
  return changed;
}
