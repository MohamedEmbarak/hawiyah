import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, shallowRef } from 'vue';
import type { App, Component } from 'vue';
import { Accordion, Calendar, Carousel, CheckboxGroup, Collapsible, Combobox, DataTable, DateFields, Feedback, FilterGroup, FilterPanel, Menu, MultiSelect, Pagination, PasswordField, Popover, PortalHeader, RangeSlider, SiteVerification, TagInput, ToggleGroup, TreeView } from '../src/index.js';
import type { FeedbackValue } from '../src/index.js';
import { reach } from '../../core/test/fixtures/reader-focus.js';

// Two changes in one task: nothing renders between them, so the second one has to build on the value that the first asked for.
// The React counterpart has the same ids.
const apps: App[] = []; let container: HTMLDivElement; const heard: unknown[] = [];
beforeEach(() => { heard.length = 0; vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
const all = <T extends HTMLElement>(selector: string) => Array.from(container.querySelectorAll<T>(selector));
const click = (selector: string, index = 0) => () => all(selector)[index]!.click();
const type = (selector: string, index: number, value: string) => () => { const control = all<HTMLInputElement | HTMLTextAreaElement>(selector)[index]!; control.value = value; control.dispatchEvent(new Event('input', { bubbles: true })); };
const checked = () => all<HTMLInputElement>('input[type="checkbox"]').filter(box => box.checked).map(box => box.value);
/** A tag that the reader types and adds with Enter. */
const add = (tag: string) => () => { const input = '.hw-tag-input > input'; type(input, 0, tag)(); all(input)[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); };
const press = (selector: string, key: string) => () => { all(selector)[0]!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); };
/** The first day of the month that the calendar shows. */
const shownMonth = () => `2026-0${['January 2026', 'February 2026', 'March 2026'].indexOf(all('.hw-calendar-heading [aria-live]')[0]!.textContent!) + 1}-01`;
/** The ISO date that the three inputs show. */
const typedDate = () => { const [day, month, year] = all<HTMLInputElement>('.hw-date-fields .hw-input').map(input => input.value.padStart(2, '0')); return `${year}-${month}-${day}`; };

interface Case {
  view: Component; props: Record<string, unknown>; /** The bound state, `modelValue` or the name of the state. */ state: string; start: unknown;
  /** Two changes that a reader can make, what they report in one task, and what the second reports when it stands alone. */
  changes: [() => void, () => void]; reports: [unknown, unknown]; alone: unknown; shown: () => unknown;
  slots?: Record<string, (scope: never) => unknown>;
}
const options = [{ value: 'sms', label: 'SMS' }, { value: 'mail', label: 'Email' }], answer = (comment: string, reasons: string[]): FeedbackValue => ({ helpful: true, comment, reasons });
const cases: Record<string, Case> = {
  Accordion: { view: Accordion, state: 'expanded', start: [], props: { items: ['a', 'b'].map(item => ({ value: item, title: item, content: item })) },
    changes: [click('summary'), click('summary', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all<HTMLDetailsElement>('details').filter(item => item.open).map(item => item.querySelector('summary')!.textContent) },
  TreeView: { view: TreeView, state: 'expanded', start: [], props: { label: 'Files', getExpandLabel: () => 'Open', getCollapseLabel: () => 'Close', items: ['a', 'b'].map(id => ({ id, label: id, children: [{ id: `${id}1`, label: `${id}1` }] })) },
    changes: [click('.hw-tree-toggle'), click('.hw-tree-toggle', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all('[aria-expanded="true"]').map(item => item.textContent) },
  ToggleGroup: { view: ToggleGroup, state: 'modelValue', start: [], props: { multiple: true, label: 'Channels', name: 'channel', options },
    changes: [click('fieldset button'), click('fieldset button', 1)], reports: [['sms'], ['sms', 'mail']], alone: ['mail'], shown: () => all<HTMLInputElement>('input[name="channel"]').map(input => input.value) },
  MultiSelect: { view: MultiSelect, state: 'modelValue', start: [], props: { label: 'Channels', searchLabel: 'Search', emptyMessage: 'None', getResultsMessage: String, options },
    changes: [click('input[type="checkbox"]'), click('input[type="checkbox"]', 1)], reports: [['sms'], ['sms', 'mail']], alone: ['mail'], shown: checked },
  CheckboxGroup: { view: CheckboxGroup, state: 'modelValue', start: [], props: { legend: 'Channels', name: 'channel', options },
    changes: [click('input[type="checkbox"]', 1), click('input[type="checkbox"]')], reports: [['mail'], ['sms', 'mail']], alone: ['sms'], shown: checked },
  TagInput: { view: TagInput, state: 'modelValue', start: ['a', 'b', 'c'], props: { label: 'Tags', getRemoveLabel: (tag: string) => `Remove ${tag}` },
    changes: [click('.hw-chip button'), click('.hw-chip button', 1)], reports: [['b', 'c'], ['c']], alone: ['a', 'c'], shown: () => all('.hw-chip').map(item => item.textContent) },
  'TagInput, typed': { view: TagInput, state: 'modelValue', start: ['a'], props: { label: 'Tags', getRemoveLabel: (tag: string) => `Remove ${tag}` },
    changes: [add('b'), add('c')], reports: [['a', 'b'], ['a', 'b', 'c']], alone: ['a', 'c'], shown: () => all('.hw-chip').map(item => item.textContent) },
  DateFields: { view: DateFields, state: 'modelValue', start: '2026-03-05', props: { label: 'Birth date', dayLabel: 'Day', monthLabel: 'Month', yearLabel: 'Year', incompleteMessage: 'Incomplete', invalidMessage: 'Invalid' },
    changes: [type('.hw-date-fields .hw-input', 0, '7'), type('.hw-date-fields .hw-input', 1, '4')], reports: ['2026-03-07', '2026-04-07'], alone: '2026-04-05', shown: typedDate },
  RangeSlider: { view: RangeSlider, state: 'modelValue', start: [10, 90], props: { label: 'Price', lowerLabel: 'From', upperLabel: 'To' },
    changes: [type('input[type="range"]', 0, '20'), type('input[type="range"]', 1, '80')], reports: [[20, 90], [20, 80]], alone: [10, 80], shown: () => all<HTMLInputElement>('input[type="range"]').map(input => input.valueAsNumber) },
  Feedback: { view: Feedback, state: 'modelValue', start: answer('', []), props: { label: 'Useful?', yesLabel: 'Yes', noLabel: 'No', commentLabel: 'Comment', submitLabel: 'Send', successMessage: 'Thanks', reasonsLabel: 'Reasons', yesReasons: [{ value: 'clear', label: 'Clear' }] },
    changes: [click('input[type="checkbox"]'), type('textarea', 0, 'Thanks')], reports: [answer('', ['clear']), answer('Thanks', ['clear'])], alone: answer('Thanks', []), shown: () => answer(all<HTMLTextAreaElement>('textarea')[0]!.value, checked()) },
};
/** Two requests, of which one row or several can be chosen, opened or folded away. */
const requests = { caption: 'Requests', columns: [{ key: 'name', label: 'Name' }], rows: [{ name: 'a' }, { name: 'b' }], rowKey: (row: Record<string, unknown>) => String(row.name) };
Object.assign(cases, {
  'DataTable, choice': { view: DataTable, state: 'selectedKeys', start: [], props: { ...requests, selectionMode: 'multiple', getRowSelectionLabel: (row: Record<string, unknown>) => `Choose ${row.name}`, selectAllLabel: 'All' },
    changes: [click('tbody input'), click('tbody input', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all('tr[data-selected]').map(row => row.querySelector('th, td:last-child')!.textContent) },
  'DataTable, details': { view: DataTable, state: 'expandedKeys', start: [], props: { ...requests, getRowDetailsLabel: (row: Record<string, unknown>) => `Details of ${row.name}`, rowDetailsLabel: 'Details' }, slots: { 'row-details': ({ row }: { row: Record<string, unknown> }) => String(row.name) },
    changes: [click('tbody button'), click('tbody button', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all('.hw-table-details:not([hidden])').map(row => row.textContent) },
  'DataTable, groups': { view: DataTable, state: 'collapsedGroups', start: [], props: { ...requests, getRowGroup: (row: Record<string, unknown>) => String(row.name), collapsibleGroups: true },
    changes: [click('[aria-expanded]'), click('[aria-expanded]', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all('[aria-expanded="false"]').map(button => button.textContent) },
} satisfies Record<string, Case>);
function mount({ view, props, state, start, slots }: Case, controlled = true, accept = true) {
  const value = shallowRef(start), initial = state === 'modelValue' ? 'defaultValue' : `default${state[0]!.toUpperCase()}${state.slice(1)}`;
  container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render: () => h(view, { ...props, ...(controlled ? { [state]: value.value } : { [initial]: start }), [`onUpdate:${state}`]: (next: unknown) => { heard.push(next); if (accept) value.value = next; } }, slots) });
  apps.push(app); app.mount(container);
}
/** Waits for the render, and until the clock has moved: Vue drops an event of the millisecond in which a listener was attached
 * when another listener has seen it first, such as the one on the root of Pagination. No reader is that fast, a test is. */
const settled = async () => { await nextTick(); await nextTick(); const rendered = Date.now(); while (Date.now() === rendered) await new Promise(resolve => setTimeout(resolve)); };

describe.each(Object.entries(cases))('%s', (_, item) => {
  it.each([true, false])('[TWO-01] the second of two changes in one task builds on the first (controlled: %s)', async controlled => {
    mount(item, controlled); await settled(); for (const change of item.changes) change(); await settled();
    expect(heard).toEqual(item.reports); expect(item.shown()).toEqual(item.reports[1]);
  });
  it('[TWO-02] a change that the application does not accept is not shown and not the base of the next one', async () => {
    mount(item, true, false); await settled(); const start = item.shown(); item.changes[0](); await settled(); expect(item.shown()).toEqual(start); item.changes[1](); await settled();
    expect(heard).toEqual([item.reports[0], item.alone]); expect(item.shown()).toEqual(start);
  });
});

describe('a switch and a step', () => {
  const names = { previousLabel: 'Previous', nextLabel: 'Next' };
  const twice: Record<string, Case> = {
    Popover: { view: Popover, state: 'open', start: false, props: { label: 'Help', triggerLabel: 'Help' }, changes: [click('[aria-expanded]'), click('[aria-expanded]')], reports: [true, false], alone: true, shown: () => !all('.hw-popover-panel')[0]!.hidden },
    Menu: { view: Menu, state: 'open', start: false, props: { label: 'Actions', triggerLabel: 'Actions', items: [{ value: 'edit', label: 'Edit' }] }, changes: [click('[aria-expanded]'), click('[aria-expanded]')], reports: [true, false], alone: true, shown: () => !all('[role="menu"]')[0]!.hidden },
    Combobox: { view: Combobox, state: 'open', start: false, props: { label: 'City', options, emptyMessage: 'None', getResultsMessage: String }, changes: [() => reach(all('[role="combobox"]')[0]!), press('[role="combobox"]', 'Escape')], reports: [true, false], alone: true, shown: () => all('[role="combobox"]')[0]!.getAttribute('aria-expanded') === 'true' },
    Collapsible: { view: Collapsible, state: 'open', start: false, props: { label: 'More' }, changes: [click('summary'), click('summary')], reports: [true, false], alone: true, shown: () => all<HTMLDetailsElement>('details')[0]!.open },
    SiteVerification: { view: SiteVerification, state: 'open', start: false, props: { label: 'Official', detailsLabel: 'How to check', domainLabel: 'Domain', domainDescription: 'Ends with gov.sa', httpsLabel: 'HTTPS', httpsDescription: 'Encrypted' }, changes: [click('summary'), click('summary')], reports: [true, false], alone: true, shown: () => all<HTMLDetailsElement>('details')[0]!.open },
    FilterGroup: { view: FilterGroup, state: 'open', start: false, props: { label: 'Status' }, changes: [click('summary'), click('summary')], reports: [true, false], alone: true, shown: () => all<HTMLDetailsElement>('details')[0]!.open },
    FilterPanel: { view: FilterPanel, state: 'open', start: false, props: { label: 'Requests', filterLabel: 'Filters', applyLabel: 'Apply' }, changes: [click('[aria-expanded]'), click('[aria-expanded]')], reports: [true, false], alone: true, shown: () => all('form')[0]!.dataset.open === 'true' },
    PasswordField: { view: PasswordField, state: 'visible', start: false, props: { label: 'Password', showLabel: 'Show', hideLabel: 'Hide' }, changes: [click('.hw-password-toggle'), click('.hw-password-toggle')], reports: [true, false], alone: true, shown: () => all<HTMLInputElement>('input')[0]!.type === 'text' },
    PortalHeader: { view: PortalHeader, state: 'open', start: false, props: { brand: 'Portal', navigationLabel: 'Main', menuLabel: 'Menu', links: [{ label: 'Home', href: '#home' }] }, changes: [click('.hw-portal-menu-toggle'), click('.hw-portal-menu-toggle')], reports: [true, false], alone: true, shown: () => all('.hw-portal-menu-toggle')[0]!.getAttribute('aria-expanded') === 'true' },
    Carousel: { view: Carousel, state: 'index', start: 0, props: { label: 'News', ...names, indicatorsLabel: 'Slides', emptyLabel: 'None', getSlideLabel: String, slides: ['A', 'B', 'C'].map(id => ({ id, content: id })) }, changes: [click('[data-hw-next]'), click('[data-hw-next]')], reports: [1, 2], alone: 1, shown: () => all('.hw-carousel-slide').findIndex(slide => !slide.hidden) },
    Calendar: { view: Calendar, state: 'month', start: '2026-01-15', props: { label: 'Date', locale: 'en-GB', ...names }, changes: [click('.hw-calendar-next'), click('.hw-calendar-next')], reports: ['2026-02-01', '2026-03-01'], alone: '2026-02-01', shown: shownMonth },
    Pagination: { view: Pagination, state: 'page', start: 1, props: { label: 'Pages', ...names, getPageLabel: String, getGapLabel: (start: number, end: number) => `${start} to ${end}`, jumpLabel: 'Page', goLabel: 'Go', totalPages: 5 }, changes: [click('[data-hw-next]'), click('[data-hw-next]')], reports: [2, 3], alone: 2, shown: () => Number(all('[aria-current="page"]')[0]!.textContent) },
    DataTable: { view: DataTable, state: 'sortDirection', start: 'ascending', props: { caption: 'Requests', locale: 'en-GB', emptyMessage: 'None', columns: [{ key: 'name', label: 'Name', sortable: true }], rows: [{ name: 'A' }], defaultSortKey: 'name' }, changes: [click('th button'), click('th button')], reports: ['descending', 'ascending'], alone: 'descending', shown: () => all('th')[0]!.getAttribute('aria-sort') },
  };
  it.each(Object.entries(twice).flatMap(([name, item]) => [true, false].map(controlled => [name, controlled, item] as const)))('[TWO-03] %s: two presses in one task are two changes (controlled: %s)', async (_, controlled, item) => {
    mount(item, controlled); await settled(); for (const change of item.changes) change(); await settled();
    expect(heard).toEqual(item.reports); expect(item.shown()).toEqual(item.reports[1]);
  });
});
