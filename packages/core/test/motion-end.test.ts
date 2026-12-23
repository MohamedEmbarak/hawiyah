import { afterEach, describe, expect, it, vi } from 'vitest';
import { afterMotion } from '../src/internal.js';

const settled = () => new Promise(resolve => setTimeout(resolve));
/** An animation as the browser gives it, which a test can end. */
function movement(target: Element, endTime: number = 200) {
  let finish!: () => void; let cancel!: () => void;
  const finished = new Promise<void>((resolve, reject) => { finish = resolve; cancel = () => reject(new DOMException('Aborted', 'AbortError')); });
  return { animation: { effect: { target, getComputedTiming: () => ({ endTime }) }, finished }, finish, cancel };
}
function withMotion(...animations: object[]) { const element = document.createElement('div'); element.getAnimations = (() => animations) as never; return element; }

describe('afterMotion', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  it('[MOTION-END-01] calls in the next microtask when nothing moves, and where the browser knows no animations', async () => {
    for (const element of [withMotion(), Object.assign(document.createElement('div'), { getAnimations: undefined })]) { const done = vi.fn(); afterMotion(element as HTMLElement, done); expect(done).not.toHaveBeenCalled(); await Promise.resolve(); expect(done).toHaveBeenCalledTimes(1); }
  });
  it('[MOTION-END-02] waits for every movement of the element, also for one that is broken off', async () => {
    const own = document.createElement('div'), first = movement(own), second = movement(own); own.getAnimations = (() => [first.animation, second.animation]) as never; const done = vi.fn(); afterMotion(own, done);
    await settled(); expect(done).not.toHaveBeenCalled(); first.finish(); await settled(); expect(done).not.toHaveBeenCalled(); second.cancel(); await settled(); expect(done).toHaveBeenCalledTimes(1);
  });
  it('[MOTION-END-03] does not wait for what moves inside, nor for a movement without an end', async () => {
    const own = document.createElement('div'); own.getAnimations = (() => [movement(document.createElement('span')).animation, movement(own, Infinity).animation]) as never; const done = vi.fn(); afterMotion(own, done); await settled(); expect(done).toHaveBeenCalledTimes(1);
  });
  it('[MOTION-END-04] says nothing after it was ended', async () => {
    const done = vi.fn(); afterMotion(withMotion(), done)(); const own = document.createElement('div'), one = movement(own); own.getAnimations = (() => [one.animation]) as never; const stop = afterMotion(own, done); stop(); one.finish(); await settled(); expect(done).not.toHaveBeenCalled();
  });
});
