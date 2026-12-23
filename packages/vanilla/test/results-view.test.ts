import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createResultsView, enhance } from '../src/index.js';
import type { ResultsViewOptions } from '../src/index.js';

const texts = { resultsMessage: '24 requests', loadingMessage: 'Loading requests', emptyTitle: 'No requests', errorMessage: 'The requests could not be loaded.' };
// The same markup in the four adapters; the order of attributes and of classes is not part of it.
const control = (id: string, label: string, options: string) => `<div class="hw-results-control"><div class="hw-field"><label class="hw-label" id="{id}-${id}-label" for="{id}-${id}">${label}</label><select class="hw-select" id="{id}-${id}" aria-labelledby="{id}-${id}-label" data-hw-results-${id}>${options}</select></div></div>`;
const controls = `<div class="hw-results-controls">${control('sort', 'Sort by', '<option value="new">Newest</option><option value="old">Oldest</option>')}${control('page-size', 'Per page', '<option value="10">10</option><option value="25">25</option>')}<button>Grid</button></div>`;
const emptyMarkup = '<div class="hw-empty"><h3>No requests</h3><p>Change the filters.</p></div>';
const alertMarkup = '<div class="hw-alert" data-tone="danger" role="alert"><div class="hw-alert-content"><p>The requests could not be loaded.</p><button type="button" class="hw-button" data-variant="secondary" data-size="md">Try again</button></div></div>';
const viewMarkup = `<section class="hw-results" data-status="ready" aria-labelledby="{id}-title"><div class="hw-results-header hw-toolbar"><h2 class="hw-results-title" id="{id}-title" tabindex="-1">Requests</h2><p class="hw-results-status" role="status">24 requests</p>${controls}</div>{alert}{empty}<div class="hw-results-content"><ul></ul></div><div class="hw-results-pagination"><nav></nav></div></section>`;
/** What an application writes: every element the statuses need. The alert and the empty message start hidden. */
const authored = ({ attributes = '', title = 'Requests', alert = '<div class="hw-alert" data-tone="danger" hidden><div class="hw-alert-content"><p></p><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-results-retry>Try again</button></div></div>', empty = '<div class="hw-empty" hidden><h3></h3><p>Change the filters.</p></div>', status = '', content = '<ul></ul>', more = '' } = {}) => `<section class="hw-results" data-hw="results-view"${attributes}><div class="hw-results-header hw-toolbar"><h2 class="hw-results-title" id="r-title">${title}</h2><p class="hw-results-status" role="status">${status}</p>${controls.replaceAll('{id}', 'r')}</div>${alert}${empty}<div class="hw-results-content">${content}</div>${more}<div class="hw-results-pagination"><nav></nav></div></section>`;
const moreMarkup = '<div class="hw-results-more"><button type="button" class="hw-button" data-variant="secondary" data-size="md">Load more</button></div>', more = moreMarkup.replace('<button', '<button data-hw-load-more');
/** Attributes named data-hw* belong to the enhancement and not to the rendered markup. Hidden elements are left out, as they are not rendered elsewhere. */
function markup(source: Node | string): string {
  if (typeof source === 'string') { const holder = document.createElement('template'); holder.innerHTML = source; return [...holder.content.childNodes].map(markup).join(''); }
  if (source.nodeType === Node.TEXT_NODE) return source.textContent!;
  if (source.nodeType !== Node.ELEMENT_NODE || (source as HTMLElement).hidden) return '';
  const element = source as Element;
  return `<${element.localName}${[...element.attributes].filter(({ name }) => !name.startsWith('data-hw')).map(({ name, value }) => ` ${name}="${name === 'class' ? value.split(' ').sort().join(' ') : value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
let warn: ReturnType<typeof vi.spyOn>; let container: HTMLElement;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:')).map(message => /requires "[^"]+"/.exec(message)![0].slice(10, -1));
const find = <T extends HTMLElement = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const section = () => find('section');
const live = () => find('.hw-results-status');
const select = (name: 'sort' | 'page-size') => find<HTMLSelectElement>(`#r-${name}`);
const choose = (name: 'sort' | 'page-size', value: string) => { select(name).value = value; select(name).dispatchEvent(new Event('change', { bubbles: true })); };
const press = (element: HTMLElement) => { element.focus(); element.click(); };
const view = (options: ResultsViewOptions = {}, html = authored()) => { container.innerHTML = html; return createResultsView(section(), { ...texts, ...options }); };
const events: unknown[] = [];
const record = (event: Event) => events.push((event as CustomEvent).detail);

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); events.length = 0; document.addEventListener('hw:change', record); });
afterEach(() => { container.remove(); document.removeEventListener('hw:change', record); vi.restoreAllMocks(); });

it('[rv-markup] completes the authored markup to that of the other adapters', () => {
  const controller = view(), expected = (alert = '', empty = '') => markup(viewMarkup.replaceAll('{id}', 'r').replace('{alert}', alert).replace('{empty}', empty));
  expect(markup(section())).toBe(expected()); expect(controller.sort).toBe('new'); expect(controller.pageSize).toBe(10); expect(controller.status).toBe('ready'); expect(warnings()).toEqual([]);
  controller.setStatus('error'); expect(markup(section())).toBe(expected(alertMarkup).replace('data-status="ready"', 'data-status="error"').replace('24 requests', ''));
});
it('[rv-name] is named by its heading, or by a name the markup gives', () => {
  view({}, authored().replace(' id="r-title"', '')); expect(section().getAttribute('aria-labelledby')).toBe(find('h2').id); expect(find('h2').id).not.toBe('');
  view({}, authored({ attributes: ' aria-label="Own name"' })); expect(section().getAttribute('aria-label')).toBe('Own name'); expect(section().hasAttribute('aria-labelledby')).toBe(false);
  view({}, authored({ attributes: ' aria-labelledby="other"' })); expect(section().getAttribute('aria-labelledby')).toBe('other');
});
it('[rv-status] changes only the text of one status element and leaves the content and the pagination, hidden while empty', () => {
  const controller = view(), status = live(), list = find('ul'), nav = find('nav'), content = find('.hw-results-content'), seen: unknown[] = [];
  for (const current of ['ready', 'loading', 'ready', 'error', 'empty'] as const) {
    controller.setStatus(current); expect(controller.status).toBe(current); expect(container.querySelectorAll('[role="status"]')).toHaveLength(1); expect(live()).toBe(status); expect(content.contains(list)).toBe(true); expect(section().contains(nav)).toBe(true);
    expect(find('.hw-results-pagination').hidden).toBe(content.hidden); seen.push([section().dataset.status, status.textContent, content.getAttribute('aria-busy'), content.hidden, find('.hw-alert').hidden, find('.hw-empty').hidden]);
  }
  expect(seen).toEqual([['ready', '24 requests', null, false, true, true], ['loading', 'Loading requests', 'true', false, true, true], ['ready', '24 requests', null, false, true, true], ['error', '', null, false, false, true], ['empty', 'No requests', null, true, true, false]]); expect(events).toEqual([]); expect(warnings()).toEqual([]);
});
it('[rv-status-message] setStatus replaces the text of that status, and the same text is not written again', async () => {
  const controller = view(); const writes = vi.fn(); const observer = new MutationObserver(writes); observer.observe(live(), { childList: true, characterData: true, subtree: true });
  controller.setStatus('ready', '24 requests'); await Promise.resolve(); expect(writes).not.toHaveBeenCalled();
  controller.setStatus('ready', '3 requests'); await Promise.resolve(); expect(writes).toHaveBeenCalledTimes(1); expect(live().textContent).toBe('3 requests'); observer.disconnect();
  controller.setStatus('loading'); controller.setStatus('ready'); expect(live().textContent).toBe('3 requests');
  controller.setStatus('empty', 'No matches'); expect(live().textContent).toBe('No matches'); expect(find('.hw-empty > h3').textContent).toBe('No matches'); controller.setStatus('error', 'Offline'); expect(find('.hw-alert p').textContent).toBe('Offline');
});
it('[rv-status-authored] reads the status and the texts the markup gives', () => {
  const blank = Object.fromEntries(Object.keys(texts).map(name => [name, undefined]));
  view(blank, authored({ status: '7 requests' })); expect(live().textContent).toBe('7 requests');
  const controller = view(blank, authored({ attributes: ' data-status="loading" data-hw-loading-message="Loading" data-hw-results-message="Eight" data-hw-error-message="Failed"', empty: '<div class="hw-empty"><h3>Nothing</h3></div>' }));
  expect(controller.status).toBe('loading'); expect(live().textContent).toBe('Loading'); controller.setStatus('ready'); expect(live().textContent).toBe('Eight'); controller.setStatus('empty'); expect(live().textContent).toBe('Nothing'); controller.setStatus('error'); expect(find('.hw-alert p').textContent).toBe('Failed'); expect(warnings()).toEqual([]);
});
it('[rv-empty] shows the default message, or the region that replaces it, only while empty', () => {
  const controller = view({ status: 'empty' }); expect(markup(find('.hw-empty'))).toBe(markup(emptyMarkup)); controller.setStatus('ready'); expect(find('.hw-empty').hidden).toBe(true);
  const own = view({ status: 'empty' }, authored({ empty: '<div data-hw-results-empty><h3>Nothing here</h3></div>' })); expect(find('[data-hw-results-empty]').hidden).toBe(false); expect(find('[data-hw-results-empty]').textContent).toBe('Nothing here'); expect(live().textContent).toBe('No requests'); own.setStatus('loading'); expect(find('[data-hw-results-empty]').hidden).toBe(true);
});
it('[rv-error] shows the alert above the content and reports its retry button', () => {
  const onRetry = vi.fn(); const controller = view({ status: 'error', onRetry }); expect(markup(find('.hw-alert'))).toBe(markup(alertMarkup)); expect(find('.hw-results-content').hidden).toBe(false);
  press(find('[data-hw-results-retry]')); expect(onRetry.mock.calls).toEqual([[]]); expect(events).toEqual([{ retry: true }]); controller.setStatus('ready'); expect(find('.hw-alert').hidden).toBe(true);
  view({ status: 'error' }, authored({ alert: '' })); expect(live().textContent).toBe(texts.errorMessage);
});
it('[rv-retry-focus] moves focus to the heading when the retry button is hidden with the focus on it', () => {
  const controller = view({ status: 'error', onRetry: () => controller.setStatus('loading') }); press(find('[data-hw-results-retry]')); expect(document.activeElement).toBe(find('h2'));
  const late = view({ status: 'error' }); press(find('[data-hw-results-retry]')); expect(document.activeElement).toBe(find('[data-hw-results-retry]')); find('.hw-results-controls button').focus(); late.setStatus('loading'); expect(document.activeElement).toBe(find('.hw-results-controls button'));
  // Safari does not focus a button that is clicked.
  const clicked = view({ status: 'error' }); find('[data-hw-results-retry]').click(); clicked.setStatus('loading'); expect(document.activeElement).toBe(find('h2'));
});
/** What a screen reader is told and nobody sees. */
const heard = async () => { await new Promise(resolve => setTimeout(resolve, 300)); return document.querySelector('[data-hw-announcer][role="status"]')?.textContent; };
const settled = () => new Promise(resolve => setTimeout(resolve));
const moreButton = () => find<HTMLButtonElement>('[data-hw-load-more]');
it('[rv-more] shows the button only while there is more and the status is "ready", and reports a press', () => {
  const onLoadMore = vi.fn(), controller = view({ onLoadMore }, authored({ more })); expect(markup(find('.hw-results-more'))).toBe(markup(moreMarkup)); expect(controller.hasMore).toBe(true);
  press(moreButton()); expect(onLoadMore.mock.calls).toEqual([[]]); expect(events).toEqual([{ loadMore: true }]);
  for (const status of ['loading', 'error', 'empty'] as const) { controller.setStatus(status); expect(find('.hw-results-more').hidden, status).toBe(true); } controller.setStatus('ready'); expect(find('.hw-results-more').hidden).toBe(false);
  controller.setHasMore(false); expect(controller.hasMore).toBe(false); expect(find('.hw-results-more').hidden).toBe(true); controller.setHasMore(true); expect(find('.hw-results-more').hidden).toBe(false);
  // The markup says how it starts.
  const last = view({}, authored({ more: more.replace('<div', '<div hidden') })); expect(last.hasMore).toBe(false); last.setStatus('ready', '5 requests'); expect(find('.hw-results-more').hidden).toBe(true);
  const none = view(); expect([none.hasMore, none.loadingMore]).toEqual([false, false]); none.setHasMore(true); none.setLoadingMore(true); expect(find('.hw-results-more')).toBeNull(); expect(events).toHaveLength(1);
});
it('[rv-more-loading] keeps the focus on the busy button, ignores a press, leaves the results as they are and is heard once', async () => {
  const onLoadMore = vi.fn(), controller = view({ onLoadMore }, authored({ more })), button = moreButton(); press(button); controller.setLoadingMore(true); expect(controller.loadingMore).toBe(true);
  expect([button.getAttribute('aria-busy'), button.getAttribute('aria-disabled'), button.disabled]).toEqual(['true', 'true', false]); expect(document.activeElement).toBe(button);
  press(button); expect(onLoadMore).toHaveBeenCalledTimes(1); expect(events).toHaveLength(1); expect(section().dataset.status).toBe('ready'); expect(find('.hw-results-content').hasAttribute('aria-busy')).toBe(false); expect(live().textContent).toBe('24 requests'); expect(await heard()).toBe('Loading requests');
  controller.setLoadingMore(false); expect([button.hasAttribute('aria-busy'), button.hasAttribute('aria-disabled')]).toEqual([false, false]); press(button); expect(onLoadMore).toHaveBeenCalledTimes(2); expect(warnings()).toEqual([]);
  view({ loadingMessage: undefined }, authored({ more })).setLoadingMore(true); expect(warnings()).toEqual(['loadingMessage']);
  const started = view({}, authored({ more: more.replace('<button', '<button aria-busy="true"') })); expect(started.loadingMore).toBe(true); expect(moreButton().getAttribute('aria-disabled')).toBe('true');
});
it('[rv-more-focus] moves the focus to the first new control in whatever order the application works, and writes the new count once', async () => {
  const link = (row: string) => `<li><a href="#${row}">${row}</a></li>`, controller = view({}, authored({ more, content: `<ul>${link('a')}${link('b')}</ul>` })), add = (html: string) => find('ul').insertAdjacentHTML('beforeend', html);
  const written: MutationRecord[] = [], observer = new MutationObserver(records => written.push(...records)); observer.observe(live(), { characterData: true, childList: true, subtree: true });
  press(moreButton()); controller.setLoadingMore(true); await settled(); expect(document.activeElement).toBe(moreButton()); controller.setLoadingMore(false); add(link('c') + link('d')); controller.setStatus('ready', '4 of 5 requests'); await settled(); expect(document.activeElement!.textContent).toBe('c'); expect(written).toHaveLength(1); observer.disconnect();
  press(moreButton()); add('<li>e</li>'); await settled(); expect(document.activeElement).toBe(moreButton());
  press(moreButton()); controller.setHasMore(false); add(link('f')); await settled(); expect(document.activeElement!.textContent).toBe('f');
});
it('[rv-more-last] moves the focus to the heading when the button goes with a batch that has no control', async () => {
  const controller = view({}, authored({ more, content: '<a href="#a">a</a>' })); press(moreButton()); controller.setLoadingMore(true); await settled(); controller.setHasMore(false); controller.setLoadingMore(false); await settled(); expect(document.activeElement).toBe(find('h2'));
});
it('[rv-sort] reports the chosen value once, and setSort changes it like an interaction', () => {
  const change = vi.fn(); const controller = view({ sort: 'old', onSortChange: change }); expect(select('sort').value).toBe('old'); expect(change).not.toHaveBeenCalled();
  choose('sort', 'new'); expect(change.mock.calls).toEqual([['new']]); expect(events).toEqual([{ sort: 'new' }]); choose('sort', 'new'); expect(change).toHaveBeenCalledTimes(1);
  controller.setSort('old'); expect(select('sort').value).toBe('old'); expect(change).toHaveBeenLastCalledWith('old'); controller.setSort('unknown'); expect(controller.sort).toBe('old'); expect(change).toHaveBeenCalledTimes(2);
});
it('[rv-page-size] reports the chosen size as a number, and setPageSize changes it like an interaction', () => {
  const change = vi.fn(); const controller = view({ pageSize: 25, onPageSizeChange: change }); expect(select('page-size').value).toBe('25');
  choose('page-size', '10'); expect(change.mock.calls).toEqual([[10]]); expect(events).toEqual([{ pageSize: 10 }]); controller.setPageSize(25); expect(controller.pageSize).toBe(25); expect(change).toHaveBeenLastCalledWith(25);
});
it('[rv-controls] works without the selects', () => {
  const controller = view({ sort: 'old', pageSize: 25 }, authored().replace(/<div class="hw-results-controls">.*?<button>Grid<\/button><\/div>/, '')); expect(container.querySelectorAll('select')).toHaveLength(0);
  expect(controller.sort).toBe(''); expect(controller.pageSize).toBe(0); controller.setSort('old'); controller.setPageSize(10); expect(events).toEqual([]); expect(warnings()).toEqual([]);
});
it('[rv-reset] returns to the initial values with a form reset and reports each change once', async () => {
  const log: unknown[] = []; view({ sort: 'old', onSortChange: value => log.push(value), onPageSizeChange: value => log.push(value) }, `<form>${authored()}</form>`);
  choose('sort', 'new'); choose('page-size', '25'); log.length = 0;
  for (let turn = 0; turn < 2; turn++) { find<HTMLFormElement>('form').reset(); await new Promise(resolve => setTimeout(resolve, 5)); expect(log).toEqual(['old', 10]); expect(select('sort').value).toBe('old'); expect(select('page-size').value).toBe('10'); }
});
it('[rv-reset-unknown] reports the option a form reset shows when no option carries the initial value', async () => {
  const log: unknown[] = []; view({ sort: 'gone', pageSize: 99, onSortChange: value => log.push(value), onPageSizeChange: value => log.push(value) }, `<form>${authored()}</form>`);
  const reset = async () => { find<HTMLFormElement>('form').reset(); await new Promise(resolve => setTimeout(resolve, 5)); };
  await reset(); expect(log).toEqual([]); choose('sort', 'old'); choose('page-size', '25'); log.length = 0; await reset(); expect(log).toEqual(['new', 10]); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10');
});
it('[rv-focus] focus() focuses the heading, which is not a tab stop, and nothing moves focus on creation', () => {
  const controller = view(); expect(document.activeElement).toBe(document.body); controller.focus(); expect(document.activeElement).toBe(find('h2')); expect(find('h2').tabIndex).toBe(-1);
});
it('[rv-text] writes nothing for missing text and reports each once', () => {
  for (let turn = 0; turn < 2; turn++) { container.innerHTML = authored({ title: '', more: more.replace('Load more', '') }); const controller = createResultsView(section()); for (const status of ['loading', 'empty', 'error'] as const) { controller.setStatus(status); expect(live().textContent).toBe(''); } }
  expect(section().hasAttribute('aria-labelledby')).toBe(false); expect(find('.hw-alert p').textContent).toBe(''); expect(find('.hw-empty h3').textContent).toBe(''); expect(warnings().sort()).toEqual(['emptyTitle', 'errorMessage', 'loadMoreLabel', 'loadingMessage', 'resultsMessage', 'title']);
});
it('[rv-rtl] shows Arabic text as given and writes no direction', () => {
  container.dir = 'rtl'; view({ resultsMessage: '٢٤ طلبًا' }, authored({ title: 'الطلبات' })); expect(find('h2').textContent).toBe('الطلبات'); expect(live().textContent).toBe('٢٤ طلبًا'); expect(container.querySelectorAll('[dir]')).toHaveLength(0);
});
it('[rv-cleanup] destroy restores the authored markup, stops listening and allows a second controller', () => {
  container.innerHTML = authored({ status: 'As written', more }); const before = container.innerHTML;
  for (let turn = 0; turn < 2; turn++) {
    const report = vi.fn(), controller = createResultsView(section(), { ...texts, sort: 'old', onSortChange: report, onRetry: report, onLoadMore: report });
    controller.setLoadingMore(true); controller.setHasMore(false); controller.setStatus('empty'); controller.setStatus('error'); expect(container.innerHTML).not.toBe(before); controller.destroy(); expect(container.innerHTML).toBe(before); expect(select('sort').value).toBe('new');
    controller.setStatus('loading'); controller.setSort('old'); controller.setHasMore(false); controller.setLoadingMore(true); choose('sort', 'old'); find('[data-hw-results-retry]').click(); moreButton().click(); expect(container.innerHTML).toBe(before); expect(report).not.toHaveBeenCalled(); select('sort').value = 'new';
  }
});
it('[rv-enhance] is enhanced by data-hw', () => {
  container.innerHTML = authored({ attributes: ' data-hw-results-message="24 requests"' }); const release = enhance(container); expect(section().dataset.status).toBe('ready'); expect(live().textContent).toBe('24 requests'); choose('sort', 'old'); expect(events).toEqual([{ sort: 'old' }]); release(); expect(section().hasAttribute('data-status')).toBe(false);
});
