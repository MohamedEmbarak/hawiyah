import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import type { HwAppliedFilterItem } from '@hawiyah/angular';
import { contentOf, markup, page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

const items: HwAppliedFilterItem[] = [{ id: 'a', label: 'Approved' }, { id: 'b', label: 'Riyadh' }, { id: 'c', label: '2026' }];
const functions = { count: (count: number) => `${count} active`, name: (item: HwAppliedFilterItem) => `Remove ${item.label}` };
const texts = 'label="Filter requests" filterLabel="Filter" applyLabel="Apply"';
// The same markup in the four adapters, inside the hosts of the panel and of the group.
const panelMarkup = '<form class="hw-filter-panel" method="get" aria-label="Filter requests" data-open="false"><button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md" aria-expanded="false" aria-controls="{id}"><hw-icon class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></hw-icon>Filter <span class="hw-filter-panel-count">2 active</span></button><div class="hw-filter-panel-content" id="{id}"><hw-filter-group label="Status"><details class="hw-filter-group" aria-labelledby="{group}" open=""><summary class="hw-filter-group-summary" id="{group}">Status</summary><div class="hw-filter-group-content"><input name="q"></div></details></hw-filter-group><div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">Apply</button><button type="button" class="hw-button" data-variant="ghost" data-size="md">Clear</button></div></div></form>';
const chipsMarkup = '<ul role="list"><li><span class="hw-chip" data-tone="neutral">Approved<button type="button" aria-label="Remove Approved"><hw-icon class="hw-icon" data-icon="cancel-01" data-size="md" size="md" aria-hidden="true"></hw-icon></button></span></li></ul>';
const parts = (root: HTMLElement) => ({
  form: root.querySelector<HTMLFormElement>('form')!, toggle: root.querySelector<HTMLButtonElement>('.hw-filter-panel-toggle')!, list: root.querySelector<HTMLElement>('hw-applied-filters')!,
  chips: () => [...root.querySelectorAll<HTMLButtonElement>('.hw-chip > button')], actions: () => [...root.querySelectorAll<HTMLButtonElement>('.hw-filter-panel-actions button')],
});
const settle = () => new Promise(resolve => setTimeout(resolve, 5));
const press = async (element: HTMLElement, update: () => void) => { element.focus(); element.click(); update(); await settle(); update(); };
/** jsdom evaluates no media query: from 48rem the stylesheet hides the toggle, which is what this rule does. */
const wide = () => { const sheet = document.createElement('style'); sheet.dataset.width = ''; sheet.textContent = '.hw-filter-panel-toggle { display: none; }'; document.body.append(sheet); };
/** The window becomes narrower than 48rem: the toggle shows, and the content only while the panel is open. jsdom has no
 * layout, so the callbacks stand for the observer that reports the new size of the toggle. */
const observers = new Set<() => void>();
const narrow = () => { document.querySelector('style[data-width]')!.textContent = '.hw-filter-panel:not([data-open="true"]) > .hw-filter-panel-content { display: none; }'; for (const resized of observers) resized(); };
/** Whether each submission was prevented when it left the component. Prevents all of them, because jsdom cannot navigate. */
const submissions: boolean[] = [];
const watch = (event: Event) => { submissions.push(event.defaultPrevented); event.preventDefault(); };

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
beforeEach(() => { submissions.length = 0; document.addEventListener('submit', watch); observers.clear(); vi.stubGlobal('ResizeObserver', class { constructor(private readonly callback: () => void) {} observe() { observers.add(this.callback); } disconnect() { observers.delete(this.callback); } }); });
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); document.removeEventListener('submit', watch); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('[fp-markup] renders the closed panel, its open group and its actions', () => {
  const { root } = page(`<hw-filter-panel ${texts} [activeCount]="2" [getActiveMessage]="count" clearLabel="Clear" (applied)="noop()" (cleared)="noop()"><hw-filter-group label="Status"><input name="q"></hw-filter-group></hw-filter-panel>`, { ...functions, noop: () => {} });
  const { form, toggle } = parts(root), id = toggle.getAttribute('aria-controls')!;
  expect(id).toMatch(/-content$/); expect(markup(form)).toBe(markup(panelMarkup.replaceAll('{id}', id).replaceAll('{group}', root.querySelector('summary')!.id)));
});
it('[fp-name] takes aria-label, else aria-labelledby, else label, and leaves none on the host', () => {
  const { root } = page('<hw-filter-panel aria-label="Own name" label="Other" filterLabel="Filter" applyLabel="Apply" id="filters" class="extra" action="/requests" method="post" /><hw-filter-panel aria-labelledby="heading" filterLabel="Filter" applyLabel="Apply" />');
  const [first, second] = [...root.querySelectorAll('form')], host = root.querySelector('hw-filter-panel')!;
  expect(first!.getAttribute('aria-label')).toBe('Own name'); expect(first!.getAttribute('action')).toBe('/requests'); expect(first!.getAttribute('method')).toBe('post'); expect(first!.id).toBe('');
  expect(host.id).toBe('filters'); expect(host.className).toBe('extra'); expect(host.hasAttribute('aria-label')).toBe(false);
  expect(second!.hasAttribute('aria-label')).toBe(false); expect(second!.getAttribute('aria-labelledby')).toBe('heading');
});
it('[fp-toggle] opens and closes from the toggle and reports each change once', async () => {
  const changes: boolean[] = []; const { root, update } = page(`<hw-filter-panel ${texts} (openChange)="changes.push($event)" />`, { changes }); const { form, toggle } = parts(root);
  await press(toggle, update); expect(form.dataset.open).toBe('true'); expect(toggle.getAttribute('aria-expanded')).toBe('true');
  await press(toggle, update); expect(form.dataset.open).toBe('false'); expect(toggle.getAttribute('aria-expanded')).toBe('false'); expect(changes).toEqual([true, false]);
  form.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); update(); expect(changes).toHaveLength(2);
});
it('[fp-controlled] follows the bound state both ways', async () => {
  const { root, update, state } = page(`<hw-filter-panel ${texts} [(open)]="open" />`, { open: true }); const { form, toggle } = parts(root);
  expect(form.dataset.open).toBe('true'); update({ open: false }); expect(form.dataset.open).toBe('false'); await press(toggle, update); expect(state.open).toBe(true); expect(form.dataset.open).toBe('true');
});
it('[fp-default-open] starts open with the open attribute', () => { const { root } = page(`<hw-filter-panel ${texts} open />`); expect(parts(root).form.dataset.open).toBe('true'); });
it('[fp-count] shows the count as text of the toggle only above 0', () => {
  const { root, update } = page(`<hw-filter-panel ${texts} [activeCount]="active" [getActiveMessage]="count" />`, { ...functions, active: 3 }); const { toggle } = parts(root);
  expect(toggle.textContent).toBe('Filter 3 active'); update({ active: 0 }); expect(toggle.textContent).toBe('Filter'); expect(root.querySelector('.hw-filter-panel-count')).toBeNull();
});
it('[fp-apply] prevents the native submission, reports the form data and closes to the toggle first', async () => {
  const log: unknown[] = []; let toggle: HTMLElement;
  const { root, update } = page(`<hw-filter-panel ${texts} open (openChange)="log.push($event)" (applied)="applied($event)"><input name="q" value="permit"><input name="off" disabled></hw-filter-panel>`, { log, applied: (data: FormData) => { log.push([...data], document.activeElement === toggle); } });
  toggle = parts(root).toggle; await press(parts(root).actions()[0]!, update);
  expect(submissions).toEqual([true]); expect(log).toEqual([false, [['q', 'permit']], true]); expect(parts(root).form.dataset.open).toBe('false'); expect(document.activeElement).toBe(toggle);
});
it('[fp-apply-focus] lets the application move focus in its handler', () => {
  const { root } = page(`<hw-filter-panel ${texts} open (applied)="results.focus()" /><h2 #results tabindex="-1">Results</h2>`); parts(root).form.requestSubmit(); expect(document.activeElement).toBe(root.querySelector('h2'));
});
it('[fp-apply-wide] leaves focus and the open state while the toggle is not displayed', () => {
  wide(); const applied = vi.fn(); const { root, update } = page(`<hw-filter-panel ${texts} open (applied)="applied()"><input name="q"></hw-filter-panel>`, { applied });
  root.querySelector('input')!.focus(); parts(root).form.requestSubmit(); update(); expect(applied).toHaveBeenCalledTimes(1); expect(document.activeElement).toBe(root.querySelector('input')); expect(parts(root).form.dataset.open).toBe('true');
});
it('[fp-apply-outside] closes and leaves the focus outside the panel when the submission came from there', async () => {
  const applied = vi.fn(); const { root, update } = page(`<hw-filter-panel ${texts} open (applied)="applied()" /><button type="button" (click)="submit()">Show results</button>`, { applied, submit: () => {} });
  update({ submit: () => parts(root).form.requestSubmit() }); const outside = root.querySelector<HTMLElement>('hw-filter-panel + button')!;
  await press(outside, update); expect(applied).toHaveBeenCalledTimes(1); expect(parts(root).form.dataset.open).toBe('false'); expect(document.activeElement).toBe(outside);
});
it('[fp-native] submits natively without an apply listener', () => {
  const { root, update } = page(`<hw-filter-panel ${texts} open action="/requests" />`); parts(root).form.requestSubmit(); update(); expect(submissions).toEqual([false]); expect(parts(root).form.dataset.open).toBe('true');
});
it('[fp-submit-prevented] does not apply a submission the application prevented', () => {
  const applied = vi.fn(); const { root } = page(`<hw-filter-panel ${texts} open (applied)="applied()" />`, { applied });
  root.addEventListener('submit', event => event.preventDefault(), true); parts(root).form.requestSubmit(); expect(applied).not.toHaveBeenCalled(); expect(parts(root).form.dataset.open).toBe('true');
});
it('[fp-clear] renders the clear button only while the listener is bound and resets nothing itself', async () => {
  const cleared = vi.fn(); const { root, update } = page(`<hw-filter-panel ${texts} /><hw-filter-panel ${texts} clearLabel="Clear" (cleared)="cleared($event)"><input name="q" value="applied"></hw-filter-panel>`, { cleared });
  expect(parts(root).actions().map(button => button.textContent)).toEqual(['Apply', 'Apply', 'Clear']); const input = root.querySelector('input')!; input.value = 'typed';
  await press(parts(root).actions()[2]!, update); expect(cleared.mock.calls).toEqual([[undefined]]); expect(input.value).toBe('typed'); expect(submissions).toEqual([]);
});
it('[fp-invalid] opens the closed panel and the closed group around an invalid control before the event returns', async () => {
  const applied = vi.fn(), changes: string[] = [];
  const { root } = page(`<hw-filter-panel ${texts} (applied)="applied()" (openChange)="changes.push('panel ' + $event)"><hw-filter-group label="Status" [open]="false" (openChange)="changes.push('group ' + $event)"><input name="q" required></hw-filter-group><hw-filter-group label="City" [open]="false"><input name="city"></hw-filter-group></hw-filter-panel>`, { applied, changes });
  parts(root).form.requestSubmit();
  expect(applied).not.toHaveBeenCalled(); expect(parts(root).form.dataset.open).toBe('true'); expect([...root.querySelectorAll('details')].map(group => group.open)).toEqual([true, false]);
  await settle(); expect(changes.sort()).toEqual(['group true', 'panel true']);
});
it('[fp-invalid-script] opens before the event returns and reports each change once for several invalid controls', async () => {
  const changes: string[] = [];
  const { root, update } = page(`<hw-filter-panel ${texts} [(open)]="panel" (openChange)="changes.push('panel ' + $event)"><hw-filter-group label="Status" [(open)]="group" (openChange)="changes.push('group ' + $event)"><input required><input required></hw-filter-group></hw-filter-panel>`, { changes, panel: false, group: false });
  parts(root).form.requestSubmit(); expect([parts(root).form.dataset.open, root.querySelector('details')!.open]).toEqual(['true', true]);
  update(); await settle(); expect(changes.sort()).toEqual(['group true', 'panel true']); expect(parts(root).form.dataset.open).toBe('true');
});
it('[fp-invalid-layout] reads the layout while the event is dispatched, once the panel and the group are open: Safari needs it to focus the control', () => {
  const { root } = page(`<hw-filter-panel ${texts}><hw-filter-group label="Status" [open]="false"><input required></hw-filter-group></hw-filter-panel>`), read: unknown[] = [];
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => { read.push([parts(root).form.dataset.open, root.querySelector('details')!.open]); return {} as DOMRect; });
  root.querySelector('input')!.dispatchEvent(new Event('invalid', { cancelable: true })); expect(read.at(-1)).toEqual(['true', true]);
});
it('[fp-narrow] opens the closed panel when it would disappear around the focused control, and reports it once', () => {
  const changes: boolean[] = []; wide();
  const { root, update, fixture } = page(`<hw-filter-panel ${texts} (openChange)="changes.push($event)"><input name="q"></hw-filter-panel>`, { changes }), { form, toggle } = parts(root), input = root.querySelector('input')!;
  // Without a turn of the application: the browser drops the focus at the end of the same frame.
  input.focus(); narrow(); expect(form.dataset.open).toBe('true'); expect(toggle.getAttribute('aria-expanded')).toBe('true'); expect(changes).toEqual([true]); expect(document.activeElement).toBe(input); narrow(); expect(changes).toEqual([true]);
  toggle.click(); update(); toggle.focus(); narrow(); expect(changes).toEqual([true, false]); expect(form.dataset.open).toBe('false');
  expect(observers.size).toBe(1); fixture.destroy(); expect(observers.size).toBe(0);
});
it('[fp-group] is open by default, toggles from the summary and reports each change once', async () => {
  const changes: boolean[] = []; const { root, update } = page('<hw-filter-group label="Status" (openChange)="changes.push($event)"><input></hw-filter-group>', { changes });
  const group = root.querySelector('details')!, summary = root.querySelector('summary')!;
  expect(group.open).toBe(true); await press(summary, update); expect(group.open).toBe(false); await press(summary, update); expect(group.open).toBe(true); expect(changes).toEqual([false, true]);
});
it('[fp-group-name] is a group named by its summary, unless the host names it', () => {
  const { root } = page('<hw-filter-group label="Status" /><hw-filter-group label="Date" aria-label="Date of the request" aria-describedby="hint" /><hw-filter-group label="Fee" aria-labelledby="heading fee" />');
  const names = [...root.querySelectorAll('details')].map(group => [group.getAttribute('aria-label'), group.getAttribute('aria-labelledby'), group.getAttribute('aria-describedby')]), first = root.querySelector('summary')!.id;
  expect(first).toMatch(/-label$/); expect(new Set([...root.querySelectorAll('summary')].map(summary => summary.id)).size).toBe(3);
  expect(names).toEqual([[null, first, null], ['Date of the request', null, 'hint'], [null, 'heading fee', null]]);
  for (const host of root.querySelectorAll('hw-filter-group')) expect([...host.attributes].filter(({ name }) => name.startsWith('aria-'))).toEqual([]);
});
it('[fp-group-native] follows a disclosure the browser opens itself', async () => {
  const { root, state } = page('<hw-filter-group label="Status" [(open)]="open" />', { open: false }); root.querySelector('details')!.open = true; await settle(); expect(state.open).toBe(true);
});
it('[fp-chips] renders the group on the host, and nothing without items', () => {
  const { root, update } = page('<hw-applied-filters label="Applied filters" [items]="items" [getRemoveLabel]="name" (removed)="noop()" />', { ...functions, items: items.slice(0, 1), noop: () => {} }); const { list, chips } = parts(root);
  expect(list.className).toBe('hw-applied-filters'); expect(list.getAttribute('role')).toBe('group'); expect(list.getAttribute('aria-label')).toBe('Applied filters'); expect(contentOf(list).map(node => markup(node as Element)).join('')).toBe(markup(chipsMarkup));
  update({ items: [] }); expect(contentOf(list)).toEqual([]); expect(list.className).toBe(''); expect(list.hasAttribute('role')).toBe(false); expect(list.hasAttribute('aria-label')).toBe(false);
  update({ items }); expect(list.getAttribute('aria-label')).toBe('Applied filters'); expect(chips()).toHaveLength(3);
  const plain = page('<hw-applied-filters label="Applied filters" [items]="items" />', { items }); expect(parts(plain.root).chips()).toEqual([]); expect(plain.root.textContent).toBe('ApprovedRiyadh2026');
});
it('[fp-chips-name] keeps a name the application writes on the host, and follows a changed label', () => {
  const { root, update } = page('<hw-applied-filters [label]="label" [items]="items" /><hw-applied-filters label="Other" aria-label="Own name" [items]="items" /><hw-applied-filters aria-labelledby="heading" [items]="items" />', { items, label: 'First' });
  const names = () => [...root.querySelectorAll('hw-applied-filters')].map(list => list.getAttribute('aria-label')); expect(names()).toEqual(['First', 'Own name', null]); update({ label: 'Second' }); expect(names()).toEqual(['Second', 'Own name', null]);
});
const listPage = (initial: HwAppliedFilterItem[]) => {
  const log: string[] = [];
  const view = page(`<hw-filter-panel ${texts}><hw-filter-group label="Status"><input id="first"></hw-filter-group></hw-filter-panel>@if (items.length || keep) {<hw-applied-filters label="Applied filters" [items]="items" [getRemoveLabel]="name" (removed)="removed($event)" />}`, { ...functions, items: initial, keep: true, removed(id: string) { log.push(id); this.items = this.items.filter(item => item.id !== id); } });
  return { ...view, log, ...parts(view.root) };
};
it('[fp-remove] reports the id and moves focus to the next chip, the previous one, then the toggle', async () => {
  const { chips, log, toggle, update } = listPage(items);
  await press(chips()[1]!, update); expect(log).toEqual(['b']); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove 2026');
  await press(chips()[1]!, update); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Approved');
  await press(chips()[0]!, update); expect(chips()).toEqual([]); expect(document.activeElement).toBe(toggle);
});
it('[fp-remove-wide] moves focus to the first control of the panel while the toggle is not displayed', async () => {
  wide(); const { chips, root, update } = listPage(items.slice(0, 1)); await press(chips()[0]!, update); expect(document.activeElement).toBe(root.querySelector('#first'));
});
it('[fp-remove-unmount] also recovers focus when the application removes the whole list', async () => {
  const { chips, toggle, update } = listPage(items.slice(0, 1)); update({ keep: false }); await press(chips()[0]!, update); expect(document.activeElement).toBe(toggle);
});
it('[fp-remove-remount] finds the panel again when the removal renders a new one', async () => {
  const { root, update } = page(`@for (key of [items.length]; track key) {<hw-filter-panel ${texts} />}<hw-applied-filters label="Applied filters" [items]="items" [getRemoveLabel]="name" (removed)="items = []" />`, { ...functions, items: items.slice(0, 1) });
  await press(parts(root).chips()[0]!, update); expect(document.activeElement).toBe(parts(root).toggle);
});
it('[fp-remove-late] recovers focus once a delayed removal is rendered, and not when the item stays', async () => {
  const { root, update } = page('<hw-applied-filters label="Applied filters" [items]="items" [getRemoveLabel]="name" (removed)="noop()" />', { ...functions, items, noop: () => {} });
  await press(parts(root).chips()[0]!, update); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Approved'); update({ items: items.slice(1) }); expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove Riyadh');
});
it('[fp-text] renders nothing for missing text and reports each once', () => {
  const warnings = missingTextWarnings();
  const { root, update } = page('<hw-filter-panel filterLabel="" applyLabel="" [activeCount]="1" (cleared)="noop()"><hw-filter-group label="" /><hw-filter-group label="  " /></hw-filter-panel><hw-applied-filters [items]="items" (removed)="noop()" />', { items: items.slice(0, 1), noop: () => {} }); update();
  const { form, toggle, list, chips } = parts(root);
  expect(form.hasAttribute('aria-label')).toBe(false); expect(toggle.textContent).toBe(''); expect(root.querySelector('.hw-filter-panel-count')).toBeNull(); expect(root.querySelector('.hw-filter-panel-actions')!.textContent).toBe(''); expect(root.querySelector('summary')!.textContent).toBe(''); expect(root.querySelectorAll('details')).toHaveLength(2); expect(root.querySelector('details[aria-labelledby]')).toBeNull();
  expect(list.hasAttribute('aria-label')).toBe(false); expect(chips()[0]!.hasAttribute('aria-label')).toBe(false);
  expect(warnings.map(message => /requires "([^"]+)"/.exec(message)![1]).sort()).toEqual(['applyLabel', 'clearLabel', 'filterLabel', 'getActiveMessage', 'getRemoveLabel', 'label', 'label', 'label']);
});
it('[fp-rtl] shows Arabic text as given and writes no direction', () => {
  const { root } = page('<div dir="rtl"><hw-filter-panel label="تصفية الطلبات" filterLabel="تصفية" applyLabel="تطبيق" [activeCount]="2" [getActiveMessage]="count" /><hw-applied-filters label="عوامل التصفية" [items]="items" [getRemoveLabel]="name" (removed)="noop()" /></div>', { count: () => 'مرشحان', name: (item: HwAppliedFilterItem) => `إزالة ${item.label}`, items: [{ id: 'x', label: 'معتمد' }], noop: () => {} });
  const { form, toggle, chips } = parts(root); expect(form.getAttribute('aria-label')).toBe('تصفية الطلبات'); expect(toggle.textContent).toBe('تصفية مرشحان'); expect(chips()[0]!.getAttribute('aria-label')).toBe('إزالة معتمد'); expect(root.querySelectorAll('[dir]')).toHaveLength(1);
});
it('[fp-cleanup] stops listening for invalid controls when it is destroyed', () => {
  const { root, fixture } = page(`<hw-filter-panel ${texts}><input name="q" required></hw-filter-panel>`); const host = root.querySelector('hw-filter-panel')!, spy = vi.spyOn(host, 'removeEventListener'); fixture.destroy(); expect(spy.mock.calls.filter(([type]) => type === 'invalid')).toHaveLength(1);
});
