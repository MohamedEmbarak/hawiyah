import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import type { App } from 'vue';
import { Accordion, Checkbox, Collapsible, Combobox, DateFields, FilterGroup, FilterPanel, IdentifierField, NumberField, PasswordField, PinInput, Radio, RadioGroup, Rating, ResultsView, SearchField, Select, SiteVerification, Slider, Switch, Tabs, Textarea, TextField, ToggleGroup, TreeView } from '../src/index.js';

// CONTRACT.md "Controlled and observable state": a bound value stays on screen until the application changes it. Here the
// application hears of the change and keeps its value, so no render follows that would take the reader's change back.
const apps: App[] = []; let container: HTMLDivElement; const heard: unknown[] = [];
beforeEach(() => { heard.length = 0; vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
const all = <T extends HTMLElement = HTMLInputElement>(selector: string) => Array.from(container.querySelectorAll<T>(selector));
const click = (selector: string, index = 0) => () => all<HTMLElement>(selector)[index]!.click();
const type = (value: string, selector = 'input, textarea, select') => () => { const control = all(selector)[0]!; control.focus(); control.value = value; for (const event of ['input', 'change']) control.dispatchEvent(new Event(event, { bubbles: true })); };
/** What the browser does by itself, for example when it finds the text of a closed details element. */
const toggled = () => { const details = all<HTMLDetailsElement>('details')[0]!; details.open = !details.open; };
const text = () => all('input, textarea, select')[0]!.value, checked = () => all('input').map(input => input.checked), open = () => all<HTMLDetailsElement>('details').map(item => item.open);
const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], texts = { label: 'Field' }, results = { title: 'Requests', resultsMessage: '2' };
const verification = { label: 'Official', detailsLabel: 'How to check', domainLabel: 'Domain', domainDescription: 'Ends with gov.sa', httpsLabel: 'HTTPS', httpsDescription: 'Encrypted' };
const cases: [string, () => ReturnType<typeof h>, () => void, () => unknown, unknown][] = [
  ['TextField', () => h(TextField, { ...texts, modelValue: 'held', 'onUpdate:modelValue': hear }), type('new'), text, 'new'],
  ['Textarea', () => h(Textarea, { ...texts, modelValue: 'held', 'onUpdate:modelValue': hear }), type('new'), text, 'new'],
  ['Select', () => h(Select, { ...texts, options, modelValue: 'a', 'onUpdate:modelValue': hear }), type('b'), text, 'b'],
  ['PasswordField', () => h(PasswordField, { ...texts, showLabel: 'Show', hideLabel: 'Hide', modelValue: 'held', 'onUpdate:modelValue': hear }), type('new'), text, 'new'],
  ['SearchField', () => h(SearchField, { ...texts, clearLabel: 'Clear', modelValue: 'held', 'onUpdate:modelValue': hear }), type('new'), text, 'new'],
  ['NumberField', () => h(NumberField, { ...texts, modelValue: 1, 'onUpdate:modelValue': hear }), type('2'), text, 2],
  ['Slider', () => h(Slider, { ...texts, modelValue: 10, 'onUpdate:modelValue': hear }), type('20'), text, 20],
  ['PinInput', () => h(PinInput, { ...texts, modelValue: '12', 'onUpdate:modelValue': hear }), type('123'), text, '123'],
  ['Combobox', () => h(Combobox, { ...texts, options, emptyMessage: 'None', getResultsMessage: String, modelValue: 'a', 'onUpdate:modelValue': hear }), () => { all('input')[0]!.focus(); click('[role="option"]', 1)(); }, text, 'b'],
  ['DateFields', () => h(DateFields, { ...texts, dayLabel: 'Day', monthLabel: 'Month', yearLabel: 'Year', incompleteMessage: 'No', invalidMessage: 'No', modelValue: '2026-10-05', 'onUpdate:modelValue': hear }), type('6'), text, '2026-10-06'],
  ['IdentifierField', () => h(IdentifierField, { ...texts, format: 'national-id', invalidMessage: 'No', modelValue: '1012345678', 'onUpdate:modelValue': hear }), type('1012345679'), text, '1012345679'],
  ['Checkbox', () => h(Checkbox, { ...texts, modelValue: false, 'onUpdate:modelValue': hear }), click('input'), checked, true],
  ['Switch', () => h(Switch, { ...texts, modelValue: true, 'onUpdate:modelValue': hear }), click('input'), checked, false],
  ['Radio', () => h('div', options.map(option => h(Radio, { ...option, name: 'x', modelValue: 'a', 'onUpdate:modelValue': hear }))), click('input', 1), checked, 'b'],
  ['Radio in a form', () => h('form', options.map(option => h(Radio, { ...option, name: 'x', modelValue: 'a', 'onUpdate:modelValue': hear }))), click('input', 1), checked, 'b'],
  ['RadioGroup', () => h(RadioGroup, { ...texts, options, modelValue: 'a', 'onUpdate:modelValue': hear }), click('input', 1), checked, 'b'],
  ['ToggleGroup', () => h(ToggleGroup, { ...texts, options, modelValue: 'a', 'onUpdate:modelValue': hear }), click('input', 1), checked, 'b'],
  ['TreeView', () => h(TreeView, { ...texts, emptyMessage: 'None', items: options.map(({ value, label }) => ({ id: value, label })), modelValue: 'a', 'onUpdate:modelValue': hear }), click('[role="treeitem"]', 1), () => all('[role="treeitem"]').map(row => row.getAttribute('aria-selected')), 'b'],
  ['TreeView with several choices', () => h(TreeView, { ...texts, multiple: true, emptyMessage: 'None', items: options.map(({ value, label }) => ({ id: value, label })), modelValue: ['a'], 'onUpdate:modelValue': hear }), click('[role="treeitem"]', 1), () => all('[role="treeitem"]').map(row => row.getAttribute('aria-checked')), ['a', 'b']],
  ['Rating', () => h(Rating, { ...texts, getRatingLabel: String, modelValue: 2, 'onUpdate:modelValue': hear }), click('input', 3), checked, 4],
  ['Tabs', () => h(Tabs, { ...texts, items: options.map(option => ({ ...option, content: option.label })), modelValue: 'a', 'onUpdate:modelValue': hear }), click('[role="tab"]', 1), () => all('[role="tab"]').map(tab => tab.ariaSelected), 'b'],
  ['Accordion', () => h(Accordion, { items: [{ value: 'a', title: 'A', content: 'A' }], expanded: [], 'onUpdate:expanded': hear }), click('summary'), open, ['a']],
  ['Collapsible', () => h(Collapsible, { label: 'More', open: false, 'onUpdate:open': hear }), click('summary'), open, true],
  ['Collapsible opened by the browser', () => h(Collapsible, { label: 'More', open: false, 'onUpdate:open': hear }), toggled, open, true],
  ['SiteVerification', () => h(SiteVerification, { ...verification, open: false, 'onUpdate:open': hear }), click('summary'), open, true],
  ['SiteVerification opened by the browser', () => h(SiteVerification, { ...verification, open: false, 'onUpdate:open': hear }), toggled, open, true],
  ['FilterGroup', () => h(FilterGroup, { ...texts, open: false, 'onUpdate:open': hear }), click('summary'), open, true],
  ['FilterGroup opened by the browser', () => h(FilterGroup, { ...texts, open: false, 'onUpdate:open': hear }), toggled, open, true],
  ['FilterPanel', () => h(FilterPanel, { ...texts, filterLabel: 'Filters', applyLabel: 'Apply', open: false, 'onUpdate:open': hear }), click('button'), () => all('form')[0]!.dataset.open, true],
  ['ResultsView sort', () => h(ResultsView, { ...results, sortLabel: 'Sort', sortOptions: options, sort: 'a', 'onUpdate:sort': hear }), type('b'), text, 'b'],
  ['ResultsView page size', () => h(ResultsView, { ...results, pageSizeLabel: 'Size', pageSizeOptions: [10, 20], pageSize: 10, 'onUpdate:pageSize': hear }), type('20'), text, 20],
];
function hear(value: unknown) { heard.push(value); }
it.each(cases)('[REFUSED-01] %s reports the change once and shows the bound value again', async (_name, view, change, shown, report) => {
  container = document.createElement('div'); document.body.append(container); const app = createApp({ render: view }); apps.push(app); app.mount(container);
  // The browser fires the toggle event of details in a task of its own.
  const settled = async () => { await nextTick(); await new Promise(resolve => { setTimeout(resolve); }); await nextTick(); }; await settled(); const start = shown();
  change(); await settled(); expect(heard).toEqual([report]); expect(shown()).toEqual(start);
});
it('[REFUSED-02] a radio that the application has not bound keeps the choice of the reader', async () => {
  container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render: () => h('div', options.map(option => h(Radio, { ...option, name: 'x', defaultValue: 'a' }))) }); apps.push(app); app.mount(container);
  click('input', 1)(); await nextTick(); await nextTick(); expect(checked()).toEqual([false, true]);
});
it('[REFUSED-03] a radio that the application has not bound reports each choice, also an earlier one again, and the one that a form reset brings back', async () => {
  container = document.createElement('div'); document.body.append(container); const settled = async () => { await nextTick(); await nextTick(); };
  const app = createApp({ render: () => h('form', options.map(option => h(Radio, { ...option, name: 'x', defaultValue: 'a', 'onUpdate:modelValue': hear }))) }); apps.push(app); app.mount(container); await settled();
  for (const index of [1, 0, 1]) { click('input', index)(); await settled(); } expect(heard).toEqual(['b', 'a', 'b']); expect(checked()).toEqual([false, true]);
  all<HTMLFormElement>('form')[0]!.reset(); await settled(); expect(heard).toEqual(['b', 'a', 'b', 'a']); expect(checked()).toEqual([true, false]);
  // Radios without a name are no group: the browser lets each keep its mark.
  heard.length = 0; app.unmount(); const single = createApp({ render: () => h('div', options.map(option => h(Radio, { ...option, 'onUpdate:modelValue': hear }))) }); apps.splice(0, 1, single); single.mount(container); await settled();
  click('input', 0)(); await settled(); click('input', 1)(); await settled(); expect(checked()).toEqual([true, true]);
});
