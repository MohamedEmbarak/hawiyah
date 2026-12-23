import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { observeOverflow, type OverflowEdges, type OverflowOptions } from '../src/index.js';
import { observeItemOverflow, revealInline } from '../src/internal.js';
import { getItemOverflow } from '../src/overflow.js';
import { countListeners, FakeObserver, FakeResizeObserver, giveBox, rect, report, stubObservers, watched } from './fixtures/layout';

let ends: Array<() => void> = []; const frame = () => vi.advanceTimersByTime(20);
beforeEach(() => { vi.useFakeTimers(); stubObservers(); });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren(); });
const size = (element: Element, properties: Record<string, number>) => { for (const [name, value] of Object.entries(properties)) Object.defineProperty(element, name, { configurable: true, writable: true, value }); };
const add = (markup: string) => { const holder = document.createElement('div'); holder.innerHTML = markup; document.body.append(holder); return holder.firstElementChild as HTMLElement; };

describe('observeOverflow', () => {
  function area(properties: Record<string, number>, options: OverflowOptions = {}, markup = '<div><table><thead><tr><th>Name</th></tr></thead></table></div>') {
    const element = add(markup); size(element, { clientWidth: 300, clientHeight: 200, scrollWidth: 300, scrollHeight: 200, scrollLeft: 0, scrollTop: 0, ...properties }); const seen: OverflowEdges[] = [];
    const observer = observeOverflow(element, { onChange: edges => seen.push(edges), ...options }); ends.push(observer.destroy); return { element, seen, observer };
  }
  const scrollTo = (element: HTMLElement, properties: Record<string, number>) => { size(element, properties); element.dispatchEvent(new Event('scroll')); frame(); };
  it('[OVERFLOW-01] says which edges hide something, at once and then when that changes', () => {
    const { element, seen } = area({ scrollWidth: 800 }); expect(seen).toEqual(['end']); scrollTo(element, { scrollLeft: 200 }); scrollTo(element, { scrollLeft: 220 }); scrollTo(element, { scrollLeft: 500 }); expect(seen).toEqual(['end', 'both', 'start']);
    size(element, { scrollWidth: 300, scrollLeft: 0 }); report(FakeResizeObserver, [element]); frame(); expect(seen).toEqual(['end', 'both', 'start', 'none']); expect(area({}).seen).toEqual(['none']);
  });
  it('[OVERFLOW-01] counts from the edge at which the text starts, so from right to left the position is negative', () => { const { element, seen } = area({ scrollWidth: 800 }); scrollTo(element, { scrollLeft: -200 }); scrollTo(element, { scrollLeft: -500 }); expect(seen).toEqual(['end', 'both', 'start']); });
  it('[OVERFLOW-01] looks up and down with the axis block', () => { const { element, seen } = area({ scrollHeight: 900, scrollWidth: 800 }, { axis: 'block' }); scrollTo(element, { scrollTop: 100 }); scrollTo(element, { scrollTop: 700 }); expect(seen).toEqual(['end', 'both', 'start']); expect(element.hasAttribute('style')).toBe(false); });
  it('[OVERFLOW-01] a pixel of rounding hides nothing', () => { expect(area({ scrollWidth: 301 }).seen).toEqual(['none']); const { element, seen } = area({ scrollWidth: 800 }); scrollTo(element, { scrollLeft: 1 }); expect(seen).toEqual(['end']); scrollTo(element, { scrollLeft: 499.4 }); expect(seen).toEqual(['end', 'start']); });
  it('[OVERFLOW-02] writes the width of the visible part and the height of the table header', () => {
    const { element, observer } = area({ scrollWidth: 800 }); expect(element.style.getPropertyValue('--hw-table-visible-size')).toBe('300px'); giveBox(element.querySelector('thead')!, { left: 0, top: 0, width: 800, height: 44.5 }); size(element, { clientWidth: 280 }); report(FakeResizeObserver, [element]); frame(); expect(element.getAttribute('style')).toBe('--hw-table-visible-size: 280px; --hw-table-header-size: 44.5px;');
    observer.destroy(); expect(element.hasAttribute('style')).toBe(false); const list = area({}, {}, '<div><ul></ul></div>'); expect(list.element.getAttribute('style')).toBe('--hw-table-visible-size: 300px;');
  });
  it('[OVERFLOW-02] watches its content, also what comes later', async () => {
    const { element, seen } = area({ clientWidth: 0 }); expect(seen).toEqual([]); size(element, { clientWidth: 300, scrollWidth: 600 }); report(FakeResizeObserver, [element.firstElementChild!]); frame(); expect(seen).toEqual(['end']);
    const table = document.createElement('table'); element.replaceChildren(table); size(element, { scrollWidth: 300 }); await Promise.resolve(); frame(); expect(seen).toEqual(['end', 'none']); size(element, { scrollWidth: 900 }); report(FakeResizeObserver, [table]); frame(); expect(seen).toEqual(['end', 'none', 'end']);
  });
  it('[OVERFLOW-02] measures once per frame, and again on request', () => {
    const { element, seen, observer } = area({}); let reads = 0; Object.defineProperty(element, 'scrollWidth', { configurable: true, get: () => { reads += 1; return 800; } }); element.dispatchEvent(new Event('scroll')); element.dispatchEvent(new Event('scroll')); observer.refresh(); expect(reads).toBe(0); frame(); expect(reads).toBe(1); expect(seen).toEqual(['none', 'end']);
    observer.destroy(); observer.refresh(); expect(vi.getTimerCount()).toBe(0);
  });
  it('[OVERFLOW-02] leaves nothing behind, and needs no options', () => { const left = countListeners(); const { element, observer } = area({ scrollWidth: 800 }); element.dispatchEvent(new Event('scroll')); observer.destroy(); observer.destroy(); expect(left()).toEqual([]); expect(watched()).toBe(0); expect(vi.getTimerCount()).toBe(0); expect(() => { observeOverflow(element).destroy(); }).not.toThrow(); });
});

describe('getItemOverflow', () => {
  const widths = (...values: number[]) => values.map(width => ({ width }));
  it('[OVERFLOW-03] hides nothing while everything fits, and otherwise keeps room for the button', () => { expect(getItemOverflow(widths(100, 100, 100), 300, 50)).toEqual([]); expect(getItemOverflow(widths(100, 100, 100), 299.5, 50)).toEqual([]); expect(getItemOverflow(widths(100, 100, 100), 290, 50)).toEqual([2]); expect(getItemOverflow(widths(100, 100, 100), 240, 50)).toEqual([1, 2]); expect(getItemOverflow(widths(100, 100, 100), 330, 50, 20)).toEqual([2]); });
  it('[OVERFLOW-03] keeps a later entry that fits into the rest, and always the first one', () => { expect(getItemOverflow(widths(100, 150, 60), 220, 50)).toEqual([1]); expect(getItemOverflow(widths(400, 100, 100), 220, 50)).toEqual([1, 2]); expect(getItemOverflow(widths(400), 220, 50)).toEqual([]); });
  it('[OVERFLOW-03] keeps an entry that must stay and hides one that belongs into the menu', () => {
    const items = [{ width: 100 }, { width: 100 }, { width: 100, overflow: 'never' as const }]; expect(getItemOverflow(items, 270, 50)).toEqual([1]); expect(getItemOverflow([{ width: 50, overflow: 'always' }, ...widths(100, 100)], 250, 50)).toEqual([0]); expect(getItemOverflow([{ width: 50, overflow: 'always' }, ...widths(100, 100)], 240, 50)).toEqual([0, 2]);
  });
  it('[OVERFLOW-03] a row without a width hides only what never stands in it', () => { expect(getItemOverflow(widths(100, 100), 0, 50)).toEqual([]); expect(getItemOverflow(widths(100, 100), Number.NaN, 50)).toEqual([]); expect(getItemOverflow([{ width: 9, overflow: 'always' }, { width: 9 }], 0, 50)).toEqual([0]); expect(getItemOverflow(widths(100, Number.NaN, 300), 200, 50)).toEqual([2]); expect(getItemOverflow([], 200, 50)).toEqual([]); });
});

describe('observeItemOverflow', () => {
  /** A row of the given width. As in an adapter, a hidden entry has no box. */
  function row(width: number, items: number[], reserve: number | (() => number) = 50) {
    const list = add(`<div>${items.map(() => '<button>Tab</button>').join('')}</div>`); const box = { left: 0, top: 0, width, height: 40 }; giveBox(list, box); const widths = [...items]; const buttons = () => [...list.querySelectorAll('button')];
    buttons().forEach((button, index) => giveBox(button, () => ({ left: 0, top: 0, width: button.hidden ? 0 : widths[index]!, height: 40 }))); const seen: Array<readonly number[]> = [];
    const observer = observeItemOverflow(list, buttons, reserve, hidden => { seen.push(hidden); buttons().forEach((button, index) => { button.hidden = hidden.includes(index); }); }); ends.push(observer.destroy);
    return { list, box, widths, buttons, seen, observer, resize: (next: number) => { box.width = next; report(FakeResizeObserver, [list]); frame(); return observer.hidden; } };
  }
  it('[OVERFLOW-04] says at once which entries do not fit, and again when the width changes the answer', () => {
    const { seen, observer, resize } = row(250, [100.4, 99.6, 100]); expect(seen).toEqual([[2]]); expect(observer.hidden).toEqual([2]); expect(resize(260)).toEqual([2]); expect(seen).toHaveLength(1);
    expect(resize(300)).toEqual([]); expect(resize(200)).toEqual([1, 2]); expect(resize(0)).toEqual([1, 2]); expect(seen).toEqual([[2], [], [1, 2]]);
  });
  it('[OVERFLOW-04] reports the first answer also when nothing is hidden, and works without a listener', () => { expect(row(900, [100, 100]).seen).toEqual([[]]); const { list, buttons } = row(900, [100, 100]); const observer = observeItemOverflow(list, buttons, 0); ends.push(observer.destroy); expect(observer.hidden).toEqual([]); });
  it('[OVERFLOW-04] an error in the first answer is passed on and leaves nothing that watches', () => {
    const list = add('<div><button>Tab</button></div>'), left = countListeners(); giveBox(list, { left: 0, top: 0, width: 100, height: 40 });
    expect(() => observeItemOverflow(list, () => [list.querySelector('button')!], 0, () => { throw new Error('A mistake.'); })).toThrow('A mistake.'); expect(watched()).toBe(0); expect(left()).toEqual([]);
  });
  it('[OVERFLOW-04] counts with the space between padding and borders, with the gap and the margins', () => {
    const read = window.getComputedStyle.bind(window); const values: Record<string, Record<string, string>> = { DIV: { paddingInlineStart: '10px', paddingInlineEnd: '6px', borderInlineStartWidth: '3px', borderInlineEndWidth: '1px', columnGap: '10px' }, BUTTON: { marginInlineStart: '4px', marginInlineEnd: '1px' } };
    vi.spyOn(window, 'getComputedStyle').mockImplementation(element => values[element.tagName] as unknown as CSSStyleDeclaration ?? read(element));
    // Two entries of 105 pixels with a gap of 10 need 220, and 20 around them.
    const { resize } = row(240, [100, 100]); expect(resize(240)).toEqual([]); expect(resize(238)).toEqual([1]);
  });
  it('[OVERFLOW-04] counts the space around the entries also when they stand in a list inside of the row', () => {
    const bar = add('<div><div style="padding-inline-start: 12px; padding-inline-end: 12px"><button>Tab</button><button>Tab</button></div></div>'), buttons = [...bar.querySelectorAll('button')], box = { left: 0, top: 0, width: 224, height: 40 };
    giveBox(bar, box); for (const button of buttons) giveBox(button, { left: 0, top: 0, width: 100, height: 40 }); const observer = observeItemOverflow(bar, () => buttons, 50); ends.push(observer.destroy);
    expect(observer.hidden).toEqual([]); box.width = 222; observer.refresh(); frame(); expect(observer.hidden).toEqual([1]);
  });
  it('[OVERFLOW-04] counts an entry without a box with its last width, and reads the reserve each time', () => {
    let reserve = 50; const { observer, resize } = row(240, [100, 100, 100], () => reserve); expect(observer.hidden).toEqual([1, 2]); observer.refresh(); frame(); expect(observer.hidden).toEqual([1, 2]); reserve = 30; observer.refresh(); frame(); expect(observer.hidden).toEqual([2]); expect(resize(300)).toEqual([]);
  });
  it('[OVERFLOW-04] follows labels, fonts and new entries', async () => {
    const fonts = new EventTarget(); Object.defineProperty(document, 'fonts', { configurable: true, value: fonts }); const isWatched = (element: Element) => FakeObserver.all.some(({ targets }) => targets.includes(element));
    try {
      const { list, widths, buttons, observer } = row(270, [100, 100, 100]); expect(observer.hidden).toEqual([2]); widths[0] = 230; buttons()[0]!.firstChild!.nodeValue = 'A longer label'; await Promise.resolve(); frame(); expect(observer.hidden).toEqual([1, 2]); widths[0] = 100; fonts.dispatchEvent(new Event('loadingdone')); frame(); expect(observer.hidden).toEqual([2]);
      const added = document.createElement('button'); giveBox(added, { left: 0, top: 0, width: 20, height: 40 }); list.append(added); await Promise.resolve(); frame(); expect(observer.hidden).toEqual([2]); expect(isWatched(added)).toBe(true); added.remove(); await Promise.resolve(); frame(); expect(isWatched(added)).toBe(false);
    } finally { delete (document as unknown as { fonts?: unknown }).fonts; }
  });
  it('[OVERFLOW-04] reads from the entry whether it stays or belongs into the menu', () => {
    const { buttons, observer } = row(270, [100, 100, 100]); buttons()[2]!.setAttribute('data-hw-overflow', 'never'); observer.refresh(); frame(); expect(observer.hidden).toEqual([1]); buttons()[0]!.setAttribute('data-hw-overflow', 'always'); observer.refresh(); frame(); expect(observer.hidden).toEqual([0]);
  });
  it('[OVERFLOW-04] leaves nothing behind', () => { const left = countListeners(); const { observer } = row(230, [100, 100, 100]); observer.refresh(); observer.destroy(); observer.destroy(); observer.refresh(); expect(left()).toEqual([]); expect(watched()).toBe(0); expect(vi.getTimerCount()).toBe(0); });
});

describe('revealInline', () => {
  /** A row that shows 300 of 1000 pixels, from 100 to 400 on the screen, with an entry at the given place. */
  function row(item: { left: number; width: number }, { rtl = false } = {}) {
    const list = add('<div><button>Tab</button></div>'); const button = list.firstElementChild as HTMLElement; if (rtl) list.style.direction = 'rtl'; size(list, { clientWidth: 300, scrollWidth: 1000, scrollLeft: rtl ? -200 : 200, clientLeft: 0 }); giveBox(list, { left: 100, top: 0, width: 300, height: 40 }); size(list, { clientLeft: 0 }); giveBox(button, { top: 0, height: 40, ...item }); const scrollTo = vi.fn(); list.scrollTo = scrollTo as typeof list.scrollTo; return { list, button, scrollTo };
  }
  it('[OVERFLOW-05] brings the entry into view with a cue of its neighbour, by the position of the row alone', () => {
    const page = vi.spyOn(window, 'scrollTo').mockImplementation(() => {}); const focus = document.activeElement; const reveal = (item: { left: number; width: number }, options?: Parameters<typeof row>[1]) => { const { list, button, scrollTo } = row(item, options); revealInline(list, button); return scrollTo.mock.calls[0]?.[0] as unknown; };
    expect(reveal({ left: 450, width: 80 })).toEqual({ left: 362, behavior: 'instant' }); expect(reveal({ left: 60, width: 80 })).toEqual({ left: 128, behavior: 'instant' }); expect(reveal({ left: 380, width: 10 }, { rtl: true })).toEqual({ left: -178, behavior: 'instant' }); expect(reveal({ left: 200, width: 80 })).toBeUndefined(); expect(reveal({ left: 132, width: 236 })).toBeUndefined();
    // With little room on both sides the entry stands in the middle, and one that is wider shows where its text starts.
    expect(reveal({ left: 300, width: 280 })).toEqual({ left: 390, behavior: 'instant' }); expect(reveal({ left: 120, width: 400 })).toEqual({ left: 220, behavior: 'instant' }); expect(reveal({ left: 120, width: 400 }, { rtl: true })).toEqual({ left: -80, behavior: 'instant' }); expect(page).not.toHaveBeenCalled(); expect(document.activeElement).toBe(focus);
  });
  it('[OVERFLOW-05] moves smoothly only when it is asked to and the reader has not asked for less motion', () => {
    const reveal = (reduced: boolean) => { vi.stubGlobal('matchMedia', () => ({ matches: reduced })); const { list, button, scrollTo } = row({ left: 450, width: 80 }); revealInline(list, button, { smooth: true }); return (scrollTo.mock.calls[0]![0] as ScrollToOptions).behavior; }; expect(reveal(false)).toBe('smooth'); expect(reveal(true)).toBe('instant');
  });
  it('[OVERFLOW-05] leaves a row alone that does not scroll, and an entry without a box', () => {
    const { list, button, scrollTo } = row({ left: 450, width: 80 }); size(list, { scrollWidth: 300 }); revealInline(list, button); size(list, { scrollWidth: 1000 }); button.getBoundingClientRect = () => rect({ left: 0, top: 0, width: 0, height: 0 }); revealInline(list, button); expect(scrollTo).not.toHaveBeenCalled();
  });
  it('[OVERFLOW-05] sets the position itself where scrollTo is missing', () => { const { list, button } = row({ left: 450, width: 80 }); list.scrollTo = undefined as unknown as typeof list.scrollTo; revealInline(list, button); expect(list.scrollLeft).toBe(362); });
});
