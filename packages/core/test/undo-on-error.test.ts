// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { createCleanup, undoOnError } from '../src/internal.js';

const mistake = new Error('The markup has a mistake.');

it('[UNDO-ERROR-01] destroys the scopes of a factory that throws, the last one first, and passes its error on', () => {
  const order: string[] = [];
  expect(() => undoOnError(() => {
    const outer = createCleanup(); outer.add(() => order.push('outer'));
    const inner = createCleanup(); inner.add(() => { order.push('inner'); throw new Error('An error of the cleanup.'); });
    throw mistake;
  })).toThrow(mistake);
  expect(order).toEqual(['inner', 'outer']);
});

it('[UNDO-ERROR-02] leaves the scopes of a factory that returns, and those that were opened before or after', () => {
  const cleanup = vi.fn(), before = createCleanup(), scope = undoOnError(() => { const own = createCleanup(); own.add(cleanup); return own; }), after = createCleanup();
  before.add(cleanup); after.add(cleanup);
  expect(() => undoOnError(() => { throw mistake; })).toThrow(mistake);
  expect(cleanup).not.toHaveBeenCalled();
  expect([before.destroyed, scope.destroyed, after.destroyed]).toEqual([false, false, false]);
});

it('[UNDO-ERROR-03] a factory inside another: its scopes end when the outer one throws later, and once when it throws itself', () => {
  const inner = vi.fn(), failed = vi.fn();
  expect(() => undoOnError(() => {
    undoOnError(() => createCleanup().add(inner));
    try { undoOnError(() => { createCleanup().add(failed); throw new Error('Handled.'); }); } catch { expect(failed).toHaveBeenCalledTimes(1); }
    throw mistake;
  })).toThrow(mistake);
  expect(inner).toHaveBeenCalledTimes(1);
  expect(failed).toHaveBeenCalledTimes(1);
});
