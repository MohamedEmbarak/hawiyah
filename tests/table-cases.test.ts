// The cases of Table and DataTable, written once and run in every adapter. tests/helpers/tables.ts draws them.
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../packages/core/dist/index.js';
import { hydrateTable, mountTable, ownRows, removeTables, shapeOf } from './helpers/tables';
import type { Adapter, Column, Description, Kind, Row, View } from './helpers/tables';

const rows: Row[] = [
  { id: '1042', service: 'Passport', fee: 300, state: 'Open' },
  { id: '1043', service: 'Licence', fee: 40, state: '' },
  { id: '1041', service: 'Address', fee: 0, state: null },
];
const reference: Column = { key: 'id', label: 'Reference', rowHeader: true }, service: Column = { key: 'service', label: 'Service', sortable: true }, fee: Column = { key: 'fee', label: 'Fee', sortable: true, numeric: true }, state: Column = { key: 'state', label: 'State', sortable: true };
const texts = { caption: 'Requests', emptyMessage: 'No requests', rowKey: (row: Row) => row.id };
/** What only DataTable knows. */
const data = { locale: 'en' };
const choosing = { selectionMode: 'multiple', selectAllLabel: 'Choose all requests', getRowSelectionLabel: (row: Row) => `Choose request ${row.id}` };
const count = { getSelectedMessage: (count: number) => `${count} chosen` };
const opening = { getRowDetailsLabel: (row: Row) => `Details of request ${row.id}`, rowDetailsLabel: 'Details' };
const base: Description = { columns: [reference, service, fee], rows, props: texts };

const FRAMEWORKS: Adapter[] = ['react', 'vue', 'angular'], ALL: Adapter[] = [...FRAMEWORKS, 'vanilla'], BOTH: Kind[] = ['Table', 'DataTable'];
const textsOf = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)].map(part => part.textContent!.trim());
const attributesOf = (root: ParentNode, selector: string, name: string) => [...root.querySelectorAll(selector)].map(part => part.getAttribute(name));
/** The references of the rows, without what stands beside them in the cell. */
const order = (view: View) => [...view.table.querySelectorAll<HTMLElement>('tbody > tr:not(.hw-table-details) > th[scope="row"]')].filter(cell => !cell.parentElement!.hidden).map(cell => /\d+/.exec(cell.textContent!)![0]);
const sortButton = (view: View, key: string) => view.table.querySelector<HTMLButtonElement>(`thead [data-hw-sort="${key}"]`)!;
const press = (view: View, target: HTMLElement | string) => view.act(() => (typeof target === 'string' ? view.host.querySelector<HTMLElement>(target)! : target).click());
const boxes = (view: View) => [...view.table.querySelectorAll<HTMLInputElement>('tbody .hw-table-select input')];
const boxOf = (view: View, id: string) => boxes(view).find(input => input.getAttribute('aria-label')!.endsWith(id))!;
/** The keys that were reported last. Their order is that of the rows, then of the others. */
const lastKeys = (view: View) => [...view.log.at(-1)![1] as string[]].sort();
const chooseAll = (view: View) => view.table.querySelector<HTMLInputElement>('thead .hw-table-select input')!;
const expander = (view: View, id: string) => view.table.querySelector<HTMLButtonElement>(`tbody .hw-table-expand button[aria-label$="${id}"]`)!;
const named = (element: Element) => element.getAttribute('aria-labelledby')!.split(' ').map(id => document.getElementById(id)!.textContent).join(' ');

let warnings: string[] = [];
/** What screen readers have heard in the running test, in order. */
let heard: string[] = [];
const ears = new MutationObserver(records => { const region = document.querySelector('[data-hw-announcer][role="status"]'); if (region?.textContent && records.some(({ target }) => region.contains(target))) heard.push(region.textContent); });
const silence = () => new Promise(resolve => setTimeout(resolve, 250));

beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); });
beforeEach(() => { ears.observe(document, { subtree: true, childList: true, characterData: true }); heard = []; resetTextWarnings(); warnings = []; vi.spyOn(console, 'warn').mockImplementation((...values: unknown[]) => { warnings.push(values.map(String).join(' ')); }); });
afterEach(async () => { ears.disconnect(); for (const region of document.querySelectorAll('[data-hw-announcer]')) region.textContent = ''; await removeTables(); vi.restoreAllMocks(); });

/** One case. The first render is the same markup in the three frameworks; `check` then runs in each of `adapters`. */
interface Case extends Description { name: string; kinds?: Kind[]; adapters?: Adapter[]; /** A warning that belongs to the case. */ warns?: RegExp; check?: (view: View, kind: Kind) => unknown }
function cases(id: string, list: readonly Case[]): void {
  describe(`[${id}]`, () => {
    for (const { name, kinds = ['DataTable'], adapters = kinds.includes('Table') ? FRAMEWORKS : ALL, warns, check, ...description } of list) for (const kind of kinds) {
      const drawn: Description = { ...description, kind, props: { ...description.props, ...kind === 'DataTable' && { ...data, ...description.props } } };
      const known = () => expect(warnings.filter(warning => !warns?.test(warning)), 'no other warning').toEqual([]);
      for (const adapter of kind === 'Table' ? adapters.filter(adapter => adapter !== 'vanilla') : adapters) it(`[${id}] ${name}: ${adapter} ${kind}`, async () => {
        const view = await mountTable(adapter, drawn);
        await check?.(view, kind);
        known(); if (warns && adapter !== 'vanilla') expect(warnings.filter(warning => warns.test(warning))).toHaveLength(1);
      });
      it(`[${id}] ${name}: one markup of ${kind} in the frameworks`, async () => {
        const shapes: string[] = [];
        for (const adapter of FRAMEWORKS) shapes.push(shapeOf((await mountTable(adapter, drawn)).root));
        expect(shapes[1], 'Vue as React').toBe(shapes[0]); expect(shapes[2], 'Angular as React').toBe(shapes[0]);
      });
      for (const adapter of ['react', 'vue'] as const) it(`[${id}] ${name}: ${adapter} ${kind} takes over the markup of the server`, async () => {
        const { host, problems, kept, server } = await hydrateTable(adapter, drawn);
        expect(problems.filter(problem => !problem.startsWith('Hawiyah:'))).toEqual([]); expect(kept).toBe(true);
        expect(server).not.toMatch(/ (?:class|style)=""/);
        // Before the first measurement the area can be reached and has its name, so that a table without script stays usable.
        const area = host.querySelector('.hw-table-wrap')!; expect([area.getAttribute('tabindex'), area.getAttribute('role'), named(area)]).toEqual(['0', 'region', expect.stringContaining('Requests')]);
      });
    }
  });
}

cases('one-table', [
  {
    ...base, name: 'the table of today', kinds: BOTH, columns: [reference, { key: 'service', label: 'Service' }],
    check(view) {
      const row = (index: number, id: string, text: string) => `<tr><th id="id-${4 + index}" scope="row">${id}<td>${text}`;
      expect(shapeOf(view.area)).toBe(`<div aria-labelledby="id-1" class="hw-table-wrap" role="region" tabindex="0"><table class="hw-table"><caption id="id-1">Requests<thead><tr><th id="id-2" scope="col">Reference<th id="id-3" scope="col">Service<tbody>${row(0, '1042', 'Passport')}${row(1, '1043', 'Licence')}${row(2, '1041', 'Address')}`);
    },
  },
  {
    ...base, name: 'one sort button in every adapter', adapters: ALL,
    check(view) {
      expect(sortButton(view, 'service').outerHTML.replace(/<!--.*?-->/g, '').replace(/ (?:_ng|ng-)[^ >]*/g, '')).toMatch(/^<button[^>]*>Service<(?:span|hw-icon)[^>]*data-icon="arrow-data-transfer-vertical"[^>]*><\/(?:span|hw-icon)><\/button>$/);
      expect(Object.fromEntries(['class', 'type', 'data-variant', 'data-size', 'data-hw-sort', 'aria-label'].map(name => [name, sortButton(view, 'service').getAttribute(name)]))).toEqual({ class: 'hw-button', type: 'button', 'data-variant': 'ghost', 'data-size': 'md', 'data-hw-sort': 'service', 'aria-label': null });
      expect(attributesOf(view.table, 'thead th', 'aria-sort')).toEqual([null, 'none', 'none']);
    },
  },
  {
    ...base, name: 'getRowProps adds attributes, and what acts or belongs to the table stays with it', kinds: BOTH, adapters: FRAMEWORKS,
    props: { ...texts, getRowProps: (row: Row, index: number) => index === 1 ? { 'data-late': 'true', 'aria-label': `Request ${row.id}`, title: 'Late', style: { color: 'red' }, id: 'mine', role: 'button', tabindex: 0, onclick: () => {}, onClick: () => {} } : undefined },
    check(view) {
      const [first, second] = view.table.querySelectorAll<HTMLElement>('tbody tr');
      expect(first!.getAttributeNames().filter(name => !/^(_ng|ng-|hwtable)/.test(name))).toEqual([]);
      expect([second!.dataset.late, second!.getAttribute('aria-label'), second!.title, second!.style.color]).toEqual(['true', 'Request 1043', 'Late', 'red']);
      expect([second!.id, second!.getAttribute('role'), second!.getAttribute('tabindex'), second!.onclick]).toEqual(['', null, null, null]);
    },
  },
]);

cases('table-responsive-stack', [
  {
    ...base, name: 'the roles and the labels of the blocks', kinds: BOTH, adapters: ALL, props: { ...texts, responsive: 'stack', stackAt: 'md' },
    async check(view, kind) {
      expect([view.area.dataset.responsive, view.area.dataset.stackAt]).toEqual(['stack', 'md']);
      expect(view.table.getAttribute('role')).toBe('table');
      expect(attributesOf(view.table, 'thead, tbody', 'role')).toEqual(['rowgroup', 'rowgroup']);
      expect(new Set(attributesOf(view.table, 'tr', 'role'))).toEqual(new Set(['row']));
      expect([...view.table.querySelectorAll('th, td')].map(cell => [cell.localName, cell.getAttribute('scope') ?? '', cell.getAttribute('role')].join(' ')).filter((entry, index, all) => all.indexOf(entry) === index).sort()).toEqual(['td  cell', 'th col columnheader', 'th row rowheader']);
      // The heading of the row is the title of its block and has no label of its own.
      const [title, ...cells] = view.table.querySelector('tbody tr')!.children;
      expect(title!.querySelector('.hw-table-cell-label')).toBeNull();
      expect(cells.map(cell => [cell.firstElementChild!.className, cell.firstElementChild!.getAttribute('aria-hidden'), cell.firstElementChild!.textContent, cell.textContent])).toEqual([['hw-table-cell-label', 'true', 'Service', 'ServicePassport'], ['hw-table-cell-label', 'true', 'Fee', 'Fee300']]);
      if (kind === 'Table') return;
      await press(view, sortButton(view, 'service'));
      expect(order(view)).toEqual(['1041', '1043', '1042']); expect(view.table.querySelector('[aria-sort="ascending"]')!.getAttribute('role')).toBe('columnheader');
    },
  },
  {
    ...base, name: 'the box for all rows has its name beside it', props: { ...texts, ...choosing, responsive: 'stack' },
    check(view) {
      const label = chooseAll(view).nextElementSibling!;
      expect([label.className, label.getAttribute('aria-hidden'), label.textContent]).toEqual(['hw-table-cell-label', 'true', 'Choose all requests']);
      expect(textsOf(view.table, 'tbody tr:first-child .hw-table-select')).toEqual(['']);
    },
  },
  { ...base, name: 'the text for no entries has no label', rows: [], props: { ...texts, responsive: 'stack' }, kinds: BOTH, check(view) { expect(textsOf(view.table, 'tbody td')).toEqual(['No requests']); } },
]);

cases('table-column-alignment', [{
  ...base, name: 'the attributes stand on every cell of the column', kinds: BOTH, columns: [reference, { ...service, align: 'center' }, { ...fee, footer: '340' }, { ...state, numeric: true, align: 'start' }],
  check(view) {
    for (const [selector, numeric, align] of [[':nth-child(1)', null, null], [':nth-child(2)', null, 'center'], [':nth-child(3)', 'true', null], [':nth-child(4)', 'true', 'start']] as const) {
      expect(new Set(attributesOf(view.table, `tr > ${selector}`, 'data-numeric')), selector).toEqual(new Set([numeric])); expect(new Set(attributesOf(view.table, `tr > ${selector}`, 'data-align')), selector).toEqual(new Set([align]));
    }
  },
}]);

cases('table-header-cell', [{
  ...base, name: 'content, actions and a hidden label', kinds: BOTH,
  columns: [reference, { ...service, header: 'Kind of <b>service</b>', headerActions: '<button type="button" aria-label="Filter by service">F</button>' }, { ...fee, sortable: false, headerActions: '<button type="button" aria-label="Help for fee">?</button>' }, { key: 'actions', label: 'Actions', labelHidden: true, cell: () => '<button type="button">Open</button>' }],
  async check(view, kind) {
    const [, sorted, plain, hidden] = view.table.tHead!.rows[0]!.cells;
    const parts = (cell: Element) => [...cell.children].map(part => [part.localName, part.className]);
    expect(parts(sorted!)).toEqual([['div', 'hw-table-heading']]);
    expect(parts(sorted!.firstElementChild!)).toEqual(kind === 'DataTable' ? [['button', 'hw-button'], ['span', 'hw-table-heading-actions']] : [['span', 'hw-table-heading-label'], ['span', 'hw-table-heading-actions']]);
    expect(sorted!.querySelector('b')!.textContent).toBe('service'); expect(parts(plain!.firstElementChild!)).toEqual([['span', 'hw-table-heading-label'], ['span', 'hw-table-heading-actions']]);
    // The hidden label is the text of the heading, so it names the column.
    expect(parts(hidden!)).toEqual([['span', 'hw-sr-only']]); expect(hidden!.textContent).toBe('Actions');
    if (kind === 'Table') return;
    expect(sorted!.getAttribute('aria-sort')).toBe('none'); expect(plain!.hasAttribute('aria-sort')).toBe(false);
    await press(view, 'thead [aria-label="Filter by service"]'); expect(view.log).toEqual([]);
    await press(view, sortButton(view, 'service')); expect(sorted!.getAttribute('aria-sort')).toBe('ascending');
  },
}]);

cases('table-cell-types', [
  {
    ...base, name: 'the ids for the name of a control exist', kinds: BOTH, adapters: FRAMEWORKS, columns: [reference, { key: 'notify', label: 'Notifications', control: (_, labelledBy) => `<input type="checkbox" role="switch" class="hw-switch" aria-labelledby="${labelledBy}">` }],
    check(view) { expect([...view.table.querySelectorAll('[role="switch"]')].map(named)).toEqual(['1042 Notifications', '1043 Notifications', '1041 Notifications']); },
  },
  {
    ...base, name: 'without a heading of the row the column alone names it, and that is reported', kinds: BOTH, adapters: FRAMEWORKS, warns: /labelledBy/, columns: [{ key: 'notify', label: 'Notifications', control: (_, labelledBy) => `<input type="checkbox" role="switch" class="hw-switch" aria-labelledby="${labelledBy}">` }],
    check(view) { expect([...view.table.querySelectorAll('[role="switch"]')].map(named)).toEqual(['Notifications', 'Notifications', 'Notifications']); },
  },
]);

cases('table-structured-list', [
  ...(['rows', 'columns', 'grid', 'none'] as const).map((dividers): Case => ({ ...base, name: `lines: ${dividers}`, kinds: BOTH, props: { ...texts, dividers, size: 'sm', variant: 'striped' }, check(view) { expect([view.table.dataset.dividers, view.table.dataset.size, view.table.dataset.variant]).toEqual([dividers, 'sm', 'striped']); expect(view.area.hasAttribute('data-container')).toBe(false); } })),
  { ...base, name: 'without a container', kinds: BOTH, props: { ...texts, container: false }, check(view) { expect(view.area.dataset.container).toBe('false'); } },
  { ...base, name: 'the variant of 0.3 is reported', kinds: BOTH, adapters: FRAMEWORKS, warns: /no variant "bordered"\. Write dividers="grid"/, props: { ...texts, variant: 'bordered' } },
]);

/** jsdom lays nothing out: the area gets the sizes of the test. */
function layOut(sizes: { width: number; content: number; height?: number; block?: number }) {
  const area = (element: Element) => element.classList.contains('hw-table-wrap');
  const mock = (name: 'clientWidth' | 'scrollWidth' | 'clientHeight' | 'scrollHeight', value: () => number) => vi.spyOn(name.startsWith('scroll') ? Element.prototype : Element.prototype, name, 'get').mockImplementation(function (this: Element) { return area(this) ? value() : 0; });
  mock('clientWidth', () => sizes.width); mock('scrollWidth', () => sizes.content); mock('clientHeight', () => sizes.height ?? 200); mock('scrollHeight', () => sizes.block ?? sizes.height ?? 200);
  return sizes;
}
describe('[table-scroll-affordance]', () => {
  const stop = ({ area }: View) => [area.getAttribute('tabindex'), area.getAttribute('role'), area.hasAttribute('aria-labelledby'), area.dataset.overflow];
  const scrollTo = (view: View, left: number) => view.act(async () => { view.area.scrollLeft = left; view.area.dispatchEvent(new Event('scroll')); await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve))); });
  for (const adapter of ALL) {
    it(`[table-scroll-affordance] a table that fits is no tab stop: ${adapter}`, async () => {
      layOut({ width: 600, content: 600 });
      const view = await mountTable(adapter, { ...base, props: { ...texts, ...data } }); await view.act(() => {});
      expect(stop(view)).toEqual([null, null, false, 'none']);
    });
    it(`[table-scroll-affordance] the sides that hide something, also from right to left: ${adapter}`, async () => {
      layOut({ width: 300, content: 600 });
      const view = await mountTable(adapter, { ...base, props: { ...texts, ...data } }); await view.act(() => {});
      expect(stop(view)).toEqual(['0', 'region', true, 'end']);
      await scrollTo(view, 100); expect(view.area.dataset.overflow).toBe('both');
      await scrollTo(view, 300); expect(view.area.dataset.overflow).toBe('start');
      view.host.dir = 'rtl'; await scrollTo(view, 0); expect(view.area.dataset.overflow).toBe('end');
      // The position counts from the edge at which the text starts, so it is negative here.
      await scrollTo(view, -100); expect(view.area.dataset.overflow).toBe('both');
    });
    it(`[table-scroll-affordance] a table that only scrolls up and down is a tab stop as well: ${adapter}`, async () => {
      layOut({ width: 600, content: 600, height: 200, block: 900 });
      const view = await mountTable(adapter, { ...base, props: { ...texts, ...data, maxHeight: '12rem' } }); await view.act(() => {});
      expect(stop(view)).toEqual(['0', 'region', true, 'none']);
    });
    it(`[table-scroll-affordance] the tab stop stays while it holds the focus: ${adapter}`, async () => {
      const sizes = layOut({ width: 300, content: 600 });
      const view = await mountTable(adapter, { ...base, props: { ...texts, ...data } }); await view.act(() => {});
      view.area.focus(); sizes.width = 600; await scrollTo(view, 0);
      expect(document.activeElement).toBe(view.area); expect(stop(view)).toEqual(['0', 'region', true, 'none']);
      await view.act(() => view.area.blur()); expect(stop(view)).toEqual([null, null, false, 'none']);
    });
  }
});

cases('data-table-regions', [
  {
    ...base, name: 'the regions in the order of the document', props: { ...texts, ...choosing, ...count, 'aria-describedby': 'note' }, parts: { toolbar: '<button type="button">New request</button>', footer: '<nav aria-label="Pages">1</nav>', bulk: () => '<button type="button">Withdraw</button>' },
    async check(view) {
      expect([...view.root.children].map(part => part.className)).toEqual(['hw-table-toolbar', 'hw-table-wrap', 'hw-table-footer']);
      expect([...view.root.firstElementChild!.children].map(part => part.className)).toEqual(['hw-table-tools hw-toolbar', 'hw-table-bulk']);
      // The status is there before the first choice, without a text and without the look of the bar.
      const status = view.root.querySelector('.hw-table-bulk > p.hw-table-selected')!;
      expect([status.getAttribute('role'), status.textContent, status.parentElement!.hasAttribute('data-active')]).toEqual(['status', '', false]);
      expect(view.area.contains(view.root.querySelector('nav'))).toBe(false); expect(view.table.getAttribute('aria-describedby')).toBe('note');
      await press(view, boxOf(view, '1042')); expect(view.root.querySelector('.hw-table-selected')).toBe(status); expect(status.textContent).toBe('1 chosen');
    },
  },
  { ...base, name: 'nothing around the table without a region', check(view) { expect([...view.root.children].filter(part => part.textContent || part.matches('.hw-table-wrap')).map(part => part.className)).toEqual(['hw-table-wrap']); expect(view.root.className).toBe('hw-data-table'); } },
]);

cases('data-table-sort-mode', [
  {
    ...base, name: 'a server sorts: the rows keep their order, and one activation is one request', props: { ...texts, locale: undefined, sortMode: 'server' },
    async check(view) {
      await press(view, sortButton(view, 'service'));
      expect(order(view)).toEqual(['1042', '1043', '1041']); expect(attributesOf(view.table, 'thead th', 'aria-sort')).toEqual([null, 'ascending', 'none']);
      expect(sortButton(view, 'service').querySelector('[data-icon]')!.getAttribute('data-icon')).toBe('arrow-up-02');
      expect(view.log.filter(([name]) => name === 'sort')).toEqual([['sort', { sortKey: 'service', sortDirection: 'ascending' }]]); expect(view.log.at(-1)![0]).toBe('sort');
      view.log.length = 0; await press(view, sortButton(view, 'service')); await press(view, sortButton(view, 'fee'));
      expect(view.log.filter(([name]) => name === 'sort').map(([, value]) => value)).toEqual([{ sortKey: 'service', sortDirection: 'descending' }, { sortKey: 'fee', sortDirection: 'ascending' }]);
      await view.update({ rows: [rows[2]!, rows[0]!, rows[1]!] }); expect(order(view)).toEqual(['1041', '1042', '1043']);
    },
  },
  {
    ...base, name: 'the table sorts: the action follows the two states',
    async check(view) {
      await press(view, sortButton(view, 'fee')); expect(order(view)).toEqual(['1041', '1043', '1042']);
      expect(view.log.map(([name]) => name).filter(name => name !== 'sortDirection')).toEqual(['sortKey', 'sort']);
      await press(view, sortButton(view, 'fee')); expect(order(view)).toEqual(['1042', '1043', '1041']); expect(view.log.slice(-2)).toEqual([['sortDirection', 'descending'], ['sort', { sortKey: 'fee', sortDirection: 'descending' }]]);
    },
  },
]);

cases('data-table-selection', [
  {
    ...base, name: 'a box for each row, one for all, and the text with the count', props: { ...texts, ...choosing, ...count }, parts: { bulk: ({ selectedKeys, allSelected }) => `<button type="button" data-act="clear">Clear ${selectedKeys.length} ${allSelected}</button>` },
    async check(view) {
      expect(boxes(view).map(input => [input.className, input.type, input.getAttribute('aria-label'), input.closest('td')!.className, input.closest('label')!.className])).toEqual(rows.map(({ id }) => ['hw-checkbox', 'checkbox', `Choose request ${id}`, 'hw-table-select', 'hw-table-select-target']));
      expect(chooseAll(view).getAttribute('aria-label')).toBe('Choose all requests'); expect(view.root.querySelector('.hw-table-bulk-actions:not([hidden])')).toBeNull();
      await press(view, boxOf(view, '1043'));
      expect(view.log).toEqual([['selectedKeys', ['1043']]]); expect(attributesOf(view.table, 'tbody tr', 'data-selected')).toEqual([null, 'true', null]); expect(view.table.querySelector('[aria-selected]')).toBeNull();
      expect([chooseAll(view).checked, chooseAll(view).indeterminate]).toEqual([false, true]); expect(textsOf(view.root, '.hw-table-selected')).toEqual(['1 chosen']); expect(view.root.querySelector('.hw-table-bulk-actions:not([hidden])')).not.toBeNull();
      await press(view, chooseAll(view));
      expect(view.log.slice(1)).toEqual([['selectedKeys', ['1042', '1043', '1041']]]); expect([chooseAll(view).checked, chooseAll(view).indeterminate]).toEqual([true, false]); expect(textsOf(view.root, '.hw-table-selected')).toEqual(['3 chosen']); expect(boxes(view).every(input => input.checked)).toBe(true);
      await press(view, chooseAll(view)); expect(view.log.at(-1)).toEqual(['selectedKeys', []]); expect(boxes(view).some(input => input.checked)).toBe(false); expect(textsOf(view.root, '.hw-table-selected')).toEqual(['']);
    },
  },
  {
    ...base, name: 'the keys stay with their rows after a sort, and those of other pages stay', props: { ...texts, ...choosing, ...count }, start: { selectedKeys: ['1042', '2001'] },
    async check(view) {
      await press(view, sortButton(view, 'service')); expect(order(view)).toEqual(['1041', '1043', '1042']); expect(boxes(view).map(input => input.checked)).toEqual([false, false, true]);
      await press(view, chooseAll(view)); expect(lastKeys(view)).toEqual(['1041', '1042', '1043', '2001']);
      await view.update({ rows: [{ id: '2001', service: 'Permit', fee: 5 }, { id: '2002', service: 'Visa', fee: 7 }] });
      expect(boxes(view).map(input => input.checked)).toEqual([true, false]); expect(chooseAll(view).indeterminate).toBe(true);
      // Only the rows that are here are added or taken away.
      await press(view, chooseAll(view)); expect(lastKeys(view)).toEqual(['1041', '1042', '1043', '2001', '2002']);
      await press(view, chooseAll(view)); expect(lastKeys(view)).toEqual(['1041', '1042', '1043']);
    },
  },
  {
    ...base, name: 'a row that cannot be chosen is reached and says why', props: { ...texts, ...choosing, selectionName: 'request', getRowDisabledReason: (row: Row) => row.id === '1043' ? 'Closed last year' : undefined, isRowSelectable: (row: Row) => row.id !== '1041' },
    async check(view) {
      const [open, reasoned, off] = ['1042', '1043', '1041'].map(id => boxOf(view, id)) as [HTMLInputElement, HTMLInputElement, HTMLInputElement];
      expect([reasoned.disabled, reasoned.getAttribute('aria-disabled'), reasoned.name, document.getElementById(reasoned.getAttribute('aria-describedby')!)!.textContent]).toEqual([false, 'true', '', 'Closed last year']);
      expect([off.disabled, off.hasAttribute('aria-disabled'), off.hasAttribute('aria-describedby')]).toEqual([true, false, false]); expect([open.disabled, open.name]).toEqual([false, 'request']);
      expect(textsOf(view.table, 'tbody tr:nth-child(2) > th > .hw-table-reason')).toEqual(['Closed last year']);
      reasoned.focus(); expect(document.activeElement).toBe(reasoned); await press(view, reasoned); expect(reasoned.checked).toBe(false); expect(view.log).toEqual([]);
      await press(view, chooseAll(view)); expect(view.log).toEqual([['selectedKeys', ['1042']]]); expect(chooseAll(view).checked).toBe(true);
    },
  },
  {
    ...base, name: 'the focus goes to the box for all rows when the bar goes with it', adapters: ALL, props: { ...texts, ...choosing, ...count }, start: { selectedKeys: ['1042'] }, parts: { bulk: () => '<button type="button" data-act="clear">Clear</button>' },
    async check(view) {
      const button = view.root.querySelector<HTMLButtonElement>('[data-act="clear"]')!;
      if (view.adapter === 'vanilla') { button.focus(); await press(view, button); expect(document.activeElement).toBe(chooseAll(view)); return; }
      // The frameworks: a box in the table empties the choice as well, and then the focus is not in the bar and stays.
      const box = boxOf(view, '1042'); box.focus(); await press(view, box); expect(document.activeElement).toBe(box); expect(view.root.querySelector('.hw-table-bulk-actions')).toBeNull();
    },
  },
]);

describe('[data-table-selection]', () => {
  const chosen = { ...base, form: true, props: { ...texts, ...data, ...choosing, selectionName: 'request' }, start: { selectedKeys: ['1042', '2001'] } };
  for (const adapter of ALL) {
    it(`[data-table-selection] a form submits the choice of all pages, and a reset brings the first one back: ${adapter}`, async () => {
      const view = await mountTable(adapter, chosen), form = view.host as HTMLFormElement;
      const keys = () => new FormData(form).getAll('request').sort();
      expect(keys()).toEqual(['1042', '2001']); expect([...view.root.querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map(input => [input.name, input.value, input.parentElement === view.root])).toEqual([['request', '2001', true]]);
      await press(view, boxOf(view, '1041')); await press(view, boxOf(view, '1042')); expect(keys()).toEqual(['1041', '2001']);
      await view.act(async () => { form.reset(); await new Promise(resolve => setTimeout(resolve)); });
      expect(keys()).toEqual(['1042', '2001']); expect(boxes(view).map(input => input.checked)).toEqual([true, false, false]); expect(lastKeys(view)).toEqual(['1042', '2001']);
    });
    if (adapter !== 'vanilla') it(`[data-table-selection] the content of the bar receives the choice and empties it; the focus goes to the box for all rows: ${adapter}`, async () => {
      let clear = () => {}; const seen: unknown[] = [];
      const view = await mountTable(adapter, { ...chosen, props: { ...chosen.props, ...count }, start: { selectedKeys: ['1042', '1043', '1041'] }, parts: { bulk: selection => { clear = selection.clear; seen.push([...selection.selectedKeys], selection.allSelected); return '<button type="button" id="clear">Clear</button>'; } } });
      expect(seen.slice(-2)).toEqual([['1042', '1043', '1041'], true]);
      view.host.querySelector<HTMLElement>('#clear')!.focus(); await view.act(() => { clear(); });
      expect(view.log).toEqual([['selectedKeys', []]]); expect(view.host.querySelector('.hw-table-bulk-actions')).toBeNull(); expect(document.activeElement).toBe(chooseAll(view));
    });
  }
  for (const adapter of FRAMEWORKS) it(`[data-table-selection] without a key for the rows the table says so: ${adapter}`, async () => {
    await mountTable(adapter, { ...base, props: { caption: 'Requests', emptyMessage: 'No requests', ...data, ...choosing } });
    expect(warnings).toEqual([expect.stringMatching(/"rowKey" when selectionMode is given/)]);
  });
});

cases('data-table-sort-value', [
  {
    ...base, name: 'a function gives the value: ranks, dates, and nothing last in both directions', columns: [reference, { ...state, sortValue: (row: Row) => row.state === 'Open' ? 2 : row.state === '' ? 1 : null }, { key: 'sent', label: 'Sent', sortable: true, sortValue: (row: Row) => row.sent as Date }],
    rows: [{ ...rows[0]!, sent: new Date('2026-03-01') }, { ...rows[1]!, sent: new Date('invalid') }, { ...rows[2]!, sent: new Date('2025-12-31') }],
    adapters: FRAMEWORKS,
    async check(view) {
      await press(view, sortButton(view, 'state')); expect(order(view)).toEqual(['1043', '1042', '1041']); await press(view, sortButton(view, 'state')); expect(order(view)).toEqual(['1042', '1043', '1041']);
      await press(view, sortButton(view, 'sent')); expect(order(view)).toEqual(['1041', '1042', '1043']); await press(view, sortButton(view, 'sent')); expect(order(view)).toEqual(['1042', '1041', '1043']);
    },
  },
  {
    ...base, name: 'rows with the same value keep their order', columns: [reference, { key: 'office', label: 'Office', sortable: true }], rows: ['3', '1', '2'].map(id => ({ id, office: 'Riyadh' })),
    async check(view) { for (let turn = 0; turn < 2; turn++) { await press(view, sortButton(view, 'office')); expect(order(view)).toEqual(['3', '1', '2']); } },
  },
]);

describe('[data-table-sort-announcement]', () => {
  const spoken = { ...base, props: { ...texts, ...data, sortHint: 'The headings sort the table.', loading: false, getSortMessage: (column: { label: string }, direction: string) => `Sorted by ${column.label}, ${direction}` } };
  for (const adapter of ALL) {
    it(`[data-table-sort-announcement] the new order is said once for each activation, and not at the first render: ${adapter}`, async () => {
      const view = await mountTable(adapter, { ...spoken, start: adapter === 'vanilla' ? {} : { sortKey: 'fee', sortDirection: 'ascending' } });
      expect(view.table.caption!.lastElementChild!.className).toBe('hw-sr-only'); expect(view.table.caption!.textContent).toBe('Requests The headings sort the table.');
      await silence(); expect(heard).toEqual([]);
      await press(view, sortButton(view, 'service')); await silence(); expect(heard).toEqual(['Sorted by Service, ascending']);
      await press(view, sortButton(view, 'service')); await silence(); expect(heard).toEqual(['Sorted by Service, ascending', 'Sorted by Service, descending']);
    });
    it(`[data-table-sort-announcement] with a server it is said once the rows have come: ${adapter}`, async () => {
      const server = { ...spoken.props, sortMode: 'server' }, view = await mountTable(adapter, { ...spoken, props: server });
      await press(view, sortButton(view, 'service')); await silence(); expect(heard).toEqual([]);
      await view.update({ rows: [rows[2]!, rows[1]!, rows[0]!] }); await silence(); expect(heard).toEqual(['Sorted by Service, ascending']);
      // The same rows can come back: the end of loading counts as well.
      await press(view, sortButton(view, 'service')); await view.update({ props: { ...server, loading: true } }); await silence(); expect(heard).toHaveLength(1);
      await view.update({ props: { ...server, loading: false } }); await silence(); expect(heard.slice(1)).toEqual(['Sorted by Service, descending']);
    });
  }
  for (const adapter of FRAMEWORKS) it(`[data-table-sort-announcement] an order that the application gives is not said: ${adapter}`, async () => {
    const view = await mountTable(adapter, { ...spoken, props: { ...spoken.props, sortKey: 'service', sortDirection: 'ascending' } });
    await view.update({ props: { ...spoken.props, sortKey: 'service', sortDirection: 'descending' } }); expect(order(view)).toEqual(['1042', '1043', '1041']); expect(view.log).toEqual([]);
    await silence(); expect(heard).toEqual([]);
  });
});

cases('data-table-selection-single', [{
  ...base, name: 'radios with one name, one key in the value', props: { ...texts, selectionMode: 'single', selectionLabel: 'Choose', selectionRequired: true, getRowSelectionLabel: choosing.getRowSelectionLabel, getRowDisabledReason: (row: Row) => row.id === '1041' ? 'Withdrawn' : undefined }, start: { selectedKeys: ['1042'] },
  async check(view) {
    expect(view.table.querySelector('thead .hw-table-select input')).toBeNull(); expect(textsOf(view.table, 'thead .hw-table-select > .hw-sr-only')).toEqual(['Choose']);
    expect(boxes(view).map(input => [input.type, input.className, input.checked, input.required])).toEqual([['radio', 'hw-radio', true, true], ['radio', 'hw-radio', false, true], ['radio', 'hw-radio', false, true]]);
    expect(new Set(boxes(view).slice(0, 2).map(input => input.name)).size).toBe(1); expect(boxes(view)[0]!.name).not.toBe('');
    // The arrow keys choose while they move, so a radio that cannot be chosen is disabled. Its reason is in the row.
    expect([boxes(view)[2]!.disabled, textsOf(view.table, '.hw-table-reason')]).toEqual([true, ['Withdrawn']]);
    await press(view, boxOf(view, '1043')); expect(view.log).toEqual([['selectedKeys', ['1043']]]); expect(attributesOf(view.table, 'tbody tr', 'data-selected')).toEqual([null, 'true', null]); expect(view.root.querySelector('.hw-table-bulk')).toBeNull();
  },
}]);

cases('data-table-expandable-rows', [{
  ...base, name: 'the details open below their row and stay with it', props: { ...texts, ...opening, isRowExpandable: (row: Row) => row.id !== '1041' }, start: { expandedKeys: ['1043'] }, parts: { details: row => `<p>Sent by ${row.id}</p>` },
  async check(view) {
    const open = () => [...view.table.querySelectorAll<HTMLElement>('.hw-table-details')].filter(row => !row.hidden).map(row => [/\d+/.exec(row.previousElementSibling!.querySelector('th')!.textContent!)![0], row.textContent]);
    expect(open()).toEqual([['1043', 'Sent by 1043']]); expect(textsOf(view.table, 'thead .hw-table-expand > .hw-sr-only')).toEqual(['Details']);
    const closed = expander(view, '1042'), opened = expander(view, '1043');
    expect([closed.getAttribute('aria-expanded'), closed.hasAttribute('aria-controls'), closed.matches('.hw-button.hw-icon-button[type="button"]'), closed.dataset.variant, closed.dataset.size]).toEqual(['false', false, true, 'ghost', 'sm']);
    expect(opened.getAttribute('aria-expanded')).toBe('true'); expect(document.getElementById(opened.getAttribute('aria-controls')!)).toBe(opened.closest('tr')!.nextElementSibling); expect(opened.closest('tr')!.nextElementSibling!.querySelector('td')!.colSpan).toBe(4);
    expect(expander(view, '1041')).toBeNull(); expect(view.table.tBodies[0]!.rows[0]!.cells[0]!.className).toBe('hw-table-expand');
    closed.focus(); await press(view, closed); expect(view.log).toEqual([['expandedKeys', ['1042', '1043']]]); expect(document.activeElement).toBe(expander(view, '1042'));
    await press(view, sortButton(view, 'service')); expect(order(view)).toEqual(['1041', '1043', '1042']); expect(open()).toEqual([['1043', 'Sent by 1043'], ['1042', 'Sent by 1042']]);
    await press(view, expander(view, '1043')); expect(open()).toEqual([['1042', 'Sent by 1042']]); expect(view.log.at(-1)).toEqual(['expandedKeys', ['1042']]);
  },
}, {
  ...base, name: 'one button opens and closes the details of all rows', props: { ...texts, ...opening, rowDetailsLabel: undefined, expandAllLabel: 'Details of all requests' }, start: { expandedKeys: ['2001'] }, parts: { details: row => `Sent by ${row.id}` },
  async check(view) {
    const all = view.table.querySelector<HTMLButtonElement>('thead .hw-table-expand button')!;
    expect([all.getAttribute('aria-label'), all.getAttribute('aria-expanded')]).toEqual(['Details of all requests', 'false']);
    await press(view, all); expect(view.log).toHaveLength(1); expect(lastKeys(view)).toEqual(['1041', '1042', '1043', '2001']); expect(all.getAttribute('aria-expanded')).toBe('true');
    await press(view, all); expect(view.log.slice(1)).toEqual([['expandedKeys', ['2001']]]); expect(all.getAttribute('aria-expanded')).toBe('false');
  },
}, {
  ...base, name: 'the button for all rows reports nothing while no row opens', props: { ...texts, ...opening, rowDetailsLabel: undefined, expandAllLabel: 'Details of all requests', isRowExpandable: () => false }, parts: { details: row => `Sent by ${row.id}` },
  async check(view) { const all = view.table.querySelector<HTMLButtonElement>('thead .hw-table-expand button')!; await press(view, all); expect(view.log).toEqual([]); expect(all.getAttribute('aria-expanded')).toBe('false'); },
}]);

cases('data-table-sticky-header', [
  { ...base, name: 'the attributes of the header, the totals and the height', kinds: BOTH, columns: [{ ...reference, footer: 'Total' }, { ...fee, footer: '340' }], props: { ...texts, stickyHeader: true, stickyFooter: true, maxHeight: '20rem' }, check(view) { expect([view.table.dataset.stickyHeader, view.table.dataset.stickyFooter, view.area.dataset.maxHeight, view.area.style.getPropertyValue('--hw-table-max-block-size')]).toEqual(['true', 'true', 'true', '20rem']); } },
]);

cases('data-table-loading', [
  {
    ...base, name: 'placeholders while there are no rows', kinds: BOTH, adapters: ALL, rows: [], props: { ...texts, loading: true, skeletonRows: 2, responsive: 'stack' },
    async check(view, kind) {
      expect([view.table.dataset.loading, view.table.getAttribute('aria-busy')]).toEqual(['true', 'true']); const lines = [...view.table.tBodies[0]!.rows].filter(row => !row.hidden);
      expect(lines.map(row => [...row.cells].map(cell => cell.querySelector(':scope > .hw-skeleton[data-variant="text"][aria-hidden="true"]') !== null))).toEqual([[true, true, true], [true, true, true]]); expect(lines.map(row => row.textContent).join()).not.toContain('No requests');
      expect(textsOf(lines[0]!, '.hw-table-cell-label')).toEqual(['Reference', 'Service', 'Fee']);
      await view.update({ rows, props: { ...texts, ...kind === 'DataTable' && data, responsive: 'stack', skeletonRows: 2, loading: false } });
      expect(order(view)).toEqual(['1042', '1043', '1041']); expect(view.table.querySelector('.hw-skeleton')).toBeNull(); expect(view.table.hasAttribute('aria-busy')).toBe(false);
    },
  },
  {
    ...base, name: 'rows that are there stay, and the focus as well', props: { ...texts, loading: false },
    async check(view) {
      const button = sortButton(view, 'service'); button.focus(); await view.update({ props: { ...texts, ...data, loading: true } });
      expect(order(view)).toEqual(['1042', '1043', '1041']); expect(view.table.querySelector('.hw-skeleton')).toBeNull(); expect([view.table.dataset.loading, view.table.getAttribute('aria-busy')]).toEqual(['true', 'true']);
      expect(document.activeElement).toBe(button); await press(view, button); expect(order(view)).toEqual(['1041', '1043', '1042']); expect(document.activeElement).toBe(button);
    },
  },
]);
describe('[data-table-loading]', () => {
  for (const adapter of ALL) it(`[data-table-loading] the message is said when loading begins: ${adapter}`, async () => {
    const props = { ...texts, ...data, loadingMessage: 'Loading requests' }, view = await mountTable(adapter, { ...base, props: { ...props, loading: false } });
    await silence(); expect(heard).toEqual([]);
    await view.update({ props: { ...props, loading: true } }); await silence(); expect(heard).toEqual(['Loading requests']);
  });
});

cases('table-column-width-and-wrapping', [
  {
    ...base, name: 'the widths add up in a fixed table', columns: [{ ...reference, width: '8rem' }, { ...service, minWidth: '12rem', width: '30%' }, { ...fee, nowrap: true }], props: { ...texts, ...choosing, layout: 'fixed' },
    check(view) {
      expect([...view.table.querySelectorAll<HTMLElement>('col')].map(col => col.className || col.style.getPropertyValue('--hw-table-column-size'))).toEqual(['hw-table-control', '8rem', '30%', '']);
      expect([...view.table.tHead!.rows[0]!.cells].map(cell => cell.style.getPropertyValue('--hw-table-column-min-size'))).toEqual(['', '', '12rem', '']);
      expect(view.table.style.getPropertyValue('--hw-table-min-size')).toBe('calc(var(--hw-table-control-inline-size, 3rem) + 8rem + 12rem + 8rem)');
      expect(view.table.dataset.layout).toBe('fixed'); expect(attributesOf(view.table, 'thead th:not(.hw-table-select)', 'data-wrap')).toEqual(['true', 'true', null]); expect(attributesOf(view.table, 'tbody tr:first-child > *', 'data-nowrap')).toEqual([null, null, null, 'true']);
    },
  },
  { ...base, name: 'no list of columns without a width', kinds: BOTH, props: { ...texts, layout: 'auto' }, check(view) { expect(view.table.querySelector('colgroup')).toBeNull(); expect(view.table.hasAttribute('data-layout')).toBe(false); } },
]);

cases('table-missing-value', [
  {
    ...base, name: 'a word for what is missing: 0 and false are values', kinds: BOTH, columns: [reference, { ...fee, missingMessage: 'No fee yet' }, { ...state, sortable: true }], rows: [{ id: '1', fee: 0, state: false }, { id: '2', fee: null, state: '' }, { id: '3', state: 'Open' }], props: { ...texts, missingMessage: 'Not provided' },
    async check(view, kind) {
      expect([...view.table.tBodies[0]!.rows].map(row => [...row.cells].slice(1).map(cell => cell.querySelector('.hw-table-missing') ? `(${cell.textContent})` : cell.textContent))).toEqual([['0', 'false'], ['(No fee yet)', '(Not provided)'], ['(No fee yet)', 'Open']]);
      if (kind === 'Table') return;
      for (const last of [['1', '3', '2'], ['3', '1', '2']]) { await press(view, sortButton(view, 'state')); expect(order(view)).toEqual(last); }
    },
  },
  { ...base, name: 'without the word the cell stays empty', kinds: BOTH, columns: [reference, { key: 'state', label: 'State' }], check(view) { expect(textsOf(view.table, 'tbody td')).toEqual(['Open', '', '']); expect(view.table.querySelector('.hw-table-missing')).toBeNull(); } },
]);

cases('table-footer-totals', [
  {
    ...base, name: 'the totals follow their columns and take no part in the rows', kinds: BOTH, columns: [{ ...reference, footer: 'Total' }, service, { ...fee, footer: rows => `<b>${rows.reduce((sum, row) => sum + Number(row.fee), 0)}</b>` }], props: { ...texts, responsive: 'stack' },
    async check(view, kind) {
      const [title, middle, sum] = view.table.tFoot!.rows[0]!.cells;
      expect([title!.localName, title!.getAttribute('scope'), title!.textContent, middle!.textContent, sum!.dataset.numeric, sum!.querySelector('b')!.textContent, sum!.querySelector('.hw-table-cell-label')!.textContent]).toEqual(['th', 'row', 'Total', '', 'true', '340', 'Fee']);
      if (kind === 'DataTable') { await press(view, sortButton(view, 'fee')); expect(order(view)).toEqual(['1041', '1043', '1042']); expect(view.table.lastElementChild).toBe(view.table.tFoot); }
    },
  },
  { ...base, name: 'no totals without rows, and no box beside them', columns: [{ ...reference, footer: 'Total' }, { ...fee, footer: '340' }], props: { ...texts, ...choosing }, check(view) { expect(textsOf(view.table, 'tfoot > tr > *')).toEqual(['', 'Total', '340']); expect(view.table.querySelector('tfoot input')).toBeNull(); } },
  { ...base, name: 'an empty table has none', kinds: BOTH, rows: [], columns: [{ ...reference, footer: 'Total' }], adapters: FRAMEWORKS, check(view) { expect(view.table.tFoot).toBeNull(); } },
]);

cases('table-caption-options', [
  {
    ...base, name: 'a hidden caption still names the table and its area', kinds: BOTH, props: { ...texts, captionHidden: true },
    check(view) { expect(view.table.caption!.className).toBe('hw-sr-only'); expect(view.table.caption!.textContent).toBe('Requests'); expect(named(view.area)).toBe('Requests'); expect(view.table.hasAttribute('aria-labelledby')).toBe(false); },
  },
  {
    ...base, name: 'the description describes and does not name', kinds: BOTH, props: { ...texts, description: 'Of the last month', 'aria-describedby': 'note' },
    check(view) {
      expect([...view.table.caption!.children].map(part => [part.className, part.textContent])).toEqual([['hw-table-caption-title', 'Requests'], ['hw-table-description', 'Of the last month']]);
      expect([named(view.table), named(view.area)]).toEqual(['Requests', 'Requests']); expect(view.table.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)?.textContent ?? id)).toEqual(['note', 'Of the last month']);
    },
  },
  { ...base, name: 'both with content of the application', kinds: BOTH, props: { ...texts }, parts: { caption: 'Requests of <b>Riyadh</b>', description: 'Updated <b>daily</b>' }, check(view) { expect(named(view.area)).toBe('Requests of Riyadh'); expect(view.table.querySelectorAll('caption b')).toHaveLength(2); } },
]);

const grouped = [{ id: '1', service: 'Beta', day: 'Tomorrow' }, { id: '2', service: 'Zeta', day: 'Today' }, { id: '3', service: 'Alpha', day: 'Tomorrow' }, { id: '4', service: 'Eta', day: 'Today' }];
cases('table-row-groups', [
  {
    ...base, name: 'the groups keep their order and a sort stays inside them', kinds: BOTH, rows: grouped, columns: [reference, service], props: { ...texts, getRowGroup: (row: Row) => row.day as string }, parts: { group: (group, rows) => `${group}, ${rows.length}` },
    async check(view, kind) {
      expect(textsOf(view.table, 'tbody > .hw-table-group > th[scope="rowgroup"][colspan="2"]')).toEqual(['Tomorrow, 2', 'Today, 2']); expect(view.table.tBodies).toHaveLength(2); expect(order(view)).toEqual(['1', '3', '2', '4']);
      if (kind === 'DataTable') { await press(view, sortButton(view, 'service')); expect(order(view)).toEqual(['3', '1', '4', '2']); expect(textsOf(view.table, '.hw-table-group')).toEqual(['Tomorrow, 2', 'Today, 2']); }
    },
  },
  {
    ...base, name: 'a group closes; its rows stay chosen and are chosen with all the others', rows: grouped, columns: [reference, service], props: { ...texts, ...choosing, getRowGroup: (row: Row) => row.day as string, collapsibleGroups: true }, start: { collapsedGroups: ['Today'], selectedKeys: ['2'] },
    async check(view) {
      const toggles = () => [...view.table.querySelectorAll<HTMLButtonElement>('.hw-table-group > th > button.hw-table-group-toggle[type="button"]')].map(button => [button.textContent, button.getAttribute('aria-expanded')]);
      expect(toggles()).toEqual([['Tomorrow', 'true'], ['Today', 'false']]); expect(order(view)).toEqual(['1', '3']); expect(chooseAll(view).indeterminate).toBe(true);
      await press(view, chooseAll(view)); expect(view.log).toHaveLength(1); expect(lastKeys(view)).toEqual(['1', '2', '3', '4']);
      const first = view.table.querySelector<HTMLButtonElement>('.hw-table-group-toggle')!; first.focus(); await press(view, first);
      expect(view.log.at(-1)).toEqual(['collapsedGroups', ['Today', 'Tomorrow']]); expect(order(view)).toEqual([]); expect(document.activeElement).toBe(first);
      await press(view, first); expect(view.log.at(-1)).toEqual(['collapsedGroups', ['Today']]); expect(boxOf(view, '1').checked).toBe(true);
    },
  },
]);

/** Rows that the application writes itself: children in React, the default slot in Vue, two directives in Angular. */
describe('[table-angular-own-rows]', () => {
  const body = '<caption>Requests</caption><thead><tr><th scope="col">Reference</th><th scope="col">Service</th></tr></thead><tbody><tr><th scope="row">1042</th><td>Passport</td></tr></tbody>';
  it.each([['plain', {}], ['with every option', { variant: 'striped', size: 'lg', dividers: 'none', stickyHeader: true, responsive: 'stack', stackAt: 'md', container: false, maxHeight: '20rem' }]] as const)('[table-angular-own-rows] the markup is the one of Table in React and Vue: %s', async (_, options) => {
    const shapes = Object.fromEntries((await ownRows(body, options)).map(([adapter, area]) => [adapter, shapeOf(area)]));
    expect(shapes.angular).toBe(shapes.react); expect(shapes.vue).toBe(shapes.react);
    expect(shapes.angular).toContain('role="region" '); expect(shapes.angular).toContain(' aria-labelledby="id-1"'); expect(shapes.angular).toContain('<caption id="id-1">Requests');
  });
  it('[table-angular-own-rows] the area is a tab stop only while something is hidden, and a name of the application wins', async () => {
    const sizes = layOut({ width: 600, content: 600 });
    const [[, area]] = (await ownRows(body, {}, ['angular'])) as [[string, HTMLElement]]; const stop = () => [area.getAttribute('tabindex'), area.getAttribute('role'), area.hasAttribute('aria-labelledby'), area.dataset.overflow];
    expect(stop()).toEqual([null, null, false, 'none']);
    sizes.width = 300; area.dispatchEvent(new Event('scroll')); await vi.waitFor(() => expect(stop()).toEqual(['0', 'region', true, 'end']));
    expect(named(area)).toBe('Requests');
  });
  it('[table-angular-own-rows] the variant of 0.3 is reported', async () => { await ownRows(body, { variant: 'bordered' }, ['angular']); expect(warnings).toEqual([expect.stringMatching(/hwTable has no variant "bordered"/)]); });
});

cases('data-table-sort-start', [{
  ...base, name: 'the first direction of a column, and the name of its button', columns: [reference, { ...fee, sortStart: 'descending' }, service], props: { ...texts, getSortLabel: (column: { label: string }, direction: string) => `Sort by ${column.label}, ${direction}` }, adapters: ALL,
  async check(view) {
    const name = () => sortButton(view, 'fee').getAttribute('aria-label');
    if (view.adapter !== 'vanilla') expect(name()).toBe('Sort by Fee, descending'); expect(sortButton(view, 'fee').querySelector('[data-icon]')!.getAttribute('data-icon')).toBe('arrow-data-transfer-vertical');
    await press(view, sortButton(view, 'fee')); expect(order(view)).toEqual(['1042', '1043', '1041']); expect(view.log.at(-1)).toEqual(['sort', { sortKey: 'fee', sortDirection: 'descending' }]); if (view.adapter !== 'vanilla') expect(name()).toBe('Sort by Fee, ascending');
    await press(view, sortButton(view, 'fee')); expect(order(view)).toEqual(['1041', '1043', '1042']);
    await press(view, sortButton(view, 'service')); expect(view.log.at(-1)).toEqual(['sort', { sortKey: 'service', sortDirection: 'ascending' }]);
  },
}]);

cases('data-table-sticky-columns', [
  {
    ...base, name: 'the first and the last column, with the boxes beside them', columns: [{ ...reference, sticky: 'start', footer: 'Total' }, service, { ...fee, sticky: 'end' }], props: { ...texts, ...choosing },
    check(view) { for (const row of view.table.rows) expect([...row.cells].map(cell => cell.dataset.sticky ?? ''), row.innerHTML).toEqual(['start', 'start', '', 'end']); },
  },
  { ...base, name: 'any other column is reported', kinds: BOTH, adapters: FRAMEWORKS, warns: /"sticky" of the column "service" has no effect/, columns: [reference, { ...service, sticky: 'start' }, fee], check(view) { expect(view.table.querySelector('[data-sticky]')).toBeNull(); } },
]);

cases('data-table-empty-region', [
  { ...base, name: 'content in place of the text', kinds: BOTH, rows: [], props: { caption: 'Requests', rowKey: texts.rowKey, ...{ emptyMessage: undefined } }, parts: { empty: '<div class="hw-empty-state" data-variant="plain"><h3>Nothing here yet</h3></div>' }, check(view) { const cell = view.table.tBodies[0]!.rows[0]!.cells[0]!; expect([cell.className, cell.colSpan, cell.textContent]).toEqual(['hw-table-empty', 3, 'Nothing here yet']); expect(view.table.tHead!.rows).toHaveLength(1); } },
  { ...base, name: 'the text without it', kinds: BOTH, rows: [], check(view) { const cell = view.table.tBodies[0]!.rows[0]!.cells[0]!; expect([cell.className, cell.colSpan, cell.textContent]).toEqual(['', 3, 'No requests']); } },
]);

cases('data-table-row-click', [{
  ...base, name: 'a press on a row goes to its link', kinds: BOTH, adapters: ALL, columns: [{ ...reference, cell: row => `<a href="#request-${row.id}">${row.id}</a>` }, service, { key: 'actions', label: 'Actions', cell: () => '<button type="button">Withdraw</button><label>Mark<input type="checkbox"></label>' }], props: { ...texts, clickableRows: true },
  async check(view) {
    const pressed: string[] = [], opened = vi.spyOn(window, 'open').mockImplementation(() => null); view.table.addEventListener('click', event => { const link = (event.target as Element).closest('a'); if (link) { event.preventDefault(); pressed.push(link.getAttribute('href')!); } });
    const row = view.table.tBodies[0]!.rows[1]!, cell = row.cells[1]!; expect(view.table.dataset.clickableRows).toBe('true'); expect([row.hasAttribute('role'), row.hasAttribute('tabindex')]).toEqual([false, false]);
    await press(view, cell); expect(pressed).toEqual(['#request-1043']);
    for (const init of [{ ctrlKey: true }, { metaKey: true }]) await view.act(() => cell.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init })));
    await view.act(() => cell.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 })));
    expect(pressed).toHaveLength(1); expect(opened.mock.calls).toEqual(Array.from({ length: 3 }, () => [expect.stringMatching(/#request-1043$/), '_blank', 'noopener']));
    // A control in the row is pressed for its own sake, and marked text is copied.
    await press(view, row.querySelector('button')!); await press(view, row.querySelector('label')!);
    getSelection()!.selectAllChildren(cell); await press(view, cell); getSelection()!.removeAllRanges();
    expect(pressed).toHaveLength(1); await press(view, cell); expect(pressed).toHaveLength(2);
  },
}, {
  ...base, name: 'a row without a link is reported', kinds: BOTH, adapters: FRAMEWORKS, rows: rows.slice(0, 1), warns: /the row "1042.*has no link/, props: { ...texts, clickableRows: true },
}]);
