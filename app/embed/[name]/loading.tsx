/**
 * Loading boundary for the embed route: the page awaits `params` and
 * `searchParams` before the player mounts, so show the player's centered
 * stage as a pulse block instead of a blank document meanwhile.
 */
export default function Loading() {
  return (
    <main
      className="flex min-h-dvh w-full items-center justify-center bg-background"
      aria-busy="true"
    >
      <span className="sr-only">Loading preview…</span>
      <div
        aria-hidden="true"
        className="aspect-video w-full max-w-3xl animate-pulse bg-muted"
      />
    </main>
  );
}
