import { act, StrictMode, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { AppliedFilters, FilterGroup, FilterPanel } from './src/index.js';
import type { AppliedFilterItem } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const texts = { label: 'Filter requests', filterLabel: 'Filter', applyLabel: 'Apply' };
const active = (count: number) => `${count} active`;
const items: AppliedFilterItem[] = [{ id: 'a', label: 'Approved' }, { id: 'b', label: 'Riyadh' }, { id: 'c', label: '2026' }];
const removeLabel = (item: AppliedFilterItem) => `Remove ${item.label}`;
// The same markup in the four adapters; the order of attributes and of classes is not part of it.
const panelMarkup = '<form class="hw-filter-panel" method="get" aria-label="Filter requests" data-open="false"><button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md" aria-expanded="false" aria-controls="{id}"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>Filter <span class="hw-filter-panel-count">2 active</span></button><div class="hw-filter-panel-content" id="{id}"><details class="hw-filter-group" aria-labelledby="{group}" open=""><summary class="hw-filter-group-summary" id="{group}">Status</summary><div class="hw-filter-group-content"><input name="q"></div></details><div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">Apply</button><button type="button" class="hw-button" data-variant="ghost" data-size="md">Clear</button></div></div></form>';
const chipsMarkup = '<ul role="list"><li><span class="hw-chip" data-tone="neutral">Approved<button type="button" aria-label="Remove Approved"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></span></li></ul>';
function markup(source: Node | string): string {
  if (typeof source === 'string') { const holder = document.createElement('template'); holder.innerHTML = source; return [...holder.content.childNodes].map(markup).join(''); }
  if (source.nodeType === Node.TEXT_NODE) return source.textContent!;
  if (source.nodeType !== Node.ELEMENT_NODE) return '';
  const element = source as Element;
  return `<${element.localName}${[...element.attributes].map(({ name, value }) => ` ${name}="${name === 'class' ? value.split(' ').sort().join(' ') : value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
let container: HTMLDivElement; let root: Root | undefined; let warn: ReturnType<typeof vi.spyOn>; let error: ReturnType<typeof vi.spyOn>; let sheet: HTMLStyleElement;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:')).map(message => /requires "[^"]+"/.exec(message)![0].slice(10, -1));
async function render(node: ReactNode) { root ??= createRoot(container); await act(async () => root!.render(node)); }
const find = <T extends HTMLElement = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const form = () => find<HTMLFormElement>('form');
const toggle = () => find<HTMLButtonElement>('.hw-filter-panel-toggle');
const chipButtons = () => [...container.querySelectorAll<HTMLButtonElement>('.hw-chip > button')];
const press = (element: HTMLElement) => act(async () => { element.focus(); element.click(); await new Promise(resolve => setTimeout(resolve)); });
const submit = () => act(async () => { form().requestSubmit(); await new Promise(resolve => setTimeout(resolve)); });
/** jsdom evaluates no media query: from 48rem the stylesheet hides the toggle, which is what this rule does. */
const wide = () => { sheet.textContent = '.hw-filter-panel-toggle { display: none; }'; };
/** The window becomes narrower than 48rem: the toggle shows, and the content only while the panel is open. jsdom has no
 * layout, so the callbacks stand for the observer that reports the new size of the toggle. */
const observers = new Set<() => void>();
const narrow = () => act(async () => { sheet.textContent = '.hw-filter-panel:not([data-open="true"]) > .hw-filter-panel-content { display: none; }'; for (const resized of observers) resized(); await new Promise(resolve => setTimeout(resolve, 5)); });
/** Whether each submission was prevented when it left the component. Prevents all of them, because jsdom cannot navigate. */
const submissions: boolean[] = [];
const watch = (event: Event) => { submissions.push(event.defaultPrevented); event.preventDefault(); };

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); error = vi.spyOn(console, 'error').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); sheet = document.createElement('style'); document.head.append(sheet); submissions.length = 0; document.addEventListener('submit', watch); observers.clear(); vi.stubGlobal('ResizeObserver', class { constructor(private readonly callback: () => void) {} observe() { observers.add(this.callback); } disconnect() { observers.delete(this.callback); } }); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; expect(error).not.toHaveBeenCalled(); container.remove(); sheet.remove(); document.removeEventListener('submit', watch); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('[fp-markup] renders the closed panel, its open group and its actions', async () => {
  await render(<FilterPanel {...texts} activeCount={2} getActiveMessage={active} onApply={() => {}} clearLabel="Clear" onClear={() => {}}><FilterGroup label="Status"><input name="q" /></FilterGroup></FilterPanel>);
  const id = toggle().getAttribute('aria-controls')!;
  expect(id).toMatch(/-content$/); expect(markup(form())).toBe(markup(panelMarkup.replaceAll('{id}', id).replaceAll('{group}', find('summary').id))); expect(warnings()).toEqual([]);
});
it('[fp-name] is named by aria-label, else aria-labelledby, else label, and passes root attributes and the ref on', async () => {
  let node: HTMLFormElement | null = null;
  await render(<FilterPanel filterLabel="Filter" applyLabel="Apply" aria-labelledby="heading" id="filters" className="extra" action="/requests" method="post" ref={element => { node = element; }} />);
  expect(form().hasAttribute('aria-label')).toBe(false); expect(form().getAttribute('aria-labelledby')).toBe('heading'); expect(form().className).toBe('hw-filter-panel extra');
  expect(form().getAttribute('action')).toBe('/requests'); expect(form().getAttribute('method')).toBe('post'); expect(find('.hw-filter-panel-content').id).toBe('filters-content'); expect(node).toBe(form());
  await render(<FilterPanel {...texts} aria-label="Own name" />); expect(form().getAttribute('aria-label')).toBe('Own name'); expect(warnings()).toEqual([]);
});
it('[fp-toggle] opens and closes from the toggle and reports each change once', async () => {
  const changes: boolean[] = [];
  await render(<FilterPanel {...texts} onOpenChange={open => changes.push(open)} />);
  await press(toggle()); expect(form().dataset.open).toBe('true'); expect(toggle().getAttribute('aria-expanded')).toBe('true');
  await press(toggle()); expect(form().dataset.open).toBe('false'); expect(toggle().getAttribute('aria-expanded')).toBe('false'); expect(changes).toEqual([true, false]);
  await act(async () => { form().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }); expect(changes).toHaveLength(2);
});
it('[fp-controlled] shows the bound open value until the application changes it', async () => {
  const changes: boolean[] = [];
  await render(<FilterPanel {...texts} open={false} onOpenChange={open => changes.push(open)} />);
  await press(toggle()); expect(changes).toEqual([true]); expect(form().dataset.open).toBe('false');
  await render(<FilterPanel {...texts} open onOpenChange={open => changes.push(open)} />); expect(form().dataset.open).toBe('true'); expect(changes).toEqual([true]);
});
it('[fp-default-open] starts open with defaultOpen', async () => { await render(<FilterPanel {...texts} defaultOpen />); expect(form().dataset.open).toBe('true'); });
it('[fp-count] shows the count as text of the toggle only above 0', async () => {
  await render(<FilterPanel {...texts} activeCount={3} getActiveMessage={active} />); expect(toggle().textContent).toBe('Filter 3 active');
  await render(<FilterPanel {...texts} activeCount={0} getActiveMessage={active} />); expect(toggle().textContent).toBe('Filter'); expect(find('.hw-filter-panel-count')).toBeNull();
});
it('[fp-apply] prevents the native submission, reports the form data and closes to the toggle first', async () => {
  const log: unknown[] = [];
  await render(<FilterPanel {...texts} defaultOpen onOpenChange={open => log.push(open)} onApply={data => log.push([...data], document.activeElement === toggle())}><input name="q" defaultValue="permit" /><input name="off" disabled /></FilterPanel>);
  await press(find('button[type="submit"]'));
  expect(submissions).toEqual([true]); expect(log).toEqual([false, [['q', 'permit']], true]); expect(form().dataset.open).toBe('false'); expect(document.activeElement).toBe(toggle());
});
it('[fp-apply-focus] lets the application move focus in its handler', async () => {
  await render(<><FilterPanel {...texts} defaultOpen onApply={() => find('#results').focus()} /><h2 id="results" tabIndex={-1}>Results</h2></>);
  await submit(); expect(document.activeElement).toBe(find('#results'));
});
it('[fp-apply-wide] leaves focus and the open state while the toggle is not displayed', async () => {
  wide(); const applied = vi.fn();
  await render(<FilterPanel {...texts} defaultOpen onApply={applied}><input name="q" /></FilterPanel>);
  find('input').focus(); await submit();
  expect(applied).toHaveBeenCalledTimes(1); expect(document.activeElement).toBe(find('input')); expect(form().dataset.open).toBe('true');
});
it('[fp-apply-outside] closes and leaves the focus outside the panel when the submission came from there', async () => {
  const applied = vi.fn(); await render(<><FilterPanel {...texts} id="filters" defaultOpen onApply={applied} /><button id="outside" type="submit" form="filters">Show results</button></>);
  await press(find('#outside')); expect(applied).toHaveBeenCalledTimes(1); expect(form().dataset.open).toBe('false'); expect(document.activeElement).toBe(find('#outside'));
});
it('[fp-native] submits natively without an apply handler', async () => {
  await render(<FilterPanel {...texts} defaultOpen action="/requests" />); await submit();
  expect(submissions).toEqual([false]); expect(form().dataset.open).toBe('true');
});
it('[fp-submit-prevented] does not apply a submission the application prevented', async () => {
  const applied = vi.fn(); await render(<FilterPanel {...texts} onSubmit={event => event.preventDefault()} onApply={applied} />); await submit(); expect(applied).not.toHaveBeenCalled();
});
it('[fp-clear] renders the clear button only while the handler is bound and resets nothing itself', async () => {
  const cleared = vi.fn();
  await render(<FilterPanel {...texts}><input name="q" defaultValue="applied" /></FilterPanel>); expect(container.querySelectorAll('.hw-filter-panel-actions button')).toHaveLength(1);
  await render(<FilterPanel {...texts} clearLabel="Clear" onClear={cleared}><input name="q" defaultValue="applied" /></FilterPanel>);
  find<HTMLInputElement>('input').value = 'typed'; await press(find('.hw-filter-panel-actions button[type="button"]'));
  expect(cleared).toHaveBeenCalledTimes(1); expect(cleared).toHaveBeenCalledWith(); expect(find<HTMLInputElement>('input').value).toBe('typed'); expect(submissions).toEqual([]);
});
it('[fp-clear-unbound] moves focus to the submit button when clearing also takes the clear button away', async () => {
  function Conditional() { const [count, setCount] = useState(2); return <FilterPanel {...texts} activeCount={count} getActiveMessage={active} clearLabel="Clear" onClear={count ? () => setCount(0) : undefined} />; }
  await render(<Conditional />); await press(find('.hw-filter-panel-actions button[type="button"]')); expect(find('.hw-filter-panel-actions button[type="button"]')).toBeNull(); expect(document.activeElement).toBe(find('button[type="submit"]'));
});
it('[fp-invalid] opens the closed panel and the closed group around an invalid control', async () => {
  const changes: string[] = []; const applied = vi.fn();
  await render(<FilterPanel {...texts} onApply={applied} onOpenChange={open => changes.push(`panel ${open}`)}><FilterGroup label="Status" defaultOpen={false} onOpenChange={open => changes.push(`group ${open}`)}><input name="q" required /></FilterGroup><FilterGroup label="City" defaultOpen={false}><input name="city" /></FilterGroup></FilterPanel>);
  await submit();
  expect(applied).not.toHaveBeenCalled(); expect(form().dataset.open).toBe('true'); expect([...container.querySelectorAll('details')].map(group => group.open)).toEqual([true, false]); expect(changes.sort()).toEqual(['group true', 'panel true']);
});
it('[fp-invalid-script] opens before the event returns and reports each change once for several invalid controls', async () => {
  const changes: string[] = []; const during: unknown[] = [];
  function Bound({ keep = false }: { keep?: boolean }) {
    const [panel, setPanel] = useState(false), [group, setGroup] = useState(false);
    return <FilterPanel {...texts} open={panel} onOpenChange={open => { changes.push(`panel ${open}`); if (!keep) setPanel(open); }}><FilterGroup label="Status" open={group} onOpenChange={open => { changes.push(`group ${open}`); if (!keep) setGroup(open); }}><input required /><input required /></FilterGroup></FilterPanel>;
  }
  // The JavaScript stack is not empty while the event is dispatched, so nothing that waits for a microtask has run.
  const script = () => act(async () => { form().requestSubmit(); during.push(form().dataset.open, find<HTMLDetailsElement>('details').open); await new Promise(resolve => setTimeout(resolve, 5)); });
  await render(<Bound />); await script(); expect(during).toEqual(['true', true]); expect(changes.sort()).toEqual(['group true', 'panel true']); expect(form().dataset.open).toBe('true');
  await render(<Bound key="kept" keep />); await script(); expect(form().dataset.open).toBe('false'); expect(find<HTMLDetailsElement>('details').open).toBe(false);
});
it('[fp-invalid-layout] reads the layout while the event is dispatched, once the panel and the group are open: Safari needs it to focus the control', async () => {
  await render(<FilterPanel {...texts}><FilterGroup label="Status" defaultOpen={false}><input required /></FilterGroup></FilterPanel>); const read: unknown[] = [];
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => { read.push([form().dataset.open, find<HTMLDetailsElement>('details').open]); return {} as DOMRect; });
  await act(async () => { find('input').dispatchEvent(new Event('invalid', { cancelable: true })); expect(read.at(-1)).toEqual(['true', true]); });
});
it('[fp-narrow] opens the closed panel when it would disappear around the focused control, and reports it once', async () => {
  const changes: boolean[] = [];
  wide(); await render(<FilterPanel {...texts} onOpenChange={open => changes.push(open)}><input name="q" /></FilterPanel>); find('input').focus();
  await narrow(); expect(form().dataset.open).toBe('true'); expect(changes).toEqual([true]); expect(document.activeElement).toBe(find('input')); await narrow(); expect(changes).toEqual([true]);
  // The application decides about a bound value; focus outside the content changes nothing.
  wide(); await render(<FilterPanel key="bound" {...texts} open={false} onOpenChange={open => changes.push(open)}><input name="q" /></FilterPanel>); find('input').focus();
  await narrow(); expect(changes).toEqual([true, true]); expect(form().dataset.open).toBe('false');
  await render(<FilterPanel key="outside" {...texts} onOpenChange={open => changes.push(open)}><input name="q" /></FilterPanel>); toggle().focus(); await narrow(); expect(changes).toHaveLength(2); expect(form().dataset.open).toBe('false');
  await render(<StrictMode><FilterPanel {...texts} /></StrictMode>); expect(observers.size).toBe(1); await render(null); expect(observers.size).toBe(0);
});
it('[fp-group] is open by default, toggles from the summary and reports each change once', async () => {
  const changes: boolean[] = [];
  await render(<FilterGroup label="Status" onOpenChange={open => changes.push(open)}><input /></FilterGroup>);
  const group = find<HTMLDetailsElement>('details'), summary = find('summary');
  expect(group.open).toBe(true); await press(summary); expect(group.open).toBe(false); await press(summary); expect(group.open).toBe(true); expect(changes).toEqual([false, true]);
});
it('[fp-group-name] is a group named by its summary, unless the application names it', async () => {
  const names = () => [...container.querySelectorAll('details')].map(group => [group.getAttribute('aria-label'), group.getAttribute('aria-labelledby'), group.querySelector('summary')!.id]);
  await render(<><FilterGroup label="Status" /><FilterGroup label="City" id="city" /><FilterGroup label="Date" id="date" aria-label="Date of the request" /><FilterGroup label="Fee" id="fee" aria-labelledby="heading fee-label" /></>);
  const [first, ...others] = names(); expect(first![1]).toBe(first![2]); expect(first![2]).toMatch(/^hw-filter-group-.+-label$/);
  expect(others).toEqual([[null, 'city-label', 'city-label'], ['Date of the request', null, 'date-label'], [null, 'heading fee-label', 'fee-label']]);
});
it('[fp-group-native] follows a disclosure the browser opens itself, and a controlled value wins', async () => {
  const changes: boolean[] = [];
  const reveal = () => act(async () => { find<HTMLDetailsElement>('details').open = true; await new Promise(resolve => setTimeout(resolve, 5)); });
  await render(<FilterGroup label="Status" defaultOpen={false} onOpenChange={open => changes.push(open)} />); await reveal(); expect(changes).toEqual([true]);
  await press(find('summary')); expect(find<HTMLDetailsElement>('details').open).toBe(false);
  await render(<FilterGroup key="controlled" label="Status" open={false} onOpenChange={open => changes.push(open)} />); changes.length = 0;
  await reveal(); expect(changes).toEqual([true]); expect(find<HTMLDetailsElement>('details').open).toBe(false);
  await press(find('summary')); expect(changes).toEqual([true, true]); expect(find<HTMLDetailsElement>('details').open).toBe(false);
});
it('[fp-chips] renders a named group of chips, and nothing without items', async () => {
  await render(<AppliedFilters label="Applied filters" items={items.slice(0, 1)} getRemoveLabel={removeLabel} onRemove={() => {}} />);
  expect(markup(find('.hw-applied-filters'))).toBe(markup(`<div class="hw-applied-filters" role="group" aria-label="Applied filters">${chipsMarkup}</div>`));
  await render(<AppliedFilters label="Applied filters" items={items} />); expect(chipButtons()).toEqual([]); expect(container.textContent).toBe('ApprovedRiyadh2026');
  await render(<AppliedFilters label="Applied filters" items={[]} />); expect(container.innerHTML).toBe(''); expect(warnings()).toEqual([]);
});
function List({ initial = items, unmountEmpty = false, log = [] }: { initial?: AppliedFilterItem[]; unmountEmpty?: boolean; log?: string[] }) {
  const [current, setCurrent] = useState(initial);
  const list = <AppliedFilters label="Applied filters" items={current} getRemoveLabel={removeLabel} onRemove={id => { log.push(id); setCurrent(current.filter(item => item.id !== id)); }} />;
  return <><FilterPanel {...texts}><FilterGroup label="Status"><input id="first" /></FilterGroup></FilterPanel>{unmountEmpty && !current.length ? null : list}</>;
}
it('[fp-remove] reports the id and moves focus to the next chip, the previous one, then the toggle', async () => {
  const log: string[] = []; await render(<StrictMode><List log={log} /></StrictMode>);
  await press(chipButtons()[1]!); expect(log).toEqual(['b']); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove 2026');
  await press(chipButtons()[1]!); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Approved');
  await press(chipButtons()[0]!); expect(find('.hw-applied-filters')).toBeNull(); expect(document.activeElement).toBe(toggle());
});
it('[fp-remove-wide] moves focus to the first control of the panel while the toggle is not displayed', async () => {
  wide(); await render(<List initial={items.slice(0, 1)} />); await press(chipButtons()[0]!); expect(document.activeElement).toBe(find('#first'));
});
it('[fp-remove-unmount] also recovers focus when the application removes the whole list', async () => {
  await render(<List initial={items.slice(0, 1)} unmountEmpty />); await press(chipButtons()[0]!); expect(document.activeElement).toBe(toggle());
});
it('[fp-remove-remount] finds the panel again when the removal renders a new one', async () => {
  function Keyed() { const [current, setCurrent] = useState(items.slice(0, 1)); return <><FilterPanel key={current.length} {...texts} /><AppliedFilters label="Applied filters" items={current} getRemoveLabel={removeLabel} onRemove={() => setCurrent([])} /></>; }
  await render(<Keyed />); await press(chipButtons()[0]!); expect(document.activeElement).toBe(toggle());
});
it('[fp-remove-late] recovers focus once a delayed removal is rendered, and not when the item stays', async () => {
  const list = (current: AppliedFilterItem[]) => <AppliedFilters label="Applied filters" items={current} getRemoveLabel={removeLabel} onRemove={() => {}} />;
  await render(list(items)); await press(chipButtons()[0]!); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Approved');
  await render(list(items.slice(1))); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Riyadh');
});
it('[fp-text] renders nothing for missing text and reports each once', async () => {
  const Panel = FilterPanel as unknown as (props: Record<string, unknown>) => ReactNode, Group = FilterGroup as unknown as typeof Panel, Applied = AppliedFilters as unknown as typeof Panel;
  const node = <><Panel activeCount={1} onClear={() => {}}><Group /></Panel><Applied items={items.slice(0, 1)} onRemove={() => {}} /></>;
  await render(node); await render(node);
  expect(form().hasAttribute('aria-label')).toBe(false); expect(toggle().textContent).toBe(''); expect(find('.hw-filter-panel-count')).toBeNull(); expect(find('.hw-filter-panel-actions').textContent).toBe(''); expect(find('summary').textContent).toBe(''); expect(find('details').hasAttribute('aria-labelledby')).toBe(false);
  expect(find('.hw-applied-filters').hasAttribute('aria-label')).toBe(false); expect(chipButtons()[0]!.hasAttribute('aria-label')).toBe(false);
  expect(warnings().sort()).toEqual(['applyLabel', 'clearLabel', 'filterLabel', 'getActiveMessage', 'getRemoveLabel', 'label', 'label', 'label', 'removeLabel']);
});
it('[fp-listeners] follows a handler that is bound or removed while nothing else changes', async () => {
  const seen = async (handler?: () => void) => {
    await render(<><FilterPanel {...texts} clearLabel="Clear" onClear={handler} onApply={handler} /><AppliedFilters label="Applied filters" items={items} getRemoveLabel={removeLabel} onRemove={handler} /></>);
    submissions.length = 0; await submit(); return [container.querySelectorAll('.hw-filter-panel-actions button').length, chipButtons().length, submissions[0]];
  };
  expect(await seen()).toEqual([1, 0, false]); expect(await seen(() => {})).toEqual([2, 3, true]); expect(await seen()).toEqual([1, 0, false]);
});
it('[fp-rtl] shows Arabic text as given and writes no direction', async () => {
  await render(<div dir="rtl"><FilterPanel label="تصفية الطلبات" filterLabel="تصفية" applyLabel="تطبيق" activeCount={2} getActiveMessage={() => 'مرشحان'} /><AppliedFilters label="عوامل التصفية" items={[{ id: 'x', label: 'معتمد' }]} getRemoveLabel={item => `إزالة ${item.label}`} onRemove={() => {}} /></div>);
  expect(form().getAttribute('aria-label')).toBe('تصفية الطلبات'); expect(toggle().textContent).toBe('تصفية مرشحان'); expect(chipButtons()[0]!.getAttribute('aria-label')).toBe('إزالة معتمد'); expect(container.querySelectorAll('[dir]')).toHaveLength(1);
});
it('[fp-server] renders on the server and hydrates without a mismatch', async () => {
  const node = <><FilterPanel {...texts} activeCount={2} getActiveMessage={active} clearLabel="Clear" onClear={() => {}}><FilterGroup label="Status"><input name="q" /></FilterGroup><FilterGroup label="City" defaultOpen={false}><input name="city" /></FilterGroup></FilterPanel><AppliedFilters label="Applied filters" items={items} getRemoveLabel={removeLabel} onRemove={() => {}} /></>;
  const html = renderToString(node); expect(html).toContain('data-open="false"'); expect(html.match(/<details[^>]*open=""/g)).toHaveLength(1); expect(html.match(/<details/g)).toHaveLength(2);
  container.innerHTML = html; const before = markup(container); const recovered = vi.fn();
  await act(async () => { root = hydrateRoot(container, node, { onRecoverableError: recovered }); });
  expect(recovered).not.toHaveBeenCalled(); expect(markup(container)).toBe(before);
  await press(toggle()); expect(form().dataset.open).toBe('true');
});
