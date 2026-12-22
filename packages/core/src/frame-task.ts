export interface FrameTask { request(): void; cancel(): void }

/** Runs `task` in the next animation frame, once, however often it is asked for until then. */
export function createFrameTask(view: Window, task: () => void): FrameTask {
  let frame: number | undefined;
  return {
    request() { frame ??= view.requestAnimationFrame(() => { frame = undefined; task(); }); },
    cancel() { if (frame !== undefined) view.cancelAnimationFrame(frame); frame = undefined; },
  };
}
