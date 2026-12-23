import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAppliedFilters, createFilterPanel, enhance } from '../src/index.js';
import type { AppliedFilterItem, AppliedFiltersOptions, FilterPanelOptions } from '../src/index.js';

const active = (count: number) => `${count} active`;
const items: AppliedFilterItem[] = [{ id: 'a', label: 'Approved' }, { id: 'b', label: 'Riyadh' }, { id: 'c', label: '2026' }];
const removeLabel = (item: AppliedFilterItem) => `Remove ${item.label}`;
// The same markup in the four adapters; the order of attributes and of classes is not part of it.
const panelMarkup = '<form class="hw-filter-panel" method="get" aria-label="Filter requests" data-open="false"><button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md" aria-expanded="false" aria-controls="{id}"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>Filter <span class="hw-filter-panel-count">2 active</span></button><div class="hw-filter-panel-content" id="{id}"><details class="hw-filter-group" aria-labelledby="{group}" open=""><summary class="hw-filter-group-summary" id="{group}">Status</summary><div class="hw-filter-group-content"><input name="q"></div></details><div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">Apply</button><button type="button" class="hw-button" data-variant="ghost" data-size="md">Clear</button></div></div></form>';
const chipsMarkup = '<ul role="list"><li><span class="hw-chip" data-tone="neutral">Approved<button type="button" aria-label="Remove Approved"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></span></li></ul>';
/** What an application writes: the text, the groups and the actions. */
const authored = ({ attributes = '', content = '<details class="hw-filter-group" open><summary class="hw-filter-group-summary">Status</summary><div class="hw-filter-group-content"><input name="q"></div></details>' } = {}) => `<form class="hw-filter-panel" data-hw="filter-panel" method="get"${attributes}><button class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>Filter</button><div class="hw-filter-panel-content">${content}<div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">Apply</button><button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-clear>Clear</button></div></div></form>`;
const chips = (list: AppliedFilterItem[], button = true) => `<div class="hw-applied-filters" data-hw="applied-filters"><ul role="list">${list.map(item => `<li data-hw-value="${item.id}"><span class="hw-chip" data-tone="neutral">${item.label}${button ? '<button type="button"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button>' : ''}</span></li>`).join('')}</ul></div>`;
/** Attributes named data-hw* belong to the enhancement and not to the rendered markup. */
function markup(source: Node | string): string {
  if (typeof source === 'string') { const holder = document.createElement('template'); holder.innerHTML = source; return [...holder.content.childNodes].map(markup).join(''); }
  if (source.nodeType === Node.TEXT_NODE) return source.textContent!;
  if (source.nodeType !== Node.ELEMENT_NODE) return '';
  const element = source as Element;
  return `<${element.localName}${[...element.attributes].filter(({ name }) => !name.startsWith('data-hw')).map(({ name, value }) => ` ${name}="${name === 'class' ? value.split(' ').sort().join(' ') : value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
let warn: ReturnType<typeof vi.spyOn>; let sheet: HTMLStyleElement; let container: HTMLElement;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:')).map(message => /requires "[^"]+"/.exec(message)![0].slice(10, -1));
const find = <T extends HTMLElement = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const form = () => find<HTMLFormElement>('form');
const toggle = () => find<HTMLButtonElement>('.hw-filter-panel-toggle');
const chipButtons = () => [...container.querySelectorAll<HTMLButtonElement>('.hw-chip > button')];
const settle = () => new Promise(resolve => setTimeout(resolve, 5));
const press = async (element: HTMLElement) => { element.focus(); element.click(); await settle(); };
const submit = async () => { form().requestSubmit(); await settle(); };
const panel = (options: FilterPanelOptions = {}, html = authored()) => { container.innerHTML = html; return createFilterPanel(form(), { label: 'Filter requests', ...options }); };
const applied = (options: AppliedFiltersOptions = {}, html = chips(items)) => { container.insertAdjacentHTML('beforeend', html); return createAppliedFilters(find('.hw-applied-filters'), { label: 'Applied filters', getRemoveLabel: removeLabel, ...options }); };
/** jsdom evaluates no media query: from 48rem the stylesheet hides the toggle, which is what this rule does. */
const wide = () => { sheet.textContent = '.hw-filter-panel-toggle { display: none; }'; };
/** The window becomes narrower than 48rem: the toggle shows, and the content only while the panel is open. jsdom has no
 * layout, so the callbacks stand for the observer that reports the new size of the toggle. */
const observers = new Set<() => void>();
const narrow = () => { sheet.textContent = '.hw-filter-panel:not([data-open="true"]) > .hw-filter-panel-content { display: none; }'; for (const resized of observers) resized(); };
/** Whether each submission was prevented when it left the component. Prevents all of them, because jsdom cannot navigate. */
const submissions: boolean[] = [];
const watch = (event: Event) => { submissions.push(event.defaultPrevented); event.preventDefault(); };
const events: unknown[] = [];
const record = (event: Event) => events.push((event as CustomEvent).detail);

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); sheet = document.createElement('style'); document.head.append(sheet); submissions.length = 0; events.length = 0; document.addEventListener('submit', watch); document.addEventListener('hw:change', record); observers.clear(); vi.stubGlobal('ResizeObserver', class { constructor(private readonly callback: () => void) {} observe() { observers.add(this.callback); } disconnect() { observers.delete(this.callback); } }); });
afterEach(() => { container.remove(); sheet.remove(); document.removeEventListener('submit', watch); document.removeEventListener('hw:change', record); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('[fp-markup] completes the authored panel to the markup of the other adapters', () => {
  panel({ activeCount: 2, getActiveMessage: active });
  const id = toggle().getAttribute('aria-controls')!;
  expect(id).toBe(find('.hw-filter-panel-content').id); expect(find('summary').id).toMatch(/^hw-filter-group-/); expect(markup(form())).toBe(markup(panelMarkup.replaceAll('{id}', id).replaceAll('{group}', find('summary').id))); expect(warnings()).toEqual([]);
});
it('[fp-name] keeps an authored name, else takes the option, else data-hw-label', () => {
  panel({}, authored({ attributes: ' aria-label="Own name"' })); expect(form().getAttribute('aria-label')).toBe('Own name');
  panel({}, authored({ attributes: ' aria-labelledby="heading"' })); expect(form().hasAttribute('aria-label')).toBe(false);
  panel({ label: undefined }, authored({ attributes: ' data-hw-label="From markup"' })); expect(form().getAttribute('aria-label')).toBe('From markup'); expect(warnings()).toEqual([]);
});
it('[fp-toggle] opens and closes from the toggle and reports each change once', async () => {
  const changes: boolean[] = []; const controller = panel({ onOpenChange: open => changes.push(open) });
  await press(toggle()); expect(form().dataset.open).toBe('true'); expect(toggle().getAttribute('aria-expanded')).toBe('true'); expect(controller.open).toBe(true);
  await press(toggle()); expect(form().dataset.open).toBe('false'); expect(toggle().getAttribute('aria-expanded')).toBe('false'); expect(changes).toEqual([true, false]); expect(events).toEqual([{ open: true }, { open: false }]);
  form().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); expect(changes).toHaveLength(2);
});
it('[fp-controlled] setOpen changes the state and notifies like an interaction', () => {
  const changes: boolean[] = []; const controller = panel({ onOpenChange: open => changes.push(open) });
  controller.setOpen(true); controller.setOpen(true); expect(form().dataset.open).toBe('true'); expect(changes).toEqual([true]);
});
it('[fp-default-open] starts open with the option or the authored data-open', () => {
  expect(panel({ open: true }).open).toBe(true); expect(form().dataset.open).toBe('true');
  expect(panel({}, authored({ attributes: ' data-open="true"' })).open).toBe(true); expect(toggle().getAttribute('aria-expanded')).toBe('true');
});
it('[fp-count] shows the count as text of the toggle only above 0, from a function or a template', () => {
  const controller = panel({}, authored({ attributes: ' data-hw-active-count="3" data-hw-active-message="{count} active"' })); expect(toggle().textContent).toBe('Filter 3 active');
  controller.setActiveCount(0); expect(find('.hw-filter-panel-count').hidden).toBe(true); expect(find('.hw-filter-panel-count').textContent).toBe('');
  controller.setActiveCount(1); expect(find('.hw-filter-panel-count').hidden).toBe(false); expect(toggle().textContent).toBe('Filter 1 active');
  panel(); expect(toggle().textContent).toBe('Filter'); expect(find('.hw-filter-panel-count')).toBeNull();
});
it('[fp-apply] prevents the native submission, reports the form data and closes to the toggle first', async () => {
  const log: unknown[] = [];
  panel({ open: true, onOpenChange: open => log.push(open), onApply: data => log.push([...data], document.activeElement === toggle()) }, authored({ content: '<input name="q" value="permit"><input name="off" disabled>' }));
  await press(find('button[type="submit"]'));
  expect(submissions).toEqual([true]); expect(log).toEqual([false, [['q', 'permit']], true]); expect(form().dataset.open).toBe('false'); expect(document.activeElement).toBe(toggle());
  expect(events).toHaveLength(2); expect([...(events[1] as { apply: FormData }).apply]).toEqual([['q', 'permit']]);
});
it('[fp-apply-focus] lets the application move focus in its handler', async () => {
  panel({ open: true, onApply: () => find('#results').focus() }); container.insertAdjacentHTML('beforeend', '<h2 id="results" tabindex="-1">Results</h2>');
  await submit(); expect(document.activeElement).toBe(find('#results'));
});
it('[fp-apply-wide] leaves focus and the open state while the toggle is not displayed', async () => {
  wide(); const onApply = vi.fn(); panel({ open: true, onApply });
  find('input').focus(); await submit();
  expect(onApply).toHaveBeenCalledTimes(1); expect(document.activeElement).toBe(find('input')); expect(form().dataset.open).toBe('true');
});
it('[fp-apply-outside] closes and leaves the focus outside the panel when the submission came from there', async () => {
  const onApply = vi.fn(); panel({ open: true, onApply }, authored({ attributes: ' id="filters"' })); container.insertAdjacentHTML('beforeend', '<button id="outside" type="submit" form="filters">Show results</button>');
  await press(find('#outside')); expect(onApply).toHaveBeenCalledTimes(1); expect(form().dataset.open).toBe('false'); expect(document.activeElement).toBe(find('#outside'));
});
it('[fp-native] submits natively without an apply handler', async () => {
  panel({ open: true }); await submit(); expect(submissions).toEqual([false]); expect(form().dataset.open).toBe('true'); expect(events).toEqual([]);
});
it('[fp-submit-prevented] does not apply a submission the application prevented', async () => {
  container.innerHTML = authored(); form().addEventListener('submit', event => event.preventDefault()); const onApply = vi.fn();
  createFilterPanel(form(), { label: 'Filter requests', onApply }); await submit(); expect(onApply).not.toHaveBeenCalled();
});
it('[fp-clear] reports the authored clear button and resets nothing itself', async () => {
  const onClear = vi.fn(); panel({ onClear }, authored({ content: '<input name="q" value="applied">' }));
  find<HTMLInputElement>('input').value = 'typed'; await press(find('[data-hw-clear]'));
  expect(onClear).toHaveBeenCalledTimes(1); expect(events).toEqual([{ clear: true }]); expect(find<HTMLInputElement>('input').value).toBe('typed'); expect(submissions).toEqual([]);
});
it('[fp-invalid] opens the closed panel and the closed group around an invalid control', async () => {
  const onApply = vi.fn(); panel({ onApply }, authored({ content: '<details class="hw-filter-group"><summary>Status</summary><input name="q" required></details><details class="hw-filter-group"><summary>City</summary><input name="city"></details>' }));
  form().requestSubmit(); expect(onApply).not.toHaveBeenCalled(); expect(form().dataset.open).toBe('true'); expect([...container.querySelectorAll('details')].map(group => group.open)).toEqual([true, false]); expect(events).toEqual([{ open: true }]);
  await settle();
});
it('[fp-invalid-script] opens before the event returns and reports each change once for several invalid controls', async () => {
  const changes: string[] = []; panel({ onOpenChange: open => changes.push(`panel ${open}`) }, authored({ content: '<details class="hw-filter-group"><summary>Status</summary><input required><input required></details>' }));
  form().requestSubmit(); expect([form().dataset.open, find<HTMLDetailsElement>('details').open]).toEqual(['true', true]); await settle(); expect(changes).toEqual(['panel true']);
});
it('[fp-chips] builds the chips of the other adapters from items, and is hidden without items', () => {
  const controller = applied({ items: items.slice(0, 1), onRemove: () => {} }, '<div class="hw-applied-filters"></div>');
  const root = find('.hw-applied-filters');
  expect(markup(root)).toBe(markup(`<div class="hw-applied-filters" role="group" aria-label="Applied filters">${chipsMarkup}</div>`));
  controller.setItems([]); expect(root.hidden).toBe(true); expect(root.textContent).toBe(''); controller.setItems(items); expect(root.hidden).toBe(false); expect(root.textContent).toBe('ApprovedRiyadh2026'); expect(warnings()).toEqual([]);
});
it('[fp-chips-authored] keeps the authored chips and names their buttons', () => {
  applied({}, chips(items.slice(0, 1))); expect(markup(find('.hw-applied-filters'))).toBe(markup(`<div class="hw-applied-filters" role="group" aria-label="Applied filters">${chipsMarkup}</div>`));
  container.replaceChildren(); const controller = applied({}, chips(items.slice(0, 1), false)); controller.setItems(items); expect(chipButtons()).toEqual([]);
});
it('[fp-remove] reports the id and moves focus to the next chip, the previous one, then the toggle', async () => {
  const log: string[] = []; let current = items; panel();
  const controller = applied({ onRemove: id => { log.push(id); current = current.filter(item => item.id !== id); controller.setItems(current); } });
  await press(chipButtons()[1]!); expect(log).toEqual(['b']); expect(events).toEqual([{ remove: 'b' }]); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove 2026');
  await press(chipButtons()[1]!); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Approved');
  await press(chipButtons()[0]!); expect(find('.hw-applied-filters').hidden).toBe(true); expect(document.activeElement).toBe(toggle());
});
it('[fp-remove-wide] moves focus to the first control of the panel while the toggle is not displayed', async () => {
  wide(); panel(); const controller = applied({ onRemove: () => controller.setItems([]) }, chips(items.slice(0, 1)));
  await press(chipButtons()[0]!); expect(document.activeElement).toBe(find('input'));
});
it('[fp-remove-late] recovers focus after a delayed removal, and not when the item stays', async () => {
  const controller = applied(); await press(chipButtons()[0]!); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Approved');
  controller.setItems(items.slice(1)); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Riyadh');
  // An application that enhances its markup removes the authored item from the document itself.
  await press(chipButtons()[0]!); find('[data-hw-value="b"]').remove(); await settle(); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove 2026');
});
it('[fp-chips-text] keeps an authored chip whose remove button shows text, with the focus order it has', async () => {
  const text = (list: AppliedFilterItem[]) => chips(list).replaceAll(/<span class="hw-icon".*?<\/span>/g, '&times;').replaceAll('<button', '<button aria-label="Remove"');
  let current = items; panel(); const controller = applied({ onRemove: id => { current = current.filter(item => item.id !== id); controller.setItems(current); } }, text(items)); const last = find('[data-hw-value="c"]');
  await press(chipButtons()[1]!); expect(find('[data-hw-value="c"]')).toBe(last); expect(document.activeElement).toBe(last.querySelector('button'));
});
it('[fp-chips-label] keeps the focus on the remove button of an item whose label changes', () => {
  const controller = applied({ items, onRemove: () => {} }, '<div class="hw-applied-filters"></div>'); chipButtons()[1]!.focus();
  controller.setItems([items[0]!, { id: 'b', label: 'Jeddah' }, items[2]!]); expect(find('.hw-applied-filters').textContent).toBe('ApprovedJeddah2026'); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Jeddah');
});
it('[fp-text] writes nothing for missing text and reports each once', () => {
  for (let turn = 0; turn < 2; turn++) { container.replaceChildren(); panel({ label: undefined, activeCount: 1 }); applied({ label: undefined, getRemoveLabel: undefined }, chips(items.slice(0, 1))); }
  expect(form().hasAttribute('aria-label')).toBe(false); expect(find('.hw-filter-panel-count')).toBeNull(); expect(find('.hw-applied-filters').hasAttribute('aria-label')).toBe(false); expect(chipButtons()[0]!.hasAttribute('aria-label')).toBe(false);
  expect(warnings().sort()).toEqual(['getActiveMessage', 'getRemoveLabel', 'label', 'label']);
});
it('[fp-rtl] shows Arabic text as given and writes no direction', () => {
  container.dir = 'rtl'; panel({ label: 'تصفية الطلبات', activeCount: 2, getActiveMessage: () => 'مرشحان' }); applied({ label: undefined, getRemoveLabel: undefined, items: [{ id: 'x', label: 'معتمد' }], onRemove: () => {} }, '<div class="hw-applied-filters" data-hw-label="عوامل التصفية" data-hw-remove-label="إزالة {label}"></div>');
  expect(form().getAttribute('aria-label')).toBe('تصفية الطلبات'); expect(toggle().textContent).toBe('Filter مرشحان'); expect(find('.hw-applied-filters').getAttribute('aria-label')).toBe('عوامل التصفية'); expect(chipButtons()[0]!.getAttribute('aria-label')).toBe('إزالة معتمد'); expect(container.querySelectorAll('[dir]')).toHaveLength(0);
});
it('[fp-invalid-layout] reads the layout while the event is dispatched, once the panel and the group are open: Safari needs it to focus the control', () => {
  panel({}, authored({ content: '<details class="hw-filter-group"><summary class="hw-filter-group-summary">Status</summary><div class="hw-filter-group-content"><input required></div></details>' })); const read: unknown[] = [];
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => { read.push([form().dataset.open, find<HTMLDetailsElement>('details').open]); return {} as DOMRect; });
  find('input').dispatchEvent(new Event('invalid', { cancelable: true })); expect(read.at(-1)).toEqual(['true', true]);
});
it('[fp-narrow] opens the closed panel when it would disappear around the focused control, and reports it once', () => {
  const changes: boolean[] = []; wide(); const controller = panel({ onOpenChange: open => changes.push(open) });
  find('input').focus(); narrow(); expect(form().dataset.open).toBe('true'); expect(changes).toEqual([true]); expect(events).toEqual([{ open: true }]); expect(document.activeElement).toBe(find('input')); narrow(); expect(changes).toEqual([true]);
  controller.setOpen(false); toggle().focus(); narrow(); expect(changes).toEqual([true, false]); expect(form().dataset.open).toBe('false');
  expect(observers.size).toBe(1); controller.destroy(); expect(observers.size).toBe(0);
});
it('[fp-group-name] names a group by its summary, unless the markup names it, and takes the name away again', () => {
  const group = (attributes: string, summary = '') => `<details class="hw-filter-group"${attributes}><summary class="hw-filter-group-summary"${summary}>Text</summary></details>`;
  const html = authored({ content: `${group('')}${group('', ' id="city"')}${group(' aria-label="Date of the request"')}${group(' aria-labelledby="heading"')}<details class="hw-filter-group"></details>` }); container.innerHTML = html; const before = container.innerHTML;
  const controller = createFilterPanel(form(), { label: 'Filter requests' }), summaries = [...container.querySelectorAll('summary')].map(summary => summary.id);
  expect(summaries[0]).toMatch(/^hw-filter-group-/); expect(summaries.slice(1)).toEqual(['city', '', '']);
  expect([...container.querySelectorAll('details')].map(details => [details.getAttribute('aria-label'), details.getAttribute('aria-labelledby')])).toEqual([[null, summaries[0]], [null, 'city'], ['Date of the request', null], [null, 'heading'], [null, null]]);
  controller.destroy(); expect(container.innerHTML).toBe(before);
});
it('[fp-cleanup] destroy restores the authored markup, stops listening and allows a second controller', async () => {
  container.innerHTML = authored() + chips(items); const before = container.innerHTML;
  for (let turn = 0; turn < 2; turn++) {
    const onRemove = vi.fn(), onApply = vi.fn();
    const first = createFilterPanel(form(), { label: 'Filter requests', activeCount: 2, getActiveMessage: active, onApply }), second = createAppliedFilters(find('.hw-applied-filters'), { label: 'Applied filters', getRemoveLabel: removeLabel, onRemove });
    first.setOpen(true); second.setItems([{ id: 'z', label: 'New' }, items[0]!]); expect(container.innerHTML).not.toBe(before);
    first.destroy(); second.destroy(); expect(container.innerHTML).toBe(before);
    first.setOpen(true); second.setItems([]); toggle().click(); chipButtons()[0]!.click(); await submit(); expect(container.innerHTML).toBe(before); expect(onRemove).not.toHaveBeenCalled(); expect(onApply).not.toHaveBeenCalled();
  }
});
it('[fp-enhance] is enhanced by data-hw', async () => {
  container.innerHTML = authored({ attributes: ' aria-label="Filter"' }) + chips(items).replace('<div', '<div aria-label="Applied" data-hw-remove-label="Remove {label}"');
  const release = enhance(container); expect(form().dataset.open).toBe('false'); expect(chipButtons()[0]!.getAttribute('aria-label')).toBe('Remove Approved');
  await press(toggle()); expect(form().dataset.open).toBe('true'); release(); expect(form().hasAttribute('data-open')).toBe(false); expect(warnings()).toEqual([]);
});
