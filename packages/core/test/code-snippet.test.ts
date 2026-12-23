import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { codeLines, foldedLines, observeCodeArea } from '../src/internal.js';
import type { CodeArea } from '../src/internal.js';
import { countListeners, FakeResizeObserver, report, stubObservers, watched } from './fixtures/layout';

beforeEach(() => { vi.useFakeTimers(); stubObservers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren(); });

it('[CODE-03] the lines are the whole code when they are joined, and a break at the end starts none', () => {
  expect(codeLines('one\ntwo')).toEqual(['one\n', 'two']); expect(codeLines('one\r\n\r\ntwo\r\n')).toEqual(['one\n', '\n', 'two\n']); expect(codeLines('\n')).toEqual(['\n']);
  for (const empty of ['', null, undefined]) expect(codeLines(empty)).toEqual([]);
});

it('[CODE-04] a block is folded only when it has more lines than are to show', () => {
  expect([foldedLines(9, 4), foldedLines(4, 4), foldedLines(9, undefined), foldedLines(9, 0), foldedLines(9, Number.NaN), foldedLines(9, 2.9)]).toEqual([4, undefined, undefined, undefined, undefined, 2]);
});

it('[CODE-06] a listing is a stop for Tab while it scrolls in one of the two directions or has the focus', () => {
  document.body.innerHTML = '<pre tabindex="0"></pre>'; const area = document.querySelector('pre')!, left = countListeners(), seen: CodeArea[] = [];
  const size = (values: Record<string, number>) => { for (const [name, value] of Object.entries(values)) Object.defineProperty(area, name, { configurable: true, value }); report(FakeResizeObserver, [area]); vi.advanceTimersByTime(20); };
  size({ clientWidth: 300, scrollWidth: 300, clientHeight: 100, scrollHeight: 100 });
  const end = observeCodeArea(area, state => seen.push(state)); size({ scrollHeight: 400 }); size({ scrollWidth: 900 }); size({ scrollHeight: 100 });
  // Nothing changes for an adapter as long as the listing in use keeps its stop.
  area.focus(); size({ scrollWidth: 300 }); area.blur();
  expect(seen).toEqual([{ overflow: 'none', tabStop: false }, { overflow: 'none', tabStop: true }, { overflow: 'end', tabStop: true }, { overflow: 'none', tabStop: true }, { overflow: 'none', tabStop: false }]);
  end(); size({ scrollWidth: 900 }); expect(seen).toHaveLength(5); expect(watched()).toBe(0); expect(left()).toEqual([]);
});
