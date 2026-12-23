import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, ref, shallowRef } from 'vue';
import type { App, Component, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { AppliedFilters, FilterGroup, FilterPanel } from '../src/index.js';
import type { AppliedFilterItem } from '../src/index.js';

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
const loose = (component: unknown) => component as Component;
let container: HTMLElement; let app: App | undefined; let warn: ReturnType<typeof vi.spyOn>; let error: ReturnType<typeof vi.spyOn>; let sheet: HTMLStyleElement;
let content: ReturnType<typeof shallowRef<() => VNodeChild>>;
const messages = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]));
const warnings = () => messages().filter(message => message.startsWith('Hawiyah:')).map(message => /requires "[^"]+"/.exec(message)![0].slice(10, -1));
/** Renders the content, or replaces what is rendered now. The clock moves on after the first render: Vue drops an event of the
 * millisecond in which a listener was attached when another listener has seen it first, such as the one on the form. */
async function render(view: () => VNodeChild) {
  if (app) { content.value = view; await nextTick(); return; }
  content = shallowRef(view); app = createApp({ render: () => content.value!() }); app.mount(container); await nextTick();
  const rendered = Date.now(); while (Date.now() === rendered) await settle();
}
const find = <T extends HTMLElement = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const form = () => find<HTMLFormElement>('form');
const toggle = () => find<HTMLButtonElement>('.hw-filter-panel-toggle');
const chipButtons = () => [...container.querySelectorAll<HTMLButtonElement>('.hw-chip > button')];
const settle = () => new Promise(resolve => setTimeout(resolve, 5));
const press = async (element: HTMLElement) => { element.focus(); element.click(); await settle(); };
const submit = async () => { form().requestSubmit(); await settle(); };
/** jsdom evaluates no media query: from 48rem the stylesheet hides the toggle, which is what this rule does. */
const wide = () => { sheet.textContent = '.hw-filter-panel-toggle { display: none; }'; };
/** The window becomes narrower than 48rem: the toggle shows, and the content only while the panel is open. jsdom has no
 * layout, so the callbacks stand for the observer that reports the new size of the toggle. */
const observers = new Set<() => void>();
const narrow = async () => { sheet.textContent = '.hw-filter-panel:not([data-open="true"]) > .hw-filter-panel-content { display: none; }'; for (const resized of observers) resized(); await settle(); };
/** Whether each submission was prevented when it left the component. Prevents all of them, because jsdom cannot navigate. */
const submissions: boolean[] = [];
const watch = (event: Event) => { submissions.push(event.defaultPrevented); event.preventDefault(); };

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); error = vi.spyOn(console, 'error').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); sheet = document.createElement('style'); document.head.append(sheet); submissions.length = 0; document.addEventListener('submit', watch); observers.clear(); vi.stubGlobal('ResizeObserver', class { constructor(private readonly callback: () => void) {} observe() { observers.add(this.callback); } disconnect() { observers.delete(this.callback); } }); });
afterEach(() => { app?.unmount(); app = undefined; expect(error).not.toHaveBeenCalled(); container.remove(); sheet.remove(); document.removeEventListener('submit', watch); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('[fp-markup] renders the closed panel, its open group and its actions', async () => {
  await render(() => h(FilterPanel, { ...texts, activeCount: 2, getActiveMessage: active, onApply: () => {}, clearLabel: 'Clear', onClear: () => {} }, () => h(FilterGroup, { label: 'Status' }, () => h('input', { name: 'q' }))));
  const id = toggle().getAttribute('aria-controls')!;
  expect(id).toMatch(/-content$/); expect(markup(form())).toBe(markup(panelMarkup.replaceAll('{id}', id).replaceAll('{group}', find('summary').id))); expect(messages()).toEqual([]);
});
it('[fp-name] is named by aria-label, else aria-labelledby, else label, and passes root attributes on', async () => {
  await render(() => h(FilterPanel, { filterLabel: 'Filter', applyLabel: 'Apply', 'aria-labelledby': 'heading', id: 'filters', class: 'extra', action: '/requests', method: 'post' }));
  expect(form().hasAttribute('aria-label')).toBe(false); expect(form().getAttribute('aria-labelledby')).toBe('heading'); expect([...form().classList].sort()).toEqual(['extra', 'hw-filter-panel']);
  expect(form().getAttribute('action')).toBe('/requests'); expect(form().getAttribute('method')).toBe('post'); expect(find('.hw-filter-panel-content').id).toBe('filters-content');
  await render(() => h(FilterPanel, { ...texts, 'aria-label': 'Own name' })); expect(form().getAttribute('aria-label')).toBe('Own name'); expect(messages()).toEqual([]);
});
it('[fp-toggle] opens and closes from the toggle and reports each change once', async () => {
  const changes: boolean[] = [];
  await render(() => h(FilterPanel, { ...texts, 'onUpdate:open': (open: boolean) => changes.push(open) }));
  await press(toggle()); expect(form().dataset.open).toBe('true'); expect(toggle().getAttribute('aria-expanded')).toBe('true');
  await press(toggle()); expect(form().dataset.open).toBe('false'); expect(toggle().getAttribute('aria-expanded')).toBe('false'); expect(changes).toEqual([true, false]);
  form().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await nextTick(); expect(changes).toHaveLength(2);
});
it('[fp-controlled] shows the bound open value until the application changes it', async () => {
  const changes: boolean[] = [], open = ref(false);
  await render(() => h(FilterPanel, { ...texts, open: open.value, 'onUpdate:open': (next: boolean) => changes.push(next) }));
  await press(toggle()); expect(changes).toEqual([true]); expect(form().dataset.open).toBe('false');
  open.value = true; await nextTick(); expect(form().dataset.open).toBe('true'); expect(changes).toEqual([true]);
});
it('[fp-default-open] starts open with defaultOpen', async () => { await render(() => h(FilterPanel, { ...texts, defaultOpen: true })); expect(form().dataset.open).toBe('true'); });
it('[fp-count] shows the count as text of the toggle only above 0', async () => {
  await render(() => h(FilterPanel, { ...texts, activeCount: 3, getActiveMessage: active })); expect(toggle().textContent).toBe('Filter 3 active');
  await render(() => h(FilterPanel, { ...texts, activeCount: 0, getActiveMessage: active })); expect(toggle().textContent).toBe('Filter'); expect(find('.hw-filter-panel-count')).toBeNull();
});
it('[fp-apply] prevents the native submission, reports the form data and closes to the toggle first', async () => {
  const log: unknown[] = [];
  await render(() => h(FilterPanel, { ...texts, defaultOpen: true, 'onUpdate:open': (open: boolean) => log.push(open), onApply: (data: FormData) => log.push([...data], document.activeElement === toggle()) }, () => [h('input', { name: 'q', value: 'permit' }), h('input', { name: 'off', disabled: true })]));
  await press(find('button[type="submit"]'));
  expect(submissions).toEqual([true]); expect(log).toEqual([false, [['q', 'permit']], true]); expect(form().dataset.open).toBe('false'); expect(document.activeElement).toBe(toggle());
});
it('[fp-apply-focus] lets the application move focus in its handler', async () => {
  await render(() => [h(FilterPanel, { ...texts, defaultOpen: true, onApply: () => find('#results').focus() }), h('h2', { id: 'results', tabindex: -1 }, 'Results')]);
  await submit(); expect(document.activeElement).toBe(find('#results'));
});
it('[fp-apply-wide] leaves focus and the open state while the toggle is not displayed', async () => {
  wide(); const applied = vi.fn();
  await render(() => h(FilterPanel, { ...texts, defaultOpen: true, onApply: applied }, () => h('input', { name: 'q' })));
  find('input').focus(); await submit();
  expect(applied).toHaveBeenCalledTimes(1); expect(document.activeElement).toBe(find('input')); expect(form().dataset.open).toBe('true');
});
it('[fp-apply-outside] closes and leaves the focus outside the panel when the submission came from there', async () => {
  const applied = vi.fn(); await render(() => [h(FilterPanel, { ...texts, id: 'filters', defaultOpen: true, onApply: applied }), h('button', { id: 'outside', type: 'submit', form: 'filters' }, 'Show results')]);
  await press(find('#outside')); expect(applied).toHaveBeenCalledTimes(1); expect(form().dataset.open).toBe('false'); expect(document.activeElement).toBe(find('#outside'));
});
it('[fp-native] submits natively without an apply listener', async () => {
  await render(() => h(FilterPanel, { ...texts, defaultOpen: true, action: '/requests' })); await submit();
  expect(submissions).toEqual([false]); expect(form().dataset.open).toBe('true');
});
it('[fp-submit-prevented] does not apply a submission the application prevented', async () => {
  const applied = vi.fn(); await render(() => h(loose(FilterPanel), { ...texts, onSubmit: (event: Event) => event.preventDefault(), onApply: applied })); await submit(); expect(applied).not.toHaveBeenCalled();
});
it('[fp-clear] renders the clear button only while the listener is bound and resets nothing itself', async () => {
  const cleared = vi.fn(), input = () => h('input', { name: 'q', value: 'applied' });
  await render(() => h(FilterPanel, texts, input)); expect(container.querySelectorAll('.hw-filter-panel-actions button')).toHaveLength(1);
  await render(() => h(FilterPanel, { ...texts, clearLabel: 'Clear', onClear: cleared }, input));
  find<HTMLInputElement>('input').value = 'typed'; await press(find('.hw-filter-panel-actions button[type="button"]'));
  expect(cleared).toHaveBeenCalledTimes(1); expect(cleared).toHaveBeenCalledWith(); expect(find<HTMLInputElement>('input').value).toBe('typed'); expect(submissions).toEqual([]);
});
it('[fp-clear-unbound] moves focus to the submit button when clearing also takes the clear button away', async () => {
  const count = ref(2); await render(() => h(FilterPanel, { ...texts, activeCount: count.value, getActiveMessage: active, clearLabel: 'Clear', onClear: count.value ? () => { count.value = 0; } : undefined }));
  await press(find('.hw-filter-panel-actions button[type="button"]')); expect(find('.hw-filter-panel-actions button[type="button"]')).toBeNull(); expect(document.activeElement).toBe(find('button[type="submit"]'));
});
it('[fp-invalid] opens the closed panel and the closed group around an invalid control', async () => {
  const changes: string[] = [], applied = vi.fn();
  await render(() => h(FilterPanel, { ...texts, onApply: applied, 'onUpdate:open': (open: boolean) => changes.push(`panel ${open}`) }, () => [h(FilterGroup, { label: 'Status', defaultOpen: false, 'onUpdate:open': (open: boolean) => changes.push(`group ${open}`) }, () => h('input', { name: 'q', required: true })), h(FilterGroup, { label: 'City', defaultOpen: false }, () => h('input', { name: 'city' }))]));
  await submit();
  expect(applied).not.toHaveBeenCalled(); expect(form().dataset.open).toBe('true'); expect([...container.querySelectorAll('details')].map(group => group.open)).toEqual([true, false]); expect(changes.sort()).toEqual(['group true', 'panel true']);
});
it('[fp-invalid-script] opens before the event returns and reports each change once for several invalid controls', async () => {
  const changes: string[] = [], during: unknown[] = [], panel = ref(false), group = ref(false), keep = ref(false);
  await render(() => h(FilterPanel, { ...texts, open: panel.value, 'onUpdate:open': (open: boolean) => { changes.push(`panel ${open}`); if (!keep.value) panel.value = open; } }, () => h(FilterGroup, { label: 'Status', open: group.value, 'onUpdate:open': (open: boolean) => { changes.push(`group ${open}`); if (!keep.value) group.value = open; } }, () => [h('input', { required: true }), h('input', { required: true })])));
  // The JavaScript stack is not empty while the event is dispatched, so nothing that waits for a microtask has run.
  const script = async () => { form().requestSubmit(); during.push(form().dataset.open, find<HTMLDetailsElement>('details').open); await settle(); };
  await script(); expect(during).toEqual(['true', true]); expect(changes.sort()).toEqual(['group true', 'panel true']); expect(form().dataset.open).toBe('true');
  panel.value = group.value = false; keep.value = true; await settle(); await script(); expect(form().dataset.open).toBe('false'); expect(find<HTMLDetailsElement>('details').open).toBe(false);
});
it('[fp-invalid-layout] reads the layout while the event is dispatched, once the panel and the group are open: Safari needs it to focus the control', async () => {
  await render(() => h(FilterPanel, texts, () => h(FilterGroup, { label: 'Status', open: undefined, defaultOpen: false }, () => h('input', { required: true })))); const read: unknown[] = [];
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => { read.push([form().dataset.open, find<HTMLDetailsElement>('details').open]); return {} as DOMRect; });
  find('input').dispatchEvent(new Event('invalid', { cancelable: true })); expect(read.at(-1)).toEqual(['true', true]); await settle();
});
it('[fp-narrow] opens the closed panel when it would disappear around the focused control, and reports it once', async () => {
  const changes: boolean[] = [], view = (props: Record<string, unknown> = {}) => () => h(FilterPanel, { ...texts, 'onUpdate:open': (open: boolean) => changes.push(open), ...props }, () => h('input', { name: 'q' }));
  wide(); await render(view()); find('input').focus();
  await narrow(); expect(form().dataset.open).toBe('true'); expect(changes).toEqual([true]); expect(document.activeElement).toBe(find('input')); await narrow(); expect(changes).toEqual([true]);
  // The application decides about a bound value; focus outside the content changes nothing.
  wide(); await render(view({ key: 'bound', open: false })); find('input').focus(); await narrow(); expect(changes).toEqual([true, true]); expect(form().dataset.open).toBe('false');
  await render(view({ key: 'outside' })); toggle().focus(); await narrow(); expect(changes).toHaveLength(2); expect(form().dataset.open).toBe('false');
  expect(observers.size).toBe(1); await render(() => null); expect(observers.size).toBe(0);
});
it('[fp-group] is open by default, toggles from the summary and reports each change once', async () => {
  const changes: boolean[] = [];
  await render(() => h(FilterGroup, { label: 'Status', 'onUpdate:open': (open: boolean) => changes.push(open) }, () => h('input')));
  const group = find<HTMLDetailsElement>('details'), summary = find('summary');
  expect(group.open).toBe(true); await press(summary); expect(group.open).toBe(false); await press(summary); expect(group.open).toBe(true); expect(changes).toEqual([false, true]);
});
it('[fp-group-name] is a group named by its summary, unless the application names it', async () => {
  const names = () => [...container.querySelectorAll('details')].map(group => [group.getAttribute('aria-label'), group.getAttribute('aria-labelledby'), group.querySelector('summary')!.id]);
  await render(() => [h(FilterGroup, { label: 'Status' }), h(FilterGroup, { label: 'City', id: 'city' }), h(FilterGroup, { label: 'Date', id: 'date', 'aria-label': 'Date of the request' }), h(FilterGroup, { label: 'Fee', id: 'fee', 'aria-labelledby': 'heading fee-label' })]);
  const [first, ...others] = names(); expect(first![1]).toBe(first![2]); expect(first![2]).toMatch(/^hw-filter-group-.+-label$/);
  expect(others).toEqual([[null, 'city-label', 'city-label'], ['Date of the request', null, 'date-label'], [null, 'heading fee-label', 'fee-label']]);
});
it('[fp-group-native] follows a disclosure the browser opens itself, and a controlled value wins', async () => {
  const changes: boolean[] = [], report = { 'onUpdate:open': (open: boolean) => changes.push(open) };
  const reveal = async () => { find<HTMLDetailsElement>('details').open = true; await settle(); };
  await render(() => h(FilterGroup, { label: 'Status', defaultOpen: false, ...report })); await reveal(); expect(changes).toEqual([true]);
  await press(find('summary')); expect(find<HTMLDetailsElement>('details').open).toBe(false);
  await render(() => h(FilterGroup, { key: 'controlled', label: 'Status', open: false, ...report })); changes.length = 0;
  await reveal(); expect(changes).toEqual([true]); expect(find<HTMLDetailsElement>('details').open).toBe(false);
  await press(find('summary')); expect(changes).toEqual([true, true]); expect(find<HTMLDetailsElement>('details').open).toBe(false);
});
it('[fp-chips] renders a named group of chips, and nothing without items', async () => {
  await render(() => h(AppliedFilters, { label: 'Applied filters', items: items.slice(0, 1), getRemoveLabel: removeLabel, onRemove: () => {} }));
  expect(markup(find('.hw-applied-filters'))).toBe(markup(`<div class="hw-applied-filters" role="group" aria-label="Applied filters">${chipsMarkup}</div>`));
  await render(() => h(AppliedFilters, { label: 'Applied filters', items })); expect(chipButtons()).toEqual([]); expect(container.textContent).toBe('ApprovedRiyadh2026');
  await render(() => h(AppliedFilters, { label: 'Applied filters', items: [] })); expect(container.children).toHaveLength(0); expect(container.textContent).toBe(''); expect(messages()).toEqual([]);
});
async function list({ initial = items, unmountEmpty = false, log = [] as string[] } = {}) {
  const current = ref(initial);
  await render(() => [
    h(FilterPanel, texts, () => h(FilterGroup, { label: 'Status' }, () => h('input', { id: 'first' }))),
    unmountEmpty && !current.value.length ? null : h(AppliedFilters, { label: 'Applied filters', items: current.value, getRemoveLabel: removeLabel, onRemove: (id: string) => { log.push(id); current.value = current.value.filter(item => item.id !== id); } }),
  ]);
}
it('[fp-remove] reports the id and moves focus to the next chip, the previous one, then the toggle', async () => {
  const log: string[] = []; await list({ log });
  await press(chipButtons()[1]!); expect(log).toEqual(['b']); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove 2026');
  await press(chipButtons()[1]!); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Approved');
  await press(chipButtons()[0]!); expect(find('.hw-applied-filters')).toBeNull(); expect(document.activeElement).toBe(toggle());
});
it('[fp-remove-wide] moves focus to the first control of the panel while the toggle is not displayed', async () => {
  wide(); await list({ initial: items.slice(0, 1) }); await press(chipButtons()[0]!); expect(document.activeElement).toBe(find('#first'));
});
it('[fp-remove-unmount] also recovers focus when the application removes the whole list', async () => {
  await list({ initial: items.slice(0, 1), unmountEmpty: true }); await press(chipButtons()[0]!); expect(document.activeElement).toBe(toggle());
});
it('[fp-remove-remount] finds the panel again when the removal renders a new one', async () => {
  const current = ref(items.slice(0, 1)); await render(() => [h(FilterPanel, { key: current.value.length, ...texts }), h(AppliedFilters, { label: 'Applied filters', items: current.value, getRemoveLabel: removeLabel, onRemove: () => { current.value = []; } })]);
  await press(chipButtons()[0]!); expect(document.activeElement).toBe(toggle());
});
it('[fp-remove-late] recovers focus once a delayed removal is rendered, and not when the item stays', async () => {
  const current = ref(items); await render(() => h(AppliedFilters, { label: 'Applied filters', items: current.value, getRemoveLabel: removeLabel, onRemove: () => {} }));
  await press(chipButtons()[0]!); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Approved');
  current.value = items.slice(1); await nextTick(); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Riyadh');
});
it('[fp-text] renders nothing for missing text and reports each once', async () => {
  const view = () => [h(loose(FilterPanel), { activeCount: 1, onClear: () => {} }, () => h(loose(FilterGroup))), h(AppliedFilters, { items: items.slice(0, 1), onRemove: () => {} })];
  await render(view); await render(() => view());
  expect(form().hasAttribute('aria-label')).toBe(false); expect(toggle().textContent).toBe(''); expect(find('.hw-filter-panel-count')).toBeNull(); expect(find('.hw-filter-panel-actions').textContent).toBe(''); expect(find('summary').textContent).toBe(''); expect(find('details').hasAttribute('aria-labelledby')).toBe(false);
  expect(find('.hw-applied-filters').hasAttribute('aria-label')).toBe(false); expect(chipButtons()[0]!.hasAttribute('aria-label')).toBe(false);
  expect(warnings().sort()).toEqual(['applyLabel', 'clearLabel', 'filterLabel', 'getActiveMessage', 'getRemoveLabel', 'label', 'label', 'label', 'removeLabel']);
});
it('[fp-listeners] follows a listener that is bound or removed while nothing else changes', async () => {
  const bound = ref(false), on = () => bound.value ? () => {} : undefined;
  await render(() => [h(FilterPanel, { ...texts, clearLabel: 'Clear', onClear: on(), onApply: on() }), h(AppliedFilters, { label: 'Applied filters', items, getRemoveLabel: removeLabel, onRemove: on() })]);
  const seen = async () => { await nextTick(); submissions.length = 0; await submit(); return [container.querySelectorAll('.hw-filter-panel-actions button').length, chipButtons().length, submissions[0]]; };
  expect(await seen()).toEqual([1, 0, false]); bound.value = true; expect(await seen()).toEqual([2, 3, true]); bound.value = false; expect(await seen()).toEqual([1, 0, false]);
});
it('[fp-rtl] shows Arabic text as given and writes no direction', async () => {
  await render(() => h('div', { dir: 'rtl' }, [h(FilterPanel, { label: 'تصفية الطلبات', filterLabel: 'تصفية', applyLabel: 'تطبيق', activeCount: 2, getActiveMessage: () => 'مرشحان' }), h(AppliedFilters, { label: 'عوامل التصفية', items: [{ id: 'x', label: 'معتمد' }], getRemoveLabel: (item: AppliedFilterItem) => `إزالة ${item.label}`, onRemove: () => {} })]));
  expect(form().getAttribute('aria-label')).toBe('تصفية الطلبات'); expect(toggle().textContent).toBe('تصفية مرشحان'); expect(chipButtons()[0]!.getAttribute('aria-label')).toBe('إزالة معتمد'); expect(container.querySelectorAll('[dir]')).toHaveLength(1);
});
it('[fp-server] renders on the server and hydrates without a mismatch', async () => {
  const view = { render: () => [h(FilterPanel, { ...texts, activeCount: 2, getActiveMessage: active, clearLabel: 'Clear', onClear: () => {} }, () => [h(FilterGroup, { label: 'Status' }, () => h('input', { name: 'q' })), h(FilterGroup, { label: 'City', defaultOpen: false }, () => h('input', { name: 'city' }))]), h(AppliedFilters, { label: 'Applied filters', items, getRemoveLabel: removeLabel, onRemove: () => {} })] };
  const html = await renderToString(createSSRApp(view)); expect(html).toContain('data-open="false"'); expect(html.match(/<details[^>]*\sopen/g)).toHaveLength(1); expect(html.match(/<details/g)).toHaveLength(2);
  container.innerHTML = html; const before = markup(container);
  app = createSSRApp(view); app.mount(container); await nextTick();
  expect(messages()).toEqual([]); expect(markup(container)).toBe(before);
  await press(toggle()); expect(form().dataset.open).toBe('true');
});
