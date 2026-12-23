// @vitest-environment jsdom
import { act, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Accordion, Calendar, Carousel, CheckboxGroup, Collapsible, Combobox, DataTable, DateFields, Feedback, FilterGroup, FilterPanel, Menu, MultiSelect, Pagination, PasswordField, Popover, PortalHeader, RangeSlider, SiteVerification, TagInput, ToggleGroup, TreeView } from './src/index.js';
import type { FeedbackValue } from './src/index.js';
import { reach } from '../core/test/fixtures/reader-focus.js';

// Two changes in one task: nothing renders between them, so the second one has to build on the value that the first asked for.
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement, root: Root;
beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); });
const all = <T extends HTMLElement>(selector: string) => Array.from(container.querySelectorAll<T>(selector));
const click = (selector: string, index = 0) => () => all(selector)[index]!.click();
const type = (selector: string, index: number, value: string) => () => {
  const control = all<HTMLInputElement | HTMLTextAreaElement>(selector)[index]!; Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), 'value')!.set!.call(control, value); control.dispatchEvent(new Event('input', { bubbles: true }));
};
const checked = () => all<HTMLInputElement>('input[type="checkbox"]').filter(box => box.checked).map(box => box.value);
/** A tag that the reader types and adds with Enter. */
const add = (tag: string) => () => { const input = '.hw-tag-input > input'; type(input, 0, tag)(); all(input)[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); };
const press = (selector: string, key: string) => () => { all(selector)[0]!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); };
/** The first day of the month that the calendar shows. */
const shownMonth = () => `2026-0${['January 2026', 'February 2026', 'March 2026'].indexOf(all('.hw-calendar-heading [aria-live]')[0]!.textContent!) + 1}-01`;
/** The ISO date that the three inputs show. */
const typedDate = () => { const [day, month, year] = all<HTMLInputElement>('.hw-date-fields .hw-input').map(input => input.value.padStart(2, '0')); return `${year}-${month}-${day}`; };

/** `value` is given while the application controls the component, `initial` otherwise. */
type State = { value?: never; initial?: never };
interface Case {
  view: (state: State, changed: (next: unknown) => void) => ReactNode; start: unknown;
  /** Two changes that a reader can make, what they report in one task, and what the second reports when it stands alone. */
  changes: [() => void, () => void]; reports: [unknown, unknown]; alone: unknown; shown: () => unknown;
}
const options = [{ value: 'sms', label: 'SMS' }, { value: 'mail', label: 'Email' }], answer = (comment: string, reasons: string[]): FeedbackValue => ({ helpful: true, comment, reasons });
const cases: Record<string, Case> = {
  Accordion: { start: [], changes: [click('summary'), click('summary', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all<HTMLDetailsElement>('details').filter(item => item.open).map(item => item.querySelector('summary')!.textContent),
    view: ({ value, initial }, changed) => <Accordion items={['a', 'b'].map(item => ({ value: item, title: item, content: item }))} expanded={value} defaultExpanded={initial} onExpandedChange={changed} /> },
  TreeView: { start: [], changes: [click('.hw-tree-toggle'), click('.hw-tree-toggle', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all('[aria-expanded="true"]').map(item => item.textContent),
    view: ({ value, initial }, changed) => <TreeView label="Files" items={['a', 'b'].map(id => ({ id, label: id, children: [{ id: `${id}1`, label: `${id}1` }] }))} getExpandLabel={() => 'Open'} getCollapseLabel={() => 'Close'} expanded={value} defaultExpanded={initial} onExpandedChange={changed} /> },
  ToggleGroup: { start: [], changes: [click('fieldset button'), click('fieldset button', 1)], reports: [['sms'], ['sms', 'mail']], alone: ['mail'], shown: () => all<HTMLInputElement>('input[name="channel"]').map(input => input.value),
    view: ({ value, initial }, changed) => <ToggleGroup multiple label="Channels" name="channel" options={options} value={value} defaultValue={initial} onValueChange={changed} /> },
  MultiSelect: { start: [], changes: [click('input[type="checkbox"]'), click('input[type="checkbox"]', 1)], reports: [['sms'], ['sms', 'mail']], alone: ['mail'], shown: checked,
    view: ({ value, initial }, changed) => <MultiSelect label="Channels" searchLabel="Search" emptyMessage="None" getResultsMessage={String} options={options} value={value} defaultValue={initial} onValueChange={changed} /> },
  CheckboxGroup: { start: [], changes: [click('input[type="checkbox"]', 1), click('input[type="checkbox"]')], reports: [['mail'], ['sms', 'mail']], alone: ['sms'], shown: checked,
    view: ({ value, initial }, changed) => <CheckboxGroup legend="Channels" name="channel" options={options} value={value} defaultValue={initial} onValueChange={changed} /> },
  TagInput: { start: ['a', 'b', 'c'], changes: [click('.hw-chip button'), click('.hw-chip button', 1)], reports: [['b', 'c'], ['c']], alone: ['a', 'c'], shown: () => all('.hw-chip').map(item => item.textContent),
    view: ({ value, initial }, changed) => <TagInput label="Tags" getRemoveLabel={tag => `Remove ${tag}`} value={value} defaultValue={initial} onValueChange={changed} /> },
  'TagInput, typed': { start: ['a'], changes: [add('b'), add('c')], reports: [['a', 'b'], ['a', 'b', 'c']], alone: ['a', 'c'], shown: () => all('.hw-chip').map(item => item.textContent),
    view: ({ value, initial }, changed) => <TagInput label="Tags" getRemoveLabel={tag => `Remove ${tag}`} value={value} defaultValue={initial} onValueChange={changed} /> },
  DateFields: { start: '2026-03-05', changes: [type('.hw-date-fields .hw-input', 0, '7'), type('.hw-date-fields .hw-input', 1, '4')], reports: ['2026-03-07', '2026-04-07'], alone: '2026-04-05', shown: typedDate,
    view: ({ value, initial }, changed) => <DateFields label="Birth date" dayLabel="Day" monthLabel="Month" yearLabel="Year" incompleteMessage="Incomplete" invalidMessage="Invalid" value={value} defaultValue={initial} onValueChange={changed} /> },
  RangeSlider: { start: [10, 90], changes: [type('input[type="range"]', 0, '20'), type('input[type="range"]', 1, '80')], reports: [[20, 90], [20, 80]], alone: [10, 80], shown: () => all<HTMLInputElement>('input[type="range"]').map(input => input.valueAsNumber),
    view: ({ value, initial }, changed) => <RangeSlider label="Price" lowerLabel="From" upperLabel="To" value={value} defaultValue={initial} onValueChange={changed} /> },
  Feedback: { start: answer('', []), changes: [click('input[type="checkbox"]'), type('textarea', 0, 'Thanks')], reports: [answer('', ['clear']), answer('Thanks', ['clear'])], alone: answer('Thanks', []), shown: () => answer(all<HTMLTextAreaElement>('textarea')[0]!.value, checked()),
    view: ({ value, initial }, changed) => <Feedback label="Useful?" yesLabel="Yes" noLabel="No" commentLabel="Comment" submitLabel="Send" successMessage="Thanks" reasonsLabel="Reasons" yesReasons={[{ value: 'clear', label: 'Clear' }]} value={value} defaultValue={initial} onValueChange={changed} /> },
};
/** Two requests, of which one row or several can be chosen, opened or folded away. */
const requests = { caption: 'Requests', columns: [{ key: 'name', label: 'Name' }], rows: [{ name: 'a' }, { name: 'b' }], rowKey: (row: Record<string, unknown>) => String(row.name) };
Object.assign(cases, {
  'DataTable, choice': { start: [], changes: [click('tbody input'), click('tbody input', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all('tr[data-selected]').map(row => row.querySelector('th, td:last-child')!.textContent),
    view: ({ value, initial }, changed) => <DataTable {...requests} selectionMode="multiple" getRowSelectionLabel={row => `Choose ${row.name}`} selectAllLabel="All" selectedKeys={value} defaultSelectedKeys={initial} onSelectedKeysChange={changed} /> },
  'DataTable, details': { start: [], changes: [click('tbody button'), click('tbody button', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all('.hw-table-details:not([hidden])').map(row => row.textContent),
    view: ({ value, initial }, changed) => <DataTable {...requests} renderRowDetails={row => String(row.name)} getRowDetailsLabel={row => `Details of ${row.name}`} rowDetailsLabel="Details" expandedKeys={value} defaultExpandedKeys={initial} onExpandedKeysChange={changed} /> },
  'DataTable, groups': { start: [], changes: [click('[aria-expanded]'), click('[aria-expanded]', 1)], reports: [['a'], ['a', 'b']], alone: ['b'], shown: () => all('[aria-expanded="false"]').map(button => button.textContent),
    view: ({ value, initial }, changed) => <DataTable {...requests} getRowGroup={row => String(row.name)} collapsibleGroups collapsedGroups={value} defaultCollapsedGroups={initial} onCollapsedGroupsChange={changed} /> },
} satisfies Record<string, Case>);
const heard: unknown[] = []; beforeEach(() => { heard.length = 0; });
function Page({ item: { view, start, changes }, controlled = true, accept = true }: { item: Case; controlled?: boolean; accept?: boolean }) {
  const [value, setValue] = useState(start);
  // The changes happen inside one handler of the application, so React renders nothing between them.
  return <><button id="both" onClick={() => changes.forEach(change => change())}>Both</button>{view((controlled ? { value } : { initial: start }) as State, next => { heard.push(next); if (accept) setValue(next); })}</>;
}

describe.each(Object.entries(cases))('%s', (_, item) => {
  it.each([true, false])('[TWO-01] the second of two changes in one task builds on the first (controlled: %s)', async controlled => {
    await act(async () => root.render(<Page item={item} controlled={controlled} />)); await act(async () => all('#both')[0]!.click());
    expect(heard).toEqual(item.reports); expect(item.shown()).toEqual(item.reports[1]);
  });
  it('[TWO-02] a change that the application does not accept is not the base of the next one', async () => {
    await act(async () => root.render(<Page item={item} accept={false} />)); const before = item.shown();
    await act(async () => item.changes[0]()); expect(item.shown()).toEqual(before); await act(async () => item.changes[1]());
    expect(heard).toEqual([item.reports[0], item.alone]); expect(item.shown()).toEqual(before);
  });
});

describe('a switch and a step', () => {
  const trigger = <button type="button">Open</button>, names = { previousLabel: 'Previous', nextLabel: 'Next' };
  const verification = { label: 'Official', detailsLabel: 'How to check', domainLabel: 'Domain', domainDescription: 'Ends with gov.sa', httpsLabel: 'HTTPS', httpsDescription: 'Encrypted' };
  const twice: Record<string, Case> = {
    Popover: { start: false, changes: [click('[aria-expanded]'), click('[aria-expanded]')], reports: [true, false], alone: true, shown: () => !all('.hw-popover-panel')[0]!.hidden, view: ({ value, initial }, changed) => <Popover label="Help" trigger={trigger} open={value} defaultOpen={initial} onOpenChange={changed} /> },
    Menu: { start: false, changes: [click('[aria-expanded]'), click('[aria-expanded]')], reports: [true, false], alone: true, shown: () => !all('[role="menu"]')[0]!.hidden, view: ({ value, initial }, changed) => <Menu label="Actions" trigger={trigger} items={[{ value: 'edit', label: 'Edit' }]} open={value} defaultOpen={initial} onOpenChange={changed} /> },
    Combobox: { start: false, changes: [() => reach(all('[role="combobox"]')[0]!), press('[role="combobox"]', 'Escape')], reports: [true, false], alone: true, shown: () => all('[role="combobox"]')[0]!.getAttribute('aria-expanded') === 'true', view: ({ value, initial }, changed) => <Combobox label="City" options={options} emptyMessage="None" getResultsMessage={String} open={value} defaultOpen={initial} onOpenChange={changed} /> },
    Collapsible: { start: false, changes: [click('summary'), click('summary')], reports: [true, false], alone: true, shown: () => all<HTMLDetailsElement>('details')[0]!.open, view: ({ value, initial }, changed) => <Collapsible label="More" open={value} defaultOpen={initial} onOpenChange={changed} /> },
    SiteVerification: { start: false, changes: [click('summary'), click('summary')], reports: [true, false], alone: true, shown: () => all<HTMLDetailsElement>('details')[0]!.open, view: ({ value, initial }, changed) => <SiteVerification {...verification} open={value} defaultOpen={initial} onOpenChange={changed} /> },
    FilterGroup: { start: false, changes: [click('summary'), click('summary')], reports: [true, false], alone: true, shown: () => all<HTMLDetailsElement>('details')[0]!.open, view: ({ value, initial }, changed) => <FilterGroup label="Status" open={value} defaultOpen={initial} onOpenChange={changed} /> },
    FilterPanel: { start: false, changes: [click('[aria-expanded]'), click('[aria-expanded]')], reports: [true, false], alone: true, shown: () => all('form')[0]!.dataset.open === 'true', view: ({ value, initial }, changed) => <FilterPanel label="Requests" filterLabel="Filters" applyLabel="Apply" open={value} defaultOpen={initial} onOpenChange={changed} /> },
    PasswordField: { start: false, changes: [click('.hw-password-toggle'), click('.hw-password-toggle')], reports: [true, false], alone: true, shown: () => all<HTMLInputElement>('input')[0]!.type === 'text', view: ({ value, initial }, changed) => <PasswordField label="Password" showLabel="Show" hideLabel="Hide" visible={value} defaultVisible={initial} onVisibleChange={changed} /> },
    PortalHeader: { start: false, changes: [click('.hw-portal-menu-toggle'), click('.hw-portal-menu-toggle')], reports: [true, false], alone: true, shown: () => all('.hw-portal-menu-toggle')[0]!.getAttribute('aria-expanded') === 'true', view: ({ value, initial }, changed) => <PortalHeader brand="Portal" navigationLabel="Main" menuLabel="Menu" links={[{ label: 'Home', href: '#home' }]} open={value} defaultOpen={initial} onOpenChange={changed} /> },
    Carousel: { start: 0, changes: [click('[data-hw-next]'), click('[data-hw-next]')], reports: [1, 2], alone: 1, shown: () => all('.hw-carousel-slide').findIndex(slide => !slide.hidden), view: ({ value, initial }, changed) => <Carousel label="News" {...names} indicatorsLabel="Slides" emptyLabel="None" getSlideLabel={String} slides={['A', 'B', 'C']} index={value} defaultIndex={initial} onIndexChange={changed} /> },
    Calendar: { start: '2026-01-15', changes: [click('.hw-calendar-next'), click('.hw-calendar-next')], reports: ['2026-02-01', '2026-03-01'], alone: '2026-02-01', shown: shownMonth, view: ({ value, initial }, changed) => <Calendar label="Date" locale="en-GB" {...names} month={value} defaultMonth={initial} onMonthChange={changed} /> },
    Pagination: { start: 1, changes: [click('[data-hw-next]'), click('[data-hw-next]')], reports: [2, 3], alone: 2, shown: () => Number(all('[aria-current="page"]')[0]!.textContent), view: ({ value, initial }, changed) => <Pagination label="Pages" {...names} getPageLabel={String} getGapLabel={(start, end) => `${start} to ${end}`} jumpLabel="Page" goLabel="Go" totalPages={5} page={value} defaultPage={initial} onPageChange={changed} /> },
    DataTable: { start: 'ascending', changes: [click('th button'), click('th button')], reports: ['descending', 'ascending'], alone: 'descending', shown: () => all('th')[0]!.getAttribute('aria-sort'), view: ({ value, initial }, changed) => <DataTable caption="Requests" locale="en-GB" emptyMessage="None" columns={[{ key: 'name', label: 'Name', sortable: true }]} rows={[{ name: 'A' }]} defaultSortKey="name" sortDirection={value} defaultSortDirection={initial} onSortDirectionChange={changed} /> },
  };
  it.each(Object.entries(twice).flatMap(([name, item]) => [true, false].map(controlled => [name, controlled, item] as const)))('[TWO-03] %s: two presses in one task are two changes (controlled: %s)', async (_, controlled, item) => {
    await act(async () => root.render(<Page item={item} controlled={controlled} />)); await act(async () => all('#both')[0]!.click());
    expect(heard).toEqual(item.reports); expect(item.shown()).toEqual(item.reports[1]);
  });
});
