import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../src/index.js';
import { focusCurrentPage, getPaginationJump, getPaginationView, isPlainClick, placeGapMenus } from '../src/internal.js';
import { giveBox, giveWindow, stubObservers, watched } from './fixtures/layout.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('[pagination-unknown-total] without a total the pages end at the current one, and one more can be asked for while it exists', () => {
  expect(getPaginationView('Pagination', 8, undefined, true)).toEqual({ total: undefined, current: 8, last: 9, items: [1, { start: 2, end: 3 }, 4, 5, 6, 7, 8], more: true });
  expect(getPaginationView('Pagination', 8, undefined, false)).toMatchObject({ last: 8, more: false }); expect(getPaginationView('Pagination', 1, null, true)).toEqual({ total: undefined, current: 1, last: 2, items: [1], more: true });
  // The total says all there is to say: hasNextPage changes nothing beside it.
  expect(getPaginationView('Pagination', 2, 3, false)).toEqual({ total: 3, current: 2, last: 3, items: [1, 2, 3], more: false }); expect(getPaginationView('Pagination', 9, 3, true)).toMatchObject({ current: 3, last: 3, more: false }); expect(warn).not.toHaveBeenCalled();
});

it('[pagination-unknown-total] a pagination that is told neither says so once and shows one page', () => {
  for (let index = 0; index < 2; index++) expect(getPaginationView('Pagination', 4, undefined, undefined)).toEqual({ total: 1, current: 1, last: 1, items: [1], more: false });
  expect(warn.mock.calls).toEqual([[expect.stringMatching(/Pagination needs "totalPages", or "hasNextPage"/)]]);
});

it('[pagination-links] a field holds a page of its gap or nothing', () => {
  const gap = { start: 2, end: 4998 }; expect(['2', '4998', ' 150 '].map(text => getPaginationJump(text, gap))).toEqual([2, 4998, 150]); expect(['', '1', '4999', '3.5', 'x', '-2'].map(text => getPaginationJump(text, gap))).toEqual(Array(6).fill(undefined));
});

it('[pagination-links] only a plain click opens the page here', () => {
  const click = (init: MouseEventInit = {}) => isPlainClick(new MouseEvent('click', init)); expect(click()).toBe(true);
  for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) expect(click(init), JSON.stringify(init)).toBe(false);
});

it('[pagination-links] the current page takes a focus that was in the row or lost, and no other', () => {
  document.body.innerHTML = '<h1 tabindex="-1">Results</h1><nav><a href="?page=1">1</a><a href="?page=2" aria-current="page">2</a></nav>';
  const nav = document.querySelector('nav')!, [first, current] = [...nav.querySelectorAll('a')], heading = document.querySelector('h1')!;
  for (const from of [null, first]) { if (from) from.focus(); else (document.activeElement as HTMLElement).blur(); focusCurrentPage(nav); expect(document.activeElement).toBe(current); }
  heading.focus(); focusCurrentPage(nav); expect(document.activeElement).toBe(heading);
});

it('[look-n17] the menu of a gap stays inside the window, and what follows it stops when the gap closes, is taken away or the row goes', async () => {
  stubObservers(); giveWindow(400, 300);
  document.body.innerHTML = '<style>details { position: relative } .hw-pagination-menu { position: absolute }</style><nav><details><summary>Note</summary><p>Nothing to place</p></details><details class="hw-pagination-gap"><summary>…</summary><div class="hw-pagination-menu"><a href="?page=2">2</a></div></details></nav>';
  const nav = document.querySelector('nav')!, [note, gap] = [...nav.querySelectorAll('details')] as [HTMLDetailsElement, HTMLDetailsElement], menu = gap.querySelector<HTMLElement>('.hw-pagination-menu')!, dots = { left: 50, top: 40, width: 40, height: 40 };
  for (const node of [gap, gap.querySelector('summary')!]) giveBox(node, () => dots); giveBox(menu, { left: 0, top: 0, width: 200, height: 200 });
  const toggled = async (node: HTMLDetailsElement, open: boolean) => { node.open = open; await new Promise<void>(done => { setTimeout(done, 10); }); }, place = () => [menu.dataset.side, menu.style.getPropertyValue('--hw-panel-shift')], stop = placeGapMenus(nav);
  await toggled(note, true); expect(watched()).toBe(0);
  // Under the middle of the dots the menu would begin 30 px before the window, whose edge it leaves 8 px free.
  await toggled(gap, true); expect(place()).toEqual(['bottom', '38px']); await toggled(gap, false); expect(place()).toEqual([undefined, '']); expect(menu.hasAttribute('style')).toBe(false);
  dots.top = 250; await toggled(gap, true); expect(place()).toEqual(['top', '38px']); gap.remove(); await new Promise<void>(done => { setTimeout(done); }); expect(watched()).toBe(0); expect(place()).toEqual([undefined, '']);
  nav.append(gap); await toggled(gap, false); await toggled(gap, true); expect(watched()).toBeGreaterThan(0); stop(); expect(watched()).toBe(0); await toggled(gap, false); await toggled(gap, true); expect(place()).toEqual([undefined, '']);
});
