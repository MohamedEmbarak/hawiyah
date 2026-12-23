export interface CleanupScope {
  readonly destroyed: boolean;
  add(cleanup: () => void): () => void;
  listen(target: EventTarget, type: string, listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions): () => void;
  destroy(): void;
}

/** The scopes opened while undoOnError() runs a factory. */
let opened: CleanupScope[] | undefined;

/** Runs a factory. When it throws, every scope that it has opened is destroyed first, so what it had already changed is
 * as it was. The error is passed on. */
export function undoOnError<T>(create: () => T): T {
  const outer = opened;
  const scopes: CleanupScope[] = opened = [];
  try {
    const created = create();
    outer?.push(...scopes);
    return created;
  } catch (error) {
    // The error of the factory is the one to report, not one that follows from it.
    for (const scope of scopes.reverse()) try { scope.destroy(); } catch { continue; }
    throw error;
  } finally { opened = outer; }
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
  const scope: CleanupScope = {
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
  opened?.push(scope);
  return scope;
}
