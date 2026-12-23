// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../../core/src/text.js';
import { createDataTable, enhance } from '../src/index.js';
import type { DataTableOptions } from '../src/index.js';

// What only the controller has: authored markup of several shapes, its methods, and rows that the application replaces.
// What the four adapters share is compared in tests/table-cases.test.ts.
let warnings: string[] = []; const ends: Array<() => void> = [];
beforeEach(() => { warnings = []; vi.spyOn(console, 'warn').mockImplementation((message: string) => { warnings.push(message); }); });
afterEach(() => { for (const end of ends.splice(0)) end(); document.body.innerHTML = ''; vi.restoreAllMocks(); resetTextWarnings(); });

interface Entry { key: string; name: string; fee?: number; chosen?: boolean; closed?: boolean; open?: boolean; row?: string }
const entry = ({ key, name, fee = 0, chosen, closed, open, row = `data-hw-row-key="${key}"` }: Entry) =>
  `<tr id="row-${key}" ${row}><td class="hw-table-expand"><button type="button" class="hw-button" aria-label="Details of ${name}"></button></td><td class="hw-table-select"><input type="checkbox" aria-label="Choose ${name}" ${chosen ? 'checked' : ''} ${closed ? 'aria-disabled="true"' : ''}></td><th scope="row">${name}</th><td>${fee}</td></tr><tr class="hw-table-details" ${open ? '' : 'hidden'}><td colspan="4">More about ${name}</td></tr>`;
const ENTRIES: Entry[] = [{ key: '7', name: 'Permit', fee: 30, chosen: true }, { key: '8', name: 'Licence', fee: 10, open: true }, { key: '9', name: 'Appeal', fee: 20, closed: true }];
const table = (entries = ENTRIES, attributes = '') => `<table class="hw-table" ${attributes}><caption>Requests</caption><thead><tr><th class="hw-table-expand"><button type="button" class="hw-button" aria-label="All details"></button></th><th class="hw-table-select"><input type="checkbox" aria-label="Choose all"></th><th data-hw-key="name"><button type="button" data-hw-sort="name">Service</button></th><th data-hw-key="fee" data-hw-type="number"><button type="button" data-hw-sort="fee">Fee</button></th></tr></thead><tbody>${entries.map(entry).join('')}</tbody></table>`;
const BAR = '<div class="hw-table-toolbar"><div class="hw-table-bulk"><p class="hw-table-selected"></p><div class="hw-table-bulk-actions" data-hw-bulk-actions><button type="button" data-hw-clear-selection>Clear</button></div></div></div>';
const CHOICE = 'data-hw-locale="en" data-hw-selection-mode="multiple" data-hw-selected-message="{count} chosen"';

function start(options: DataTableOptions = {}, attributes = CHOICE, entries = ENTRIES, inner = table(entries)) {
  document.body.innerHTML = `<form><div class="hw-data-table" ${attributes}>${BAR}<div class="hw-table-wrap">${inner}</div></div></form>`;
  const root = document.querySelector<HTMLElement>('.hw-data-table')!, details: unknown[] = [], calls: unknown[] = [], before = document.body.innerHTML;
  root.addEventListener('hw:change', event => { details.push((event as CustomEvent).detail); });
  const note = (name: string) => (value: unknown) => { calls.push([name, value]); };
  const controller = createDataTable(root, { onSort: note('sort'), onSelectedKeysChange: note('selected'), onExpandedKeysChange: note('expanded'), onCollapsedGroupsChange: note('collapsed'), ...options }); ends.push(controller.destroy);
  const all = <T extends HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];
  return {
    root, controller, details, calls, before, all, form: root.closest('form')!, body: root.querySelector('tbody')!,
    order: () => all('tbody th').map(cell => cell.textContent), box: (key: string) => root.querySelector<HTMLInputElement>(`#row-${key} input`)!, open: () => all('.hw-table-details:not([hidden])').map(row => row.textContent!.trim()),
    text: () => root.querySelector('.hw-table-selected')!.textContent, sent: (name: string) => new FormData(root.closest('form')!).getAll(name),
  };
}
/** The answer of the controller to rows that have changed comes after the mutation. */
const settled = () => new Promise(done => { setTimeout(done); });

describe('the element that a data table starts on', () => {
  it.each([
    ['the table alone', (attributes: string) => `<table class="hw-table" ${attributes}>`, '</table>'],
    ['the scrolling area', (attributes: string) => `<div class="hw-table-wrap" ${attributes}><table class="hw-table">`, '</table></div>'],
    ['the frame around both', (attributes: string) => `<div class="hw-data-table" ${attributes}><div class="hw-table-wrap"><table class="hw-table">`, '</table></div></div>'],
  ])('[TABLE-HOOK-01] %s', (_, open, close) => {
    document.body.innerHTML = `${open('data-hw="data-table" data-hw-locale="en"')}<thead><tr><th data-hw-key="name"><button type="button" data-hw-sort="name">Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody>${close}`;
    const root = document.body.firstElementChild as HTMLElement, seen: unknown[] = []; root.addEventListener('hw:change', event => { seen.push([event.target === root, (event as CustomEvent).detail.sortKey]); });
    const release = enhance(document); root.querySelector('button')!.click();
    expect([...document.querySelectorAll('td')].map(cell => cell.textContent)).toEqual(['A', 'B']); expect(seen).toEqual([[true, 'name']]); expect(warnings).toEqual([]); release();
  });
  it('[TABLE-HOOK-01] a table without sort buttons needs no locale, and one without a body is a mistake', () => {
    document.body.innerHTML = '<div class="hw-table-wrap"><table><tbody><tr><td>A</td></tr></tbody></table></div>'; createDataTable(document.querySelector('div')!).destroy(); expect(warnings).toEqual([]);
    document.body.innerHTML = '<div class="hw-table-wrap"><p>No table</p></div>'; expect(() => createDataTable(document.querySelector('div')!)).toThrow('a data table requires a native table and tbody');
  });
  it('[TABLE-HOOK-01] what the page was sent with is the first state, and it is not reported', () => {
    const view = start({}, `${CHOICE} data-hw-selection-name="id"`); const { controller, box } = view;
    expect([controller.selectedKeys, controller.expandedKeys, controller.collapsedGroups]).toEqual([['7'], ['8'], []]); expect([box('7').checked, box('8').checked]).toEqual([true, false]);
    expect(view.open()).toEqual(['More about Licence']); expect(view.text()).toBe('1 chosen'); expect(view.sent('id')).toEqual(['7']); expect(view.details).toEqual([]); expect(view.calls).toEqual([]);
  });
});

describe('the methods of a data table', () => {
  it('[TABLE-HOOK-02] sort() reports like a press, and setSort() shows what a server has done without a word', () => {
    const view = start(); const { controller } = view; const fee = { sortKey: 'fee', sortDirection: 'descending' } as const;
    controller.sort('fee', 'descending'); expect(view.order()).toEqual(['Permit', 'Appeal', 'Licence']); expect(view.calls).toEqual([['sort', fee]]); expect(view.details).toEqual([{ ...fee, sort: fee }]);
    controller.setSort('name', 'ascending'); expect([controller.sortKey, controller.sortDirection]).toEqual(['name', 'ascending']); expect(view.order()).toEqual(['Permit', 'Appeal', 'Licence']);
    expect(view.all('th[data-hw-key]').map(cell => cell.getAttribute('aria-sort'))).toEqual(['ascending', 'none']); controller.setSort('', 'ascending'); expect([controller.sortKey, controller.sortDirection]).toEqual(['', '']);
    expect(view.all('[aria-sort="ascending"]')).toEqual([]); expect(view.details).toHaveLength(1); expect(view.calls).toHaveLength(1);
  });
  it('[TABLE-HOOK-02] a column that does not exist, a disabled button and a disabled table are not sorted', () => {
    const view = start(); const { controller, root } = view; controller.sort('place'); root.querySelector<HTMLButtonElement>('[data-hw-sort="fee"]')!.disabled = true; controller.sort('fee');
    root.setAttribute('aria-disabled', 'true'); controller.sort('name'); view.box('8').click(); expect(view.box('8').checked).toBe(false); view.all('.hw-table-expand button')[1]!.click(); expect(view.open()).toEqual(['More about Licence']); expect(view.details).toEqual([]);
  });
  it('[TABLE-HOOK-03] the three setters report like a press, once, and not at all when nothing changes', () => {
    const view = start(); const { controller } = view;
    controller.setSelectedKeys(['8', '8', '7']); controller.setSelectedKeys(['8', '7']); expect([view.box('7').checked, view.box('8').checked]).toEqual([true, true]); expect(view.text()).toBe('2 chosen');
    controller.setExpandedKeys(['7']); controller.setExpandedKeys(['7']); expect(view.open()).toEqual(['More about Permit']);
    expect(view.calls).toEqual([['selected', ['8', '7']], ['expanded', ['7']]]); expect(view.details).toEqual([{ selectedKeys: ['8', '7'] }, { expandedKeys: ['7'] }]);
    // What an application receives is its own list.
    (view.details[0] as { selectedKeys: string[] }).selectedKeys.push('9'); expect(controller.selectedKeys).toEqual(['8', '7']);
  });
  it('[TABLE-HOOK-03] setCollapsedGroups closes groups by their name, and rows that the application has hidden stay hidden', () => {
    const group = (name: string, rows: string) => `<tbody data-hw-group="${name}"><tr class="hw-table-group"><th colspan="4" scope="rowgroup"><button type="button" class="hw-table-group-toggle" data-hw-group-toggle ${name === 'South' ? 'aria-expanded="false"' : ''}>${name}</button></th></tr>${rows}</tbody>`;
    const view = start({}, CHOICE, [], `<table class="hw-table"><tbody hidden></tbody>${group('North', entry(ENTRIES[0]!) + entry(ENTRIES[1]!))}${group('South', entry(ENTRIES[2]!))}</table>`); const { controller } = view;
    const seen = () => view.all('tbody [data-hw-row-key]:not([hidden])').map(row => row.id); expect(controller.collapsedGroups).toEqual(['South']); expect(seen()).toEqual(['row-7', 'row-8']);
    document.getElementById('row-7')!.hidden = true; controller.setCollapsedGroups(['North']); expect(seen()).toEqual(['row-9']); expect(view.open()).toEqual([]); expect(view.all('[data-hw-group-toggle]').map(button => button.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
    controller.setCollapsedGroups([]); expect(seen()).toEqual(['row-8', 'row-9']); expect(view.open()).toEqual(['More about Licence']); expect(view.details).toEqual([{ collapsedGroups: ['North'] }, { collapsedGroups: [] }]);
  });
  it('[TABLE-HOOK-04] after destroy() the markup is as it was, and no method does anything', () => {
    const view = start({ selectionName: 'id' }); const { controller, root } = view; controller.sort('fee'); controller.setSelectedKeys(['8', '20']); controller.setExpandedKeys(['7', '9']); controller.setLoading(true); expect(document.body.innerHTML).not.toBe(view.before);
    controller.destroy(); controller.destroy(); expect(view.order()).toEqual(['Permit', 'Licence', 'Appeal']); expect(view.all('input[type="hidden"]')).toEqual([]);
    const reported = view.details.length; controller.sort('name'); controller.setSort('name', 'ascending'); controller.setSelectedKeys([]); controller.setExpandedKeys([]); controller.setCollapsedGroups(['x']); controller.setLoading(true); root.querySelector<HTMLElement>('[data-hw-sort]')!.click(); view.box('9').click();
    expect(view.details).toHaveLength(reported); expect(view.order()).toEqual(['Permit', 'Licence', 'Appeal']); expect(document.body.innerHTML).toBe(view.before);
  });
});

describe('rows that the application replaces', () => {
  it('[TABLE-HOOK-05] the choice and the open details follow their keys, also through a page without them', async () => {
    const view = start({ selectionName: 'id' }); const { controller, body } = view; controller.setSelectedKeys(['7', '8']); view.calls.length = view.details.length = 0;
    body.innerHTML = [{ key: '11', name: 'Visa' }, { key: '12', name: 'Permit 2' }].map(entry).join(''); await settled();
    // The rows of the other page are still chosen, so the form sends them.
    expect(view.text()).toBe('2 chosen'); expect(view.sent('id')).toEqual(['7', '8']); expect(view.all('input[type="hidden"]')).toHaveLength(2); expect(view.box('11').checked).toBe(false); expect(view.open()).toEqual([]);
    // The keys stand in the order of the rows, then those of the other pages.
    view.box('12').click(); expect(view.sent('id')).toEqual(['12', '7', '8']); expect(controller.selectedKeys).toEqual(['12', '7', '8']);
    body.innerHTML = ENTRIES.map(item => entry({ ...item, chosen: false, open: false })).join(''); await settled();
    expect([view.box('7').checked, view.box('8').checked]).toEqual([true, true]); expect(view.open()).toEqual(['More about Licence']); expect(view.sent('id')).toEqual(['7', '8', '12']); expect(view.calls).toEqual([['selected', ['12', '7', '8']]]);
  });
  it('[TABLE-HOOK-05] keys of other pages that a server has written count as chosen, and stand there again in the end', () => {
    document.body.innerHTML = `<form><div class="hw-data-table" ${CHOICE} data-hw-selection-name="id">${BAR}<div class="hw-table-wrap">${table()}</div><input type="hidden" name="id" value="99"><input type="hidden" name="other" value="1"></div></form>`; const before = document.body.innerHTML; const root = document.querySelector<HTMLElement>('.hw-data-table')!;
    const controller = createDataTable(root); expect(controller.selectedKeys).toEqual(['7', '99']); const sent = (name: string) => new FormData(document.forms[0]!).getAll(name); expect(sent('id')).toEqual(['7', '99']);
    controller.setSelectedKeys([]); expect(sent('id')).toEqual([]); expect(sent('other')).toEqual(['1']); controller.destroy(); expect(document.body.innerHTML).toBe(before);
  });
  it('[TABLE-HOOK-06] with a server the rows stay, and the new order is said when the answer has come', async () => {
    const said: string[] = []; const view = start({ sortMode: 'server', getSortMessage: ({ label }, direction) => { said.push(`${label} ${direction}`); return `By ${label}`; } }, 'data-hw-selection-mode="multiple" data-hw-selected-message="{count}"');
    view.controller.sort('fee'); expect(view.order()).toEqual(['Permit', 'Licence', 'Appeal']); expect(view.calls).toEqual([['sort', { sortKey: 'fee', sortDirection: 'ascending' }]]); expect(said).toEqual([]);
    view.body.innerHTML = [ENTRIES[1]!, ENTRIES[2]!, ENTRIES[0]!].map(entry).join(''); await settled(); expect(said).toEqual(['Fee ascending']); expect(warnings).toEqual([]);
  });
  it('[TABLE-HOOK-07] placeholders stand in for the rows that are on their way, and rows that come take their place', async () => {
    const view = start({ skeletonRows: 2 }); const { controller, body, root } = view; body.replaceChildren(); await settled(); controller.setLoading(true);
    expect(view.all('[data-hw-placeholder]')).toHaveLength(2); expect(root.querySelector('table')!.getAttribute('aria-busy')).toBe('true'); expect(view.all('[data-hw-placeholder] > .hw-table-select')).toHaveLength(2);
    body.insertAdjacentHTML('beforeend', entry(ENTRIES[0]!)); await settled(); expect(view.all('[data-hw-placeholder]')).toEqual([]); expect(view.order()).toEqual(['Permit']);
    controller.setLoading(false); expect(root.querySelector('table')!.hasAttribute('aria-busy')).toBe(false); expect(view.details).toEqual([]);
  });
});

describe('what a table for choosing has to say', () => {
  it('[TABLE-HOOK-08] a row without a key is reported once and cannot be chosen or opened', () => {
    const view = start({}, CHOICE, [{ key: 'a', name: 'First', row: '' }, { key: 'b', name: 'Second', row: '' }]); view.box('a').click(); view.all('tbody .hw-table-expand button')[0]!.click();
    expect(view.details).toEqual([]); expect(view.controller.selectedKeys).toEqual([]); expect(warnings.filter(warning => warning.includes('data-hw-row-key'))).toHaveLength(1);
  });
  it('[TABLE-HOOK-08] a number of chosen rows without its text is reported', () => {
    start({}, 'data-hw-locale="en" data-hw-selection-mode="multiple"'); expect(warnings).toEqual([expect.stringContaining('getSelectedMessage')]);
  });
  it('[TABLE-HOOK-09] with "single" one row is chosen, and a reset of the form brings the first choice back', async () => {
    const radios = table().replaceAll('type="checkbox" aria-label="Choose ', 'type="radio" aria-label="Choose '); const view = start({ selectionName: 'id' }, 'data-hw-locale="en" data-hw-selection-mode="single"', ENTRIES, radios); const { controller } = view;
    controller.setSelectedKeys(['8', '7']); expect(controller.selectedKeys).toEqual(['8']); expect(view.sent('id')).toEqual(['8']); view.form.reset(); await settled();
    expect(controller.selectedKeys).toEqual(['7']); expect(view.sent('id')).toEqual(['7']); expect(view.calls).toEqual([['selected', ['8']], ['selected', ['7']]]);
  });
});
