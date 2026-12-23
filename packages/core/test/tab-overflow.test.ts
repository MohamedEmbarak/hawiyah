import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { observeTabOverflow } from '../src/internal.js';
import { FakeResizeObserver, giveBox, report, stubObservers } from './fixtures/layout';

const ends: Array<() => void> = [];
beforeEach(() => { vi.useFakeTimers(); stubObservers(); });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.useRealTimers(); vi.unstubAllGlobals(); document.body.replaceChildren(); });

/** A bar of the given width with tabs of 100 pixels. */
function bar(width: number, count: number) {
  const element = document.createElement('div'); element.innerHTML = `<div role="tablist">${'<button role="tab">Tab</button>'.repeat(count)}</div>`; document.body.append(element);
  const box = { left: 0, top: 0, width, height: 44 }; giveBox(element, box); const tabs = [...element.querySelectorAll('button')]; for (const tab of tabs) giveBox(tab, { left: 0, top: 0, width: 100, height: 44 });
  const state = { enabled: true }; const seen: Array<readonly number[]> = [];
  const observer = observeTabOverflow(element, () => tabs, () => state.enabled, hidden => { seen.push(hidden); }); ends.push(observer.destroy);
  const measure = () => { vi.advanceTimersByTime(20); return observer.hidden; };
  return { state, seen, refresh: () => { observer.refresh(); return measure(); }, resize: (next: number) => { box.width = next; report(FakeResizeObserver, [element]); return measure(); } };
}

it('[TAB-OVERFLOW-01] keeps 72 pixels free for the button of the menu, and none while every tab fits', () => {
  const { seen, resize } = bar(300, 3); expect(seen).toEqual([[]]); expect(resize(298)).toEqual([2]); expect(resize(271)).toEqual([2]); expect(resize(270)).toEqual([1, 2]); expect(resize(60)).toEqual([1, 2]); expect(resize(300)).toEqual([]); expect(seen).toEqual([[], [2], [1, 2], []]);
});

it('[TAB-OVERFLOW-02] the row of a bar wider than 991 pixels scrolls: no tab stands in the menu', () => {
  const { resize } = bar(991, 12); expect(resize(991)).toEqual([9, 10, 11]); expect(resize(991.5)).toEqual([]); expect(resize(990)).toEqual([9, 10, 11]);
});

it('[TAB-OVERFLOW-03] asks at each measurement whether the menu may be used', () => {
  const { state, refresh } = bar(280, 3); expect(refresh()).toEqual([2]); state.enabled = false; expect(refresh()).toEqual([]); state.enabled = true; expect(refresh()).toEqual([2]);
});
