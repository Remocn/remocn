/** Starts a worker that draws on the page's canvases. Null where it can't. */
export function canvasWorker(start: () => Worker) {
  if (!("transferControlToOffscreen" in HTMLCanvasElement.prototype)) {
    return null;
  }
  try {
    return start();
  } catch {
    // Where a page isn't let to start one.
    return null;
  }
}
