export interface CleanupScope {
  readonly destroyed: boolean;
  add(cleanup: () => void): () => void;
  listen(target: EventTarget, type: string, listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions): () => void;
  destroy(): void;
}

/** A per-instance cleanup bag. No browser access occurs until listen is called. */
export function createCleanup(): CleanupScope {
  let destroyed = false;
  const cleanups = new Set<() => void>();
  const add = (cleanup: () => void): (() => void) => {
    let done = false;
    const once = () => {
      if (done) return;
      done = true;
      cleanups.delete(once);
      cleanup();
    };
    if (destroyed) once(); else cleanups.add(once);
    return once;
  };
  return {
    get destroyed() { return destroyed; },
    add,
    listen(target, type, listener, options) {
      if (destroyed) return () => {};
      target.addEventListener(type, listener, options);
      return add(() => target.removeEventListener(type, listener, options));
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      let firstError: unknown;
      let failed = false;
      for (const cleanup of [...cleanups].reverse()) {
        try { cleanup(); } catch (error) { if (!failed) firstError = error; failed = true; }
      }
      if (failed) throw firstError;
    },
  };
}
