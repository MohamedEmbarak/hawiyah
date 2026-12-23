import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sortRows } from '../src/index.js';
import { arrangeTableRows, checkTableRowKey, checkTableVariant, createSortReport, getNextSortDirection, getSortIcon, getTableCellName, getTableColumns, getTableMinSize, getTableRowAttributes, getTableRowOptions, getTableSortValue, isMissingValue, observeTableArea, observeTableBulk, type TableArea } from '../src/internal.js';
import { resetTextWarnings } from '../src/text.js';
import { countListeners, FakeResizeObserver, giveBox, report, stubObservers, watched } from './fixtures/layout';

let warnings: string[] = []; let ends: Array<() => void> = [];
beforeEach(() => { resetTextWarnings(); warnings = []; vi.spyOn(console, 'warn').mockImplementation((message: string) => { warnings.push(message); }); });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren(); });
const add = (markup: string) => { document.body.innerHTML = markup; return document.body.firstElementChild as HTMLElement; };

describe('the columns of a table', () => {
  it('[TABLE-CORE-01] gives each cell the attributes of its column, and none for an option that is not set', () => {
    const [plain, fee] = getTableColumns('Table', [{ key: 'a' }, { key: 'fee', numeric: true, align: 'center', nowrap: true, width: '8rem' }]);
    expect(Object.values(plain!.head).concat(Object.values(plain!.cell)).every(value => value === undefined)).toBe(true);
    expect(fee!.head).toEqual({ 'data-numeric': 'true', 'data-align': 'center', 'data-sticky': undefined, 'data-wrap': 'true' });
    expect(fee!.cell).toEqual({ 'data-numeric': 'true', 'data-align': 'center', 'data-sticky': undefined, 'data-nowrap': 'true' });
    expect(warnings).toEqual([]);
  });
  it('[TABLE-CORE-01] only the first and the last column stay in view, and any other one is reported once', () => {
    const columns = [{ key: 'a', sticky: 'start' }, { key: 'b', sticky: 'start' }, { key: 'c', sticky: 'end' }] as const;
    const kept = () => getTableColumns('Table', columns).map(({ head, cell }) => [head['data-sticky'], cell['data-sticky']]);
    expect(kept()).toEqual([['start', 'start'], [undefined, undefined], ['end', 'end']]); kept();
    expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('"sticky" of the column "b"');
    expect(getTableColumns('Table', [{ key: 'only', sticky: 'end' }])[0]!.cell['data-sticky']).toBe('end');
  });
  it('[TABLE-CORE-02] the smallest width of a table with fixed widths counts every column', () => {
    expect(getTableMinSize([{ key: 'a', width: '20%', minWidth: '10rem' }, { key: 'b', width: '6rem' }, { key: 'c' }], 0)).toBe('calc(10rem + 6rem + 8rem)');
    expect(getTableMinSize([{ key: 'a' }], 2)).toBe('calc(var(--hw-table-control-inline-size, 3rem) + var(--hw-table-control-inline-size, 3rem) + 8rem)');
    expect(getTableMinSize([], 0)).toBeUndefined();
  });
  it('[TABLE-CORE-03] a control is named by its row and its column, and by its column alone with a warning', () => {
    expect(getTableCellName('Table', 'c', 'r')).toBe('r c'); expect(warnings).toEqual([]);
    expect(getTableCellName('Table', 'c', undefined)).toBe('c'); expect(warnings).toEqual([expect.stringContaining('"rowHeader"')]);
  });
  it('[TABLE-CORE-04] names what has to be written in place of a variant that has gone, and asks for the key of a row', () => {
    for (const variant of [undefined, 'default', 'striped']) checkTableVariant('Table', variant); expect(warnings).toEqual([]);
    checkTableVariant('Table', 'bordered'); checkTableVariant('Table', 'soft'); expect(warnings).toEqual([expect.stringContaining('dividers="grid"'), expect.not.stringContaining('dividers')]);
    checkTableRowKey('DataTable', () => 'id', 'rows can be chosen'); expect(warnings).toHaveLength(2);
    checkTableRowKey('DataTable', undefined, 'rows can be chosen'); expect(warnings[2]).toContain('requires "rowKey" when rows can be chosen');
  });
});

describe('the rows of a table', () => {
  const rows = [{ id: 'a', office: 'North', fee: 30 }, { id: 'b', office: 'South', fee: 20 }, { id: 'c', office: 'North', fee: 10 }, { id: 'd', office: '', fee: 40 }];
  const shown = (options?: Parameters<typeof arrangeTableRows<typeof rows[number]>>[1]) => arrangeTableRows(rows, options).map(({ group, rows: members }) => [group, members.map(({ row, index }) => `${index}${row.id}`).join()]);
  it('[TABLE-CORE-05] groups keep the order in which they first appear, and a sort changes the order inside each of them', () => {
    const getRowGroup = (row: { office: string }) => row.office; const sort = { by: 'fee', direction: 'ascending', locale: 'en' } as const;
    expect(shown()).toEqual([[undefined, '0a,1b,2c,3d']]); expect(shown({ sort })).toEqual([[undefined, '0c,1b,2a,3d']]);
    expect(shown({ getRowGroup })).toEqual([['North', '0a,1c'], ['South', '2b'], ['', '3d']]); expect(shown({ getRowGroup, sort })).toEqual([['North', '0c,1a'], ['South', '2b'], ['', '3d']]);
    expect(rows.map(({ id }) => id).join('')).toBe('abcd'); expect('group' in arrangeTableRows(rows)[0]!).toBe(false); expect(arrangeTableRows([])).toEqual([]);
  });
  it('[TABLE-CORE-06] keys are text, and a row that cannot be chosen keeps its state', () => {
    expect(getTableRowOptions([{ id: 7 }, { id: 8 }], row => row.id, row => row.id === 7)).toEqual([{ value: '7', label: '', disabled: false }, { value: '8', label: '', disabled: true }]);
    expect(getTableRowOptions(['x', 'y'], (_, index) => index).map(({ value, disabled }) => [value, disabled])).toEqual([['0', false], ['1', false]]);
  });
  it('[TABLE-CORE-07] an application gives a row looks and data, but no handler, no id and no role', () => {
    const given = { class: 'late', className: 'late', style: 'color: red', title: 'Late', lang: 'ar', dir: 'rtl', 'data-late': 'true', 'aria-description': 'Late' };
    expect(getTableRowAttributes({ ...given, id: 'x', role: 'button', tabindex: 0, onClick() {}, onclick: 'x()', hidden: true, 'aria-': '' })).toEqual(given);
    expect(getTableRowAttributes(undefined)).toEqual({}); expect(getTableRowAttributes(null)).toEqual({});
  });
  it('[TABLE-CORE-08] 0 and false are values, an empty text is none', () => {
    expect([undefined, null, '', 0, false, ' ', Number.NaN].map(isMissingValue)).toEqual([true, true, true, false, false, false, false]);
  });
});

describe('the sort of a table', () => {
  it('[TABLE-CORE-09] a column is sorted by its own function, else by the value under its key', () => {
    const own = () => 1; expect(getTableSortValue({ key: 'fee', sortValue: own }, true)).toBe(own); expect(getTableSortValue({ key: 'fee' }, false)).toBe('fee'); expect(getTableSortValue({ key: 'fee', cell: () => '' }, true)).toBe('fee');
    // An empty text is shown as the word for a missing value, so it stands with the others that miss one.
    const by = getTableSortValue<{ fee?: unknown }>({ key: 'fee' }, true); const rows = [{ fee: '' }, { fee: 'b' }, {}, { fee: 'a' }, { fee: 0 }];
    expect(sortRows(rows, by, 'ascending', 'en')).toEqual([{ fee: 0 }, { fee: 'a' }, { fee: 'b' }, { fee: '' }, {}]); expect(sortRows(rows, by, 'descending', 'en').slice(3)).toEqual([{ fee: '' }, {}]);
  });
  it('[TABLE-CORE-09] sorts by what a function returns, dates by time, and an invalid date stands last in both directions', () => {
    const rows = [{ id: 1, on: '2026-03-01' }, { id: 2, on: 'soon' }, { id: 3, on: '2025-12-31' }, { id: 4, on: '2026-03-01' }]; const by = (row: { on: string }) => new Date(row.on);
    expect(sortRows(rows, by, 'ascending', 'en').map(({ id }) => id)).toEqual([3, 1, 4, 2]); expect(sortRows(rows, by, 'descending', 'en').map(({ id }) => id)).toEqual([1, 4, 3, 2]);
    expect(sortRows(rows, row => -row.id, 'ascending', 'en').map(({ id }) => id)).toEqual([4, 3, 2, 1]); expect(rows.map(({ id }) => id)).toEqual([1, 2, 3, 4]);
  });
  it('[TABLE-CORE-10] a press gives the first direction of the column, then the other one', () => {
    const next = (sortStart: 'ascending' | 'descending' | undefined, key: string, direction: 'ascending' | 'descending' | '') => getNextSortDirection({ key: 'fee', sortStart }, key, direction);
    expect([next(undefined, '', ''), next(undefined, 'fee', 'ascending'), next(undefined, 'fee', 'descending'), next(undefined, 'name', 'ascending')]).toEqual(['ascending', 'descending', 'ascending', 'ascending']);
    expect([next('descending', '', ''), next('descending', 'fee', 'descending'), next('descending', 'fee', 'ascending'), next('descending', 'name', 'descending'), next('descending', 'fee', '')]).toEqual(['descending', 'ascending', 'descending', 'descending', 'descending']);
    expect(['ascending', 'descending', '', undefined].map(direction => getSortIcon(direction as 'ascending'))).toEqual(['arrow-up-02', 'arrow-down-02', 'arrow-data-transfer-vertical', 'arrow-data-transfer-vertical']);
  });
  it('[TABLE-CORE-11] a sort is reported once, when the rows stand in the order that was asked for', () => {
    const asked = { sortKey: 'fee', sortDirection: 'ascending' as const }; const first = [1]; const later = [2]; const at = { rows: first, loading: false, server: false };
    const local = createSortReport(); expect(local.settle({ ...asked, ...at })).toBe(false); local.ask(asked, first);
    expect(local.settle({ sortKey: '', sortDirection: '', ...at })).toBe(false); expect(local.settle({ ...asked, ...at })).toBe(true); expect(local.settle({ ...asked, ...at })).toBe(false);
    const served = createSortReport(); const server = { ...asked, server: true };
    served.ask(asked, first); expect(served.settle({ ...server, rows: first, loading: false })).toBe(false); expect(served.settle({ ...server, rows: later, loading: true })).toBe(false); expect(served.settle({ ...server, rows: later, loading: false })).toBe(true);
    // The server may answer with the very rows that were there.
    served.ask(asked, first); served.settle({ ...server, rows: first, loading: true }); expect(served.settle({ ...server, rows: first, loading: false })).toBe(true);
    // Another sort before the answer: only the last one is reported.
    served.ask(asked, first); served.ask({ sortKey: 'name', sortDirection: 'descending' }, first); expect(served.settle({ ...server, rows: later, loading: false })).toBe(false); expect(served.settle({ sortKey: 'name', sortDirection: 'descending', server: true, rows: later, loading: false })).toBe(true);
  });
});

describe('observeTableArea', () => {
  const size = (element: Element, properties: Record<string, number>) => { for (const [name, value] of Object.entries(properties)) Object.defineProperty(element, name, { configurable: true, writable: true, value }); };
  const frame = () => vi.advanceTimersByTime(20);
  const lengths = (element: HTMLElement) => Object.fromEntries(['caption', 'sticky-start', 'sticky-end', 'footer'].map(name => [name, element.style.getPropertyValue(`--hw-table-${name}-size`)]));
  function start(properties: Record<string, number> = {}, sticky = false) {
    vi.useFakeTimers(); stubObservers();
    const area = add(`<div tabindex="0"><table><caption>Requests</caption><thead><tr><th>Name</th><th>Fee</th></tr></thead><tbody><tr class="hw-table-group"><th colspan="2">North</th></tr><tr><th data-sticky="start"><a href="#1">1</a></th><td><button>Open</button></td><td data-sticky="end"><button>Menu</button></td></tr></tbody><tfoot><tr><td>40</td></tr></tfoot></table></div>`);
    size(area, { clientWidth: 300, clientHeight: 200, scrollWidth: 300, scrollHeight: 200, scrollLeft: 0, scrollTop: 0, ...properties });
    giveBox(area.querySelector('caption')!, { left: 0, top: 0, width: 300, height: 30 }); for (const [cell, width] of [['tbody [data-sticky="start"]', 90], ['tbody [data-sticky="end"]', 50.5], ['tfoot td', 300]] as const) giveBox(area.querySelector(cell)!, { left: 0, top: 0, width, height: 40 });
    if (sticky) for (const cell of area.querySelectorAll<HTMLElement>('[data-sticky], tfoot td')) cell.style.position = 'sticky';
    const seen: TableArea[] = []; const observer = observeTableArea(area, state => seen.push(state)); ends.push(observer.destroy);
    return { area, seen, observer };
  }
  it('[TABLE-CORE-12] asks for a tab stop while the area scrolls in either direction', () => {
    expect(start().seen).toEqual([{ overflow: 'none', scrolls: false }]); expect(start({ scrollHeight: 900 }).seen.at(-1)).toEqual({ overflow: 'none', scrolls: true });
    const { area, seen } = start({ scrollWidth: 800 }); expect(seen).toEqual([{ overflow: 'end', scrolls: true }]);
    size(area, { scrollWidth: 300 }); report(FakeResizeObserver, [area]); frame(); expect(seen).toEqual([{ overflow: 'end', scrolls: true }, { overflow: 'none', scrolls: false }]);
  });
  it('[TABLE-CORE-12] the tab stop stays while the area holds the focus, and goes when the focus has left', () => {
    const { area, seen } = start({ scrollWidth: 800 }); area.focus(); size(area, { scrollWidth: 300 }); report(FakeResizeObserver, [area]); frame();
    expect(seen.at(-1)).toEqual({ overflow: 'none', scrolls: true }); area.querySelector('button')!.focus(); expect(seen.at(-1)).toEqual({ overflow: 'none', scrolls: false });
  });
  it('[TABLE-CORE-12] an area without a box says nothing, so the tab stop of the markup stays', () => { expect(start({ clientWidth: 0 }).seen).toEqual([]); });
  it('[TABLE-CORE-13] writes the sizes of what stays in view and of the caption, and takes them away again', () => {
    const { area, observer } = start({ scrollWidth: 800 }, true); expect(lengths(area)).toEqual({ caption: '30px', 'sticky-start': '90px', 'sticky-end': '50.5px', footer: '40px' });
    // On a narrow table the columns scroll with the others.
    for (const cell of area.querySelectorAll<HTMLElement>('[data-sticky], tfoot td')) cell.style.position = ''; report(FakeResizeObserver, [area]);
    expect(lengths(area)).toEqual({ caption: '30px', 'sticky-start': '', 'sticky-end': '', footer: '' }); observer.destroy(); expect(area.hasAttribute('style')).toBe(false);
  });
  it('[TABLE-CORE-13] where the browser places the shadows wrong from right to left, it writes by how much', () => {
    // Safari puts the small part of the trial 9px from the edge at which it has to stand.
    const place = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { return new DOMRect((this as HTMLElement).style.position === 'sticky' ? 9 : 0, 0, 0, 0); });
    const frame = document.createElement('iframe'); document.body.append(frame); const page = frame.contentDocument!; page.body.innerHTML = '<div><table></table></div>'; const area = page.querySelector('div')!;
    // The page of the frame has its own window, so its own trial.
    const own = frame.contentWindow as unknown as typeof globalThis; vi.spyOn(own.Element.prototype, 'getBoundingClientRect').mockImplementation(place.getMockImplementation()!);
    size(area, { clientWidth: 300, clientHeight: 200, scrollWidth: 880, scrollHeight: 200, scrollLeft: 0, scrollTop: 0 }); const observer = observeTableArea(area, () => {}); ends.push(observer.destroy);
    const written = () => area.style.getPropertyValue('--hw-table-scroll-correction'); expect(written()).toBe('580px'); expect(page.body.children).toHaveLength(1);
    size(area, { scrollWidth: 300 }); observer.refresh(); expect(written()).toBe(''); size(area, { scrollWidth: 880 }); observer.refresh(); expect(written()).toBe('580px'); observer.destroy(); expect(area.hasAttribute('style')).toBe(false);
    // Any other browser places them right.
    vi.restoreAllMocks(); expect(start({ scrollWidth: 800 }).area.style.getPropertyValue('--hw-table-scroll-correction')).toBe('');
  });
  it('[TABLE-CORE-14] brings a control into view that the Tab key has reached beneath what stays in view', () => {
    const { area } = start({ scrollWidth: 800, scrollLeft: 120 }, true); const calls: string[] = []; const at = () => area.scrollLeft;
    for (const element of [area, ...area.querySelectorAll<HTMLElement>('a, button')]) element.scrollIntoView = options => { const { block, inline } = options as ScrollIntoViewOptions; calls.push(`${element.textContent} ${block} ${inline}`); area.scrollLeft = 0; };
    const release = (element: Element, key: string) => { area.scrollLeft = 120; element.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true })); }; const [link, open, menu] = area.querySelectorAll('a, button');
    release(open!, 'Tab'); expect(calls).toEqual(['Open nearest nearest']); expect(at()).toBe(0);
    // A column that stays in view shows its controls wherever the area has scrolled sideways, so that way does not change.
    release(link!, 'Tab'); expect(at()).toBe(120); release(menu!, 'Tab'); expect(at()).toBe(120); expect(calls).toHaveLength(3);
    // On a narrow table the same columns scroll with the others.
    link!.closest('th')!.style.position = ''; release(link!, 'Tab'); expect(at()).toBe(0);
    // The area itself and another key move nothing.
    release(area, 'Tab'); release(open!, 'Enter'); expect(calls).toHaveLength(4);
  });
  it('[TABLE-CORE-15] leaves nothing behind, and does nothing after its end', () => {
    vi.useFakeTimers(); const left = countListeners(); const { area, seen, observer } = start({ scrollWidth: 800 }); expect(left().length).toBeGreaterThan(0); observer.refresh(); observer.destroy(); observer.destroy();
    expect(left()).toEqual([]); expect(watched()).toBe(0); expect(vi.getTimerCount()).toBe(0); size(area, { scrollWidth: 300 }); observer.refresh(); frame(); area.dispatchEvent(new Event('blur')); expect(seen).toHaveLength(1);
  });
  it('[TABLE-CORE-15] works without a table and without observers', () => {
    const area = add('<div></div>'); size(area, { clientWidth: 300, clientHeight: 200, scrollWidth: 800, scrollHeight: 200 }); vi.stubGlobal('ResizeObserver', undefined);
    const seen: TableArea[] = []; const observer = observeTableArea(area, state => seen.push(state)); expect(seen).toEqual([{ overflow: 'end', scrolls: true }]); observer.destroy();
    const detached = document.implementation.createHTMLDocument('').createElement('div'); const inert = observeTableArea(detached, () => { throw new Error('no window, no answer'); }); inert.refresh(); inert.destroy();
  });
});

describe('observeTableBulk', () => {
  function start() {
    const root = add('<div><div class="hw-table-toolbar"><button id="filter">Filter</button><div class="hw-table-bulk"><div class="hw-table-bulk-actions"><button id="clear"><span>Clear</span></button></div></div></div><table><thead><tr><th class="hw-table-select"><input type="checkbox" id="all"></th></tr></thead></table></div>');
    const bulk = observeTableBulk(root); ends.push(bulk.destroy); const get = (id: string) => document.getElementById(id)!;
    return { root, bulk, get, takeAway: () => { root.querySelector('.hw-table-bulk-actions')!.remove(); bulk.settle(); } };
  }
  it('[TABLE-CORE-16] when the bar goes with the focus in it, the box that chooses all rows takes the focus', () => {
    const { get, bulk, takeAway } = start(); get('clear').focus(); bulk.settle(); expect(document.activeElement).toBe(get('clear')); takeAway(); expect(document.activeElement).toBe(get('all'));
  });
  it('[TABLE-CORE-16] a click counts although Safari gives a clicked button no focus', () => {
    const { get, takeAway } = start(); get('clear').firstElementChild!.dispatchEvent(new MouseEvent('click', { bubbles: true })); expect(document.activeElement).toBe(get('clear')); takeAway(); expect(document.activeElement).toBe(get('all'));
  });
  it('[TABLE-CORE-16] a focus that is elsewhere stays, and nothing is left behind', () => {
    const { get, takeAway } = start(); get('clear').focus(); get('filter').focus(); takeAway(); expect(document.activeElement).toBe(get('filter'));
    const left = countListeners(); const next = start(); next.bulk.destroy(); expect(left()).toEqual([]); next.get('clear').focus(); next.takeAway(); expect(document.activeElement).toBe(document.body);
  });
});
