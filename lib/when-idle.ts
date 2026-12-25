/** Runs `run` when the browser has a moment. Returns what calls it off. */
export function whenIdle(run: () => void) {
  // Safari has no requestIdleCallback.
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(run, { timeout: 3000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(run, 500);
  return () => clearTimeout(id);
}

/** The same, once everything the page opened with is there. */
export function whenLoaded(run: () => void) {
  if (document.readyState === "complete") return whenIdle(run);
  let cancel = () => {};
  const onLoad = () => {
    cancel = whenIdle(run);
  };
  window.addEventListener("load", onLoad, { once: true });
  return () => {
    window.removeEventListener("load", onLoad);
    cancel();
  };
}
