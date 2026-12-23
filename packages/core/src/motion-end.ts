/**
 * Calls `done` when the movements of `element` itself and of its backdrop have ended, or in the next microtask when there are
 * none. What moves inside the element, for example a spinner, does not count, and neither does a movement without an end. The
 * returned function ends the waiting.
 */
export function afterMotion(element: HTMLElement, done: () => void): () => void {
  let waiting = true;
  const finish = () => { if (waiting) { waiting = false; done(); } };
  const all = typeof element.getAnimations === 'function' ? element.getAnimations({ subtree: true }) : [];
  const own = all.filter(({ effect }) => (effect as KeyframeEffect | null)?.target === element && effect!.getComputedTiming().endTime !== Infinity);
  // A movement that is broken off, because the element goes away or turns back, is over as well.
  if (own.length) void Promise.allSettled(own.map(({ finished }) => finished)).then(finish);
  else void Promise.resolve().then(finish);
  return () => { waiting = false; };
}
