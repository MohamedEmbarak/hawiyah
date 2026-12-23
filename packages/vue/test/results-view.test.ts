import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, Fragment, h, nextTick, ref, shallowRef } from 'vue';
import type { App, Component, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { ResultsView } from '../src/index.js';
import type { ResultsStatus } from '../src/index.js';

const texts = { title: 'Requests', resultsMessage: '24 requests', loadingMessage: 'Loading requests', emptyTitle: 'No requests', errorMessage: 'The requests could not be loaded.' };
const sorts = { sortLabel: 'Sort by', sortOptions: [{ value: 'new', label: 'Newest' }, { value: 'old', label: 'Oldest' }] };
const sizes = { pageSizeLabel: 'Per page', pageSizeOptions: [10, 25] };
// The same markup in the four adapters; the order of attributes and of classes is not part of it.
// State of the existing Select is left out: data-hw-filled, and what Vue writes for the value (value, selected).
const control = (id: string, label: string, options: string) => `<div class="hw-results-control"><div class="hw-field"><label class="hw-label" id="{id}-${id}-label" for="{id}-${id}">${label}</label><select class="hw-select" data-size="md" data-variant="outline" id="{id}-${id}" aria-labelledby="{id}-${id}-label">${options}</select></div></div>`;
const viewMarkup = `<section class="hw-results" data-status="ready" aria-labelledby="{id}-title"><div class="hw-results-header hw-toolbar"><h2 class="hw-results-title" id="{id}-title" tabindex="-1">Requests</h2><p class="hw-results-status" role="status">24 requests</p><div class="hw-results-controls">${control('sort', 'Sort by', '<option value="new">Newest</option><option value="old">Oldest</option>')}${control('page-size', 'Per page', '<option value="10">10</option><option value="25">25</option>')}<button>Grid</button></div></div><div class="hw-results-content"><ul></ul></div><div class="hw-results-pagination"><nav></nav></div></section>`;
const emptyMarkup = '<div class="hw-empty"><h3>No requests</h3><p>Change the filters.</p></div>';
const alertMarkup = '<div class="hw-alert" data-tone="danger" role="alert"><div class="hw-alert-content"><p>The requests could not be loaded.</p><button type="button" class="hw-button" data-variant="secondary" data-size="md">Try again</button></div></div>';
const moreMarkup = '<div class="hw-results-more"><button type="button" class="hw-button" data-variant="secondary" data-size="md">Load more</button></div>';
function markup(source: Node | string): string {
  if (typeof source === 'string') { const holder = document.createElement('template'); holder.innerHTML = source; return [...holder.content.childNodes].map(markup).join(''); }
  if (source.nodeType === Node.TEXT_NODE) return source.textContent!;
  if (source.nodeType !== Node.ELEMENT_NODE) return '';
  const element = source as Element;
  return `<${element.localName}${[...element.attributes].filter(({ name }) => name !== 'data-hw-filled' && !(name === 'value' && element.localName === 'select') && name !== 'selected').map(({ name, value }) => ` ${name}="${name === 'class' ? value.split(' ').sort().join(' ') : value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
const View = ResultsView as Component;
let container: HTMLElement; let app: App | undefined; let warn: ReturnType<typeof vi.spyOn>; let error: ReturnType<typeof vi.spyOn>;
let content: ReturnType<typeof shallowRef<() => VNodeChild>>;
const messages = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]));
const warnings = () => messages().filter(message => message.startsWith('Hawiyah:')).map(message => /requires "[^"]+"/.exec(message)![0].slice(10, -1));
/** Renders the content, or replaces what is rendered now. */
async function render(view: () => VNodeChild) {
  if (app) { content.value = view; await nextTick(); return; }
  content = shallowRef(view); app = createApp({ render: () => content.value!() }); app.mount(container); await nextTick();
}
const find = <T extends HTMLElement = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const section = () => find('section');
const status = () => find('.hw-results-status');
const select = (name: 'sort' | 'page-size') => find<HTMLSelectElement>(`select[id$="-${name}"]`);
const choose = async (name: 'sort' | 'page-size', value: string) => { select(name).value = value; select(name).dispatchEvent(new Event('change', { bubbles: true })); await nextTick(); await nextTick(); };
const press = async (element: HTMLElement) => { element.focus(); element.click(); await nextTick(); };
const reset = async () => { find<HTMLFormElement>('form').reset(); await new Promise(resolve => setTimeout(resolve, 5)); };

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); error = vi.spyOn(console, 'error').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); });
afterEach(() => { app?.unmount(); app = undefined; expect(error).not.toHaveBeenCalled(); container.remove(); vi.restoreAllMocks(); });

it('[rv-markup] renders the header, the two selects, the regions and the content', async () => {
  await render(() => h(View, { ...texts, ...sorts, ...sizes }, { toolbar: () => h('button', 'Grid'), pagination: () => h('nav'), default: () => h('ul') }));
  const id = find('.hw-results-title').id.replace(/-title$/, '');
  expect(markup(section())).toBe(markup(viewMarkup.replaceAll('{id}', id))); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10'); expect(messages()).toEqual([]);
  await render(() => h(View, texts)); expect(find('.hw-results-controls')).toBeNull(); expect(find('.hw-results-pagination')).toBeNull();
});
it('[rv-name] is named by its heading, or by a name the application gives', async () => {
  await render(() => h(View, { ...texts, id: 'requests', class: 'extra' })); expect(section().id).toBe('requests'); expect([...section().classList].sort()).toEqual(['extra', 'hw-results']); expect(section().getAttribute('aria-labelledby')).toBe('requests-title'); expect(find('#requests-title').textContent).toBe('Requests'); expect(section().hasAttribute('title')).toBe(false);
  await render(() => h(View, { ...texts, 'aria-label': 'Own name' })); expect(section().getAttribute('aria-label')).toBe('Own name'); expect(section().hasAttribute('aria-labelledby')).toBe(false); expect(find('h2').textContent).toBe('Requests');
  await render(() => h(View, { ...texts, 'aria-labelledby': 'other' })); expect(section().getAttribute('aria-labelledby')).toBe('other');
});
it('[rv-heading] renders the level given and the empty heading one below it, at most 6', async () => {
  await render(() => h(View, { ...texts, headingLevel: 3, status: 'empty' })); expect(find('h3.hw-results-title')).not.toBeNull(); expect(find('.hw-empty > h4').textContent).toBe('No requests');
  await render(() => h(View, { ...texts, headingLevel: 6, status: 'empty' })); expect(find('h6.hw-results-title')).not.toBeNull(); expect(find('.hw-empty > h6').textContent).toBe('No requests');
});
it('[rv-status] changes only the text of one status element and keeps the content and the pagination mounted, hidden while empty', async () => {
  const view = (current: ResultsStatus) => () => h(View, { ...texts, status: current }, { default: () => h('ul', h('li', '1')), pagination: () => h('nav') });
  await render(view('ready')); const live = status(), list = find('ul'), nav = find('nav'), box = find('.hw-results-content');
  const seen: unknown[] = [];
  for (const current of ['ready', 'loading', 'ready', 'error', 'empty'] as const) {
    await render(view(current)); expect(container.querySelectorAll('[role="status"]')).toHaveLength(1); expect(status()).toBe(live); expect(find('ul')).toBe(list); expect(find('nav')).toBe(nav);
    expect(find('.hw-results-pagination').hidden).toBe(box.hidden); seen.push([section().dataset.status, live.textContent, box.getAttribute('aria-busy'), box.hidden]);
  }
  expect(seen).toEqual([['ready', '24 requests', null, false], ['loading', 'Loading requests', 'true', false], ['ready', '24 requests', null, false], ['error', '', null, false], ['empty', 'No requests', null, true]]); expect(messages()).toEqual([]);
});
it('[rv-empty] shows the default message, or the region that replaces it, only while empty', async () => {
  const own = { empty: () => h('p', { id: 'own' }, 'Nothing here') };
  await render(() => h(View, { ...texts, status: 'empty', emptyDescription: 'Change the filters.' })); expect(markup(find('.hw-empty'))).toBe(markup(emptyMarkup)); expect(find('.hw-empty').nextElementSibling).toBe(find('.hw-results-content'));
  await render(() => h(View, { ...texts, status: 'empty' }, own)); expect(find('.hw-empty')).toBeNull(); expect(find('#own').parentElement).toBe(section()); expect(status().textContent).toBe('No requests');
  await render(() => h(View, texts, own)); expect(find('#own')).toBeNull();
});
it('[rv-empty-slot] shows the default message while the slot shows nothing, as a slot with default content does', async () => {
  const items = ref<string[]>([]), open = ref(false);
  await render(() => h(View, { ...texts, status: 'empty' }, { empty: () => [open.value ? h('p', { id: 'own' }, 'Nothing here') : null, h(Fragment, items.value.map(item => h('p', item)))] }));
  expect(find('.hw-empty > h3').textContent).toBe('No requests'); open.value = true; await nextTick(); expect(find('.hw-empty')).toBeNull(); expect(find('#own').parentElement).toBe(section());
  open.value = false; await nextTick(); expect(find('#own')).toBeNull(); expect(find('.hw-empty > h3').textContent).toBe('No requests'); items.value = ['Search all requests']; await nextTick(); expect(find('.hw-empty')).toBeNull(); expect(find('section > p').textContent).toBe('Search all requests');
});
it('[rv-error] shows the alert above the content, with a retry button only while the listener is bound', async () => {
  const retry = vi.fn(); await render(() => h(View, { ...texts, status: 'error', retryLabel: 'Try again', onRetry: retry }, () => h('ul')));
  expect(markup(find('.hw-alert'))).toBe(markup(alertMarkup)); expect(find('.hw-alert').nextElementSibling).toBe(find('.hw-results-content')); expect(find('ul')).not.toBeNull();
  await press(find('.hw-alert button')); expect(retry.mock.calls).toEqual([[]]);
  await render(() => h(View, { ...texts, status: 'error' })); expect(find('.hw-alert button')).toBeNull(); await render(() => h(View, texts)); expect(find('.hw-alert')).toBeNull();
});
it('[rv-retry-focus] moves focus to the heading when the retry button is removed with the focus on it', async () => {
  const view = (current: ResultsStatus) => () => h(View, { ...texts, status: current, retryLabel: 'Try again', onRetry: () => {} }, () => h('input'));
  await render(view('error')); await press(find('.hw-alert button')); expect(document.activeElement).toBe(find('.hw-alert button')); await render(view('loading')); expect(document.activeElement).toBe(find('h2'));
  await render(view('error')); await press(find('.hw-alert button')); find('input').focus(); await render(view('loading')); expect(document.activeElement).toBe(find('input'));
  // Safari does not focus a button that is clicked.
  await render(view('error')); find('input').blur(); find('.hw-alert button').click(); await render(view('loading')); expect(document.activeElement).toBe(find('h2'));
});
it('[rv-retry-unbound] moves focus to the heading when a retry takes the listener and its button away', async () => {
  const left = ref(1); await render(() => h(View, { ...texts, status: 'error', retryLabel: 'Try again', onRetry: left.value ? () => { left.value = 0; } : undefined }));
  await press(find('.hw-alert button')); expect(find('.hw-alert button')).toBeNull(); expect(document.activeElement).toBe(find('h2'));
});
/** What a screen reader is told and nobody sees. */
const heard = async () => { await new Promise(resolve => setTimeout(resolve, 300)); return document.querySelector('[data-hw-announcer][role="status"]')?.textContent; };
const more = { hasMore: true, loadMoreLabel: 'Load more', onLoadMore: () => {} };
const moreButton = () => find<HTMLButtonElement>('.hw-results-more button');
it('[rv-more] shows a button below the content only while there is more, the status is "ready" and the listener is bound', async () => {
  const load = vi.fn(), view = (props = {}) => render(() => h(View, { ...texts, ...more, onLoadMore: load, ...props }, { default: () => h('ul'), pagination: () => h('nav') }));
  await view(); expect(markup(find('.hw-results-more'))).toBe(markup(moreMarkup)); expect(find('.hw-results-more').previousElementSibling).toBe(find('.hw-results-content')); expect(find('.hw-results-more').nextElementSibling).toBe(find('.hw-results-pagination'));
  await press(moreButton()); expect(load.mock.calls).toEqual([[]]);
  for (const props of [{ hasMore: false }, { onLoadMore: undefined }, { status: 'loading' }, { status: 'error' }, { status: 'empty' }]) { await view(props); expect(find('.hw-results-more'), JSON.stringify(props)).toBeNull(); }
});
it('[rv-more-loading] keeps the focus on the busy button, ignores a press, leaves the results as they are and is heard once', async () => {
  const load = vi.fn(), view = (props = {}) => render(() => h(View, { ...texts, ...more, onLoadMore: load, ...props }, () => h('ul')));
  await view(); const button = moreButton(); await press(button); await view({ loadingMore: true });
  expect(moreButton()).toBe(button); expect([button.getAttribute('aria-busy'), button.getAttribute('aria-disabled'), button.disabled]).toEqual(['true', 'true', false]); expect(document.activeElement).toBe(button);
  await press(button); expect(load).toHaveBeenCalledTimes(1); expect(section().dataset.status).toBe('ready'); expect(find('.hw-results-content').hasAttribute('aria-busy')).toBe(false); expect(status().textContent).toBe('24 requests'); expect(await heard()).toBe('Loading requests');
  await view(); expect([button.hasAttribute('aria-busy'), button.hasAttribute('aria-disabled')]).toEqual([false, false]); await press(button); expect(load).toHaveBeenCalledTimes(2); expect(messages()).toEqual([]);
  await view({ loadingMore: true, loadingMessage: undefined }); expect(warnings()).toEqual(['loadingMessage']);
});
it('[rv-more-focus] moves the focus to the first new control and writes the new count once', async () => {
  const written: MutationRecord[] = [], view = (rows: string[], props = {}) => render(() => h(View, { ...texts, ...more, resultsMessage: `${rows.length} of 5 requests`, ...props }, () => h('ul', rows.map(row => h('li', { key: row }, row.startsWith('-') ? row : h('a', { href: `#${row}` }, row))))));
  await view(['a', 'b']); const observer = new MutationObserver(records => written.push(...records)); observer.observe(status(), { characterData: true, childList: true, subtree: true });
  await press(moreButton()); await view(['a', 'b'], { loadingMore: true }); expect(document.activeElement).toBe(moreButton()); await view(['a', 'b', 'c', 'd']); expect(document.activeElement!.textContent).toBe('c'); expect(written).toHaveLength(1); observer.disconnect();
  await press(moreButton()); await view(['a', 'b', 'c', 'd', '-e']); expect(document.activeElement).toBe(moreButton());
  await press(moreButton()); await view(['a', 'b', 'c', 'd', '-e', 'f'], { hasMore: false }); expect(document.activeElement!.textContent).toBe('f');
});
it('[rv-more-last] moves the focus to the heading when the button goes with a batch that has no control', async () => {
  const view = (props = {}) => render(() => h(View, { ...texts, ...more, ...props }, () => h('a', { href: '#a' }, 'a')));
  await view(); await press(moreButton()); await view({ loadingMore: true }); await view({ hasMore: false }); expect(document.activeElement).toBe(find('h2'));
});
it('[rv-sort] reports the chosen value once, and shows a bound value until the application changes it', async () => {
  const change = vi.fn(); await render(() => h(View, { ...texts, ...sorts, defaultSort: 'old', 'onUpdate:sort': change })); expect(select('sort').value).toBe('old'); expect(change).not.toHaveBeenCalled();
  await choose('sort', 'new'); expect(change.mock.calls).toEqual([['new']]); expect(select('sort').value).toBe('new');
  const bound = vi.fn(); await render(() => h(View, { key: 'bound', ...texts, ...sorts, sort: 'new', 'onUpdate:sort': bound })); await choose('sort', 'old'); expect(bound.mock.calls).toEqual([['old']]); expect(select('sort').value).toBe('new');
  await render(() => h(View, { key: 'bound', ...texts, ...sorts, sort: 'old', 'onUpdate:sort': bound })); expect(select('sort').value).toBe('old'); expect(bound).toHaveBeenCalledTimes(1);
});
it('[rv-page-size] reports the chosen size as a number, and shows a bound value until the application changes it', async () => {
  const change = vi.fn(); await render(() => h(View, { ...texts, ...sizes, defaultPageSize: 25, 'onUpdate:pageSize': change })); expect(select('page-size').value).toBe('25');
  await choose('page-size', '10'); expect(change.mock.calls).toEqual([[10]]); expect(select('page-size').value).toBe('10');
  const bound = vi.fn(); await render(() => h(View, { key: 'bound', ...texts, ...sizes, pageSize: 10, 'onUpdate:pageSize': bound })); await choose('page-size', '25'); expect(bound.mock.calls).toEqual([[25]]); expect(select('page-size').value).toBe('10');
});
it('[rv-page-size-format] shows a size as the application writes it, and still reports the number', async () => {
  const change = vi.fn(); await render(() => h(View, { ...texts, ...sizes, formatPageSize: (size: number) => new Intl.NumberFormat('ar-SA-u-nu-arab').format(size), 'onUpdate:pageSize': change }));
  expect([...select('page-size').options].map(option => [option.value, option.text])).toEqual([['10', '١٠'], ['25', '٢٥']]); await choose('page-size', '25'); expect(change.mock.calls).toEqual([[25]]);
});
it('[rv-controls] renders a select only with both its label and its options', async () => {
  await render(() => h(View, { ...texts, sortLabel: 'Sort by', sortOptions: [], pageSizeLabel: 'Per page' })); expect(container.querySelectorAll('select')).toHaveLength(0); expect(messages()).toEqual([]);
  await render(() => h(View, { ...texts, sortOptions: sorts.sortOptions, pageSizeOptions: sizes.pageSizeOptions })); expect(container.querySelectorAll('select')).toHaveLength(0); expect(find('.hw-results-controls')).toBeNull(); expect(warnings()).toEqual(['sortLabel', 'pageSizeLabel']);
});
it('[rv-unknown] shows the first option that is not disabled for a value no option carries, and for options that arrive later', async () => {
  const change = vi.fn(), view = (sortOptions: { value: string; label: string; disabled?: boolean }[], sort?: string) => () => h('form', h(View, { ...texts, sortLabel: 'Sort by', sortOptions, sort, ...sizes, pageSizeOptions: sortOptions.length ? [10, 25] : [], 'onUpdate:sort': change, 'onUpdate:pageSize': change }));
  await render(view([])); await render(view([{ value: 'off', label: 'Off', disabled: true }, ...sorts.sortOptions])); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10'); await reset(); expect(select('sort').value).toBe('new'); expect(change).not.toHaveBeenCalled();
  await render(view(sorts.sortOptions, 'gone')); expect(select('sort').value).toBe('new'); await choose('sort', 'old'); expect(change.mock.calls).toEqual([['old']]);
});
it('[rv-reset] returns to the defaults with a form reset and reports each change once', async () => {
  const log: unknown[] = []; const report = (value: unknown) => log.push(value); await render(() => h('form', h(View, { ...texts, ...sorts, ...sizes, defaultSort: 'old', 'onUpdate:sort': report, 'onUpdate:pageSize': report })));
  await choose('sort', 'new'); await choose('page-size', '25'); log.length = 0; await reset(); expect(log).toEqual(['old', 10]); expect(select('sort').value).toBe('old'); expect(select('page-size').value).toBe('10');
  await reset(); expect(log).toHaveLength(2); expect(select('sort').value).toBe('old');
});
it('[rv-reset-unknown] reports the option a form reset shows when no option carries the default', async () => {
  const log: unknown[] = []; const report = (value: unknown) => log.push(value); await render(() => h('form', h(View, { ...texts, ...sorts, ...sizes, defaultSort: 'gone', defaultPageSize: 99, 'onUpdate:sort': report, 'onUpdate:pageSize': report })));
  await reset(); expect(log).toEqual([]); await choose('sort', 'old'); await choose('page-size', '25'); log.length = 0; await reset(); expect(log).toEqual(['new', 10]); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10');
});
it('[rv-focus] focus() focuses the heading, which is not a tab stop, and nothing moves focus on mount', async () => {
  let instance: { focus(): void } | null = null; await render(() => h(View, { ...texts, ref: (element: unknown) => { instance = element as typeof instance; } })); expect(document.activeElement).toBe(document.body);
  instance!.focus(); expect(document.activeElement).toBe(find('h2')); expect(find('h2').tabIndex).toBe(-1);
});
it('[rv-text] renders nothing for missing text and reports each once', async () => {
  const view = () => [h(View), h(View, { status: 'loading' }), h(View, { status: 'empty' }), h(View, { status: 'error', onRetry: () => {} }), h(View, { hasMore: true, onLoadMore: () => {} })];
  await render(view); await render(() => view());
  expect(container.querySelectorAll('h2, h3')).toHaveLength(0); expect([...container.querySelectorAll('section')].map(node => node.hasAttribute('aria-labelledby'))).toEqual([false, false, false, false, false]); expect(container.textContent).toBe('');
  expect(warnings().sort()).toEqual(['emptyTitle', 'errorMessage', 'loadMoreLabel', 'loadingMessage', 'resultsMessage', 'retryLabel', 'title']);
});
it('[rv-rtl] shows Arabic text as given and writes no direction', async () => {
  await render(() => h('div', { dir: 'rtl' }, h(View, { title: 'الطلبات', resultsMessage: '٢٤ طلبًا', sortLabel: 'الترتيب', sortOptions: [{ value: 'new', label: 'الأحدث' }] })));
  expect(find('h2').textContent).toBe('الطلبات'); expect(status().textContent).toBe('٢٤ طلبًا'); expect(find('label').textContent).toBe('الترتيب'); expect(select('sort').textContent).toBe('الأحدث'); expect(container.querySelectorAll('[dir]')).toHaveLength(1);
});
it('[rv-server] renders on the server and hydrates without a mismatch', async () => {
  const view = { render: () => [h(View, { ...texts, ...sorts, ...sizes, defaultSort: 'old' }, { default: () => h('ul'), pagination: () => h('nav') }), h(View, { ...texts, status: 'empty' }), h(View, { ...texts, status: 'error', retryLabel: 'Try again', onRetry: () => {} }), h(View, { ...texts, ...more, loadingMore: true })] };
  container.innerHTML = await renderToString(createSSRApp(view)); expect(moreButton().getAttribute('aria-busy')).toBe('true'); expect(select('sort').value).toBe('old'); expect(status().textContent).toBe('24 requests'); const live = status();
  app = createSSRApp(view); app.mount(container); await nextTick();
  expect(messages()).toEqual([]); expect(status()).toBe(live); await choose('sort', 'new'); expect(select('sort').value).toBe('new');
});
