import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Accordion, Checkbox, Collapsible, Combobox, DateFields, FilterGroup, FilterPanel, IdentifierField, NumberField, PasswordField, PinInput, Radio, RadioGroup, Rating, ResultsView, SearchField, Select, SiteVerification, Slider, Switch, Tabs, Textarea, TextField, ToggleGroup, TreeView } from './src/index.js';

// CONTRACT.md "Controlled and observable state": a bound value stays on screen until the application changes it. Here the
// application hears of the change and keeps its value. The Vue counterpart has the same ids.
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement, root: Root; const heard: unknown[] = [];
beforeEach(() => { heard.length = 0; vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); });
const all = <T extends HTMLElement = HTMLInputElement>(selector: string) => Array.from(container.querySelectorAll<T>(selector));
const click = (selector: string, index = 0) => () => all<HTMLElement>(selector)[index]!.click();
const type = (value: string) => () => { const control = all('input, textarea, select')[0]!; control.focus(); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), 'value')!.set!.call(control, value); for (const event of ['input', 'change']) control.dispatchEvent(new Event(event, { bubbles: true })); };
/** What the browser does by itself, for example when it finds the text of a closed details element. */
const toggled = () => { const details = all<HTMLDetailsElement>('details')[0]!; details.open = !details.open; };
const text = () => all('input, textarea, select')[0]!.value, checked = () => all('input').map(input => input.checked), open = () => all<HTMLDetailsElement>('details').map(item => item.open);
const hear = (value: unknown) => { heard.push(value); }, heardEvent = (event: { currentTarget: { value: string; checked?: boolean; type: string } }) => { const { type: kind, checked: on, value } = event.currentTarget; heard.push(kind === 'checkbox' ? on : value); };
const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], results = { title: 'Requests', resultsMessage: '2' };
const verification = { label: 'Official', detailsLabel: 'How to check', domainLabel: 'Domain', domainDescription: 'Ends with gov.sa', httpsLabel: 'HTTPS', httpsDescription: 'Encrypted' };
const cases: [string, ReactNode, () => void, () => unknown, unknown][] = [
  ['TextField', <TextField label="Field" value="held" onChange={heardEvent} />, type('new'), text, 'new'],
  ['Textarea', <Textarea label="Field" value="held" onChange={heardEvent} />, type('new'), text, 'new'],
  ['Select', <Select label="Field" options={options} value="a" onChange={heardEvent} />, type('b'), text, 'b'],
  ['PasswordField', <PasswordField label="Field" showLabel="Show" hideLabel="Hide" value="held" onChange={heardEvent} />, type('new'), text, 'new'],
  ['SearchField', <SearchField label="Field" clearLabel="Clear" value="held" onValueChange={hear} />, type('new'), text, 'new'],
  ['NumberField', <NumberField label="Field" value={1} onValueChange={hear} />, type('2'), text, 2],
  ['Slider', <Slider label="Field" value={10} onValueChange={hear} />, type('20'), text, 20],
  ['PinInput', <PinInput label="Field" value="12" onValueChange={hear} />, type('123'), text, '123'],
  ['Combobox', <Combobox label="Field" options={options} emptyMessage="None" getResultsMessage={String} value="a" onValueChange={hear} />, () => { all('input')[0]!.focus(); click('[role="option"]', 1)(); }, text, 'b'],
  ['DateFields', <DateFields label="Field" dayLabel="Day" monthLabel="Month" yearLabel="Year" incompleteMessage="No" invalidMessage="No" value="2026-10-05" onValueChange={hear} />, type('6'), text, '2026-10-06'],
  ['IdentifierField', <IdentifierField label="Field" format="national-id" invalidMessage="No" value="1012345678" onValueChange={hear} />, type('1012345679'), text, '1012345679'],
  ['Checkbox', <Checkbox label="Field" checked={false} onChange={heardEvent} />, click('input'), checked, true],
  ['Switch', <Switch label="Field" checked onChange={heardEvent} />, click('input'), checked, false],
  ['Radio', <>{options.map(option => <Radio key={option.value} {...option} name="x" checked={option.value === 'a'} onChange={heardEvent} />)}</>, click('input', 1), checked, 'b'],
  ['RadioGroup', <RadioGroup label="Field" options={options} value="a" onValueChange={hear} />, click('input', 1), checked, 'b'],
  ['ToggleGroup', <ToggleGroup label="Field" options={options} value="a" onValueChange={hear} />, click('input', 1), checked, 'b'],
  ['TreeView', <TreeView label="Field" emptyMessage="None" items={options.map(({ value, label }) => ({ id: value, label }))} value="a" onValueChange={hear} />, click('[role="treeitem"]', 1), () => all('[role="treeitem"]').map(row => row.getAttribute('aria-selected')), 'b'],
  ['TreeView with several choices', <TreeView multiple label="Field" emptyMessage="None" items={options.map(({ value, label }) => ({ id: value, label }))} value={['a']} onValueChange={hear} />, click('[role="treeitem"]', 1), () => all('[role="treeitem"]').map(row => row.getAttribute('aria-checked')), ['a', 'b']],
  ['Rating', <Rating label="Field" getRatingLabel={String} value={2} onValueChange={hear} />, click('input', 3), checked, 4],
  ['Tabs', <Tabs label="Field" items={options.map(option => ({ ...option, content: option.label }))} value="a" onValueChange={hear} />, click('[role="tab"]', 1), () => all('[role="tab"]').map(tab => tab.ariaSelected), 'b'],
  ['Accordion', <Accordion items={[{ value: 'a', title: 'A', content: 'A' }]} expanded={[]} onExpandedChange={hear} />, click('summary'), open, ['a']],
  ['Collapsible', <Collapsible label="More" open={false} onOpenChange={hear} />, click('summary'), open, true],
  ['Collapsible opened by the browser', <Collapsible label="More" open={false} onOpenChange={hear} />, toggled, open, true],
  ['SiteVerification', <SiteVerification {...verification} open={false} onOpenChange={hear} />, click('summary'), open, true],
  ['SiteVerification opened by the browser', <SiteVerification {...verification} open={false} onOpenChange={hear} />, toggled, open, true],
  ['FilterGroup', <FilterGroup label="Field" open={false} onOpenChange={hear} />, click('summary'), open, true],
  ['FilterGroup opened by the browser', <FilterGroup label="Field" open={false} onOpenChange={hear} />, toggled, open, true],
  ['FilterPanel', <FilterPanel label="Field" filterLabel="Filters" applyLabel="Apply" open={false} onOpenChange={hear} />, click('button'), () => all('form')[0]!.dataset.open, true],
  ['ResultsView sort', <ResultsView {...results} sortLabel="Sort" sortOptions={options} sort="a" onSortChange={hear} />, type('b'), text, 'b'],
  ['ResultsView page size', <ResultsView {...results} pageSizeLabel="Size" pageSizeOptions={[10, 20]} pageSize={10} onPageSizeChange={hear} />, type('20'), text, 20],
];
it.each(cases)('[REFUSED-01] %s reports the change once and shows the bound value again', async (_name, view, change, shown, report) => {
  await act(async () => root.render(view)); const start = shown();
  // The browser fires the toggle event of details in a task of its own.
  await act(async () => { change(); await new Promise(resolve => { setTimeout(resolve); }); }); await act(async () => { await new Promise(resolve => { setTimeout(resolve); }); });
  expect(heard).toEqual([report]); expect(shown()).toEqual(start);
});
