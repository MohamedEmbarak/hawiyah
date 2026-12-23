import { act, StrictMode, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { ResultsView } from './src/index.js';
import type { ResultsStatus, ResultsViewProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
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
let container: HTMLDivElement; let root: Root | undefined; let warn: ReturnType<typeof vi.spyOn>; let error: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:')).map(message => /requires "[^"]+"/.exec(message)![0].slice(10, -1));
async function render(node: ReactNode) { root ??= createRoot(container); await act(async () => root!.render(node)); }
const find = <T extends HTMLElement = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const section = () => find('section');
const status = () => find('.hw-results-status');
const select = (name: 'sort' | 'page-size') => find<HTMLSelectElement>(`select[id$="-${name}"]`);
const choose = (name: 'sort' | 'page-size', value: string) => act(async () => { select(name).value = value; select(name).dispatchEvent(new Event('change', { bubbles: true })); });
const press = (element: HTMLElement) => act(async () => { element.focus(); element.click(); });
const reset = () => act(async () => { find<HTMLFormElement>('form').reset(); await new Promise(resolve => setTimeout(resolve, 5)); });

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); error = vi.spyOn(console, 'error').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; expect(error).not.toHaveBeenCalled(); container.remove(); vi.restoreAllMocks(); });

it('[rv-markup] renders the header, the two selects, the regions and the content', async () => {
  await render(<ResultsView {...texts} {...sorts} {...sizes} toolbar={<button>Grid</button>} pagination={<nav />}><ul /></ResultsView>);
  const id = find('.hw-results-title').id.replace(/-title$/, '');
  expect(markup(section())).toBe(markup(viewMarkup.replaceAll('{id}', id))); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10'); expect(warnings()).toEqual([]);
  await render(<ResultsView {...texts} />); expect(find('.hw-results-controls')).toBeNull(); expect(find('.hw-results-pagination')).toBeNull();
});
it('[rv-name] is named by its heading, or by a name the application gives', async () => {
  await render(<ResultsView {...texts} id="requests" className="extra" />); expect(section().id).toBe('requests'); expect(section().className).toBe('hw-results extra'); expect(section().getAttribute('aria-labelledby')).toBe('requests-title'); expect(find('#requests-title').textContent).toBe('Requests'); expect(section().hasAttribute('title')).toBe(false);
  await render(<ResultsView {...texts} aria-label="Own name" />); expect(section().getAttribute('aria-label')).toBe('Own name'); expect(section().hasAttribute('aria-labelledby')).toBe(false); expect(find('h2').textContent).toBe('Requests');
  await render(<ResultsView {...texts} aria-labelledby="other" />); expect(section().getAttribute('aria-labelledby')).toBe('other');
});
it('[rv-heading] renders the level given and the empty heading one below it, at most 6', async () => {
  await render(<ResultsView {...texts} headingLevel={3} status="empty" />); expect(find('h3.hw-results-title')).not.toBeNull(); expect(find('.hw-empty > h4').textContent).toBe('No requests');
  await render(<ResultsView {...texts} headingLevel={6} status="empty" />); expect(find('h6.hw-results-title')).not.toBeNull(); expect(find('.hw-empty > h6').textContent).toBe('No requests');
});
it('[rv-status] changes only the text of one status element and keeps the content and the pagination mounted, hidden while empty', async () => {
  const view = (current: ResultsStatus) => <ResultsView {...texts} status={current} pagination={<nav />}><ul><li>1</li></ul></ResultsView>;
  await render(view('ready')); const live = status(), list = find('ul'), nav = find('nav'), content = find('.hw-results-content');
  const seen: unknown[] = [];
  for (const current of ['ready', 'loading', 'ready', 'error', 'empty'] as const) {
    await render(view(current)); expect(container.querySelectorAll('[role="status"]')).toHaveLength(1); expect(status()).toBe(live); expect(find('ul')).toBe(list); expect(find('nav')).toBe(nav);
    expect(find('.hw-results-pagination').hidden).toBe(content.hidden); seen.push([section().dataset.status, live.textContent, content.getAttribute('aria-busy'), content.hidden]);
  }
  expect(seen).toEqual([['ready', '24 requests', null, false], ['loading', 'Loading requests', 'true', false], ['ready', '24 requests', null, false], ['error', '', null, false], ['empty', 'No requests', null, true]]); expect(warnings()).toEqual([]);
});
it('[rv-empty] shows the default message, or the region that replaces it, only while empty', async () => {
  await render(<ResultsView {...texts} status="empty" emptyDescription="Change the filters." />); expect(markup(find('.hw-empty'))).toBe(markup(emptyMarkup)); expect(find('.hw-empty').nextElementSibling).toBe(find('.hw-results-content'));
  await render(<ResultsView {...texts} status="empty" empty={<p id="own">Nothing here</p>} />); expect(find('.hw-empty')).toBeNull(); expect(find('#own').parentElement).toBe(section()); expect(status().textContent).toBe('No requests');
  await render(<ResultsView {...texts} status="empty" empty={false} />); expect(find('.hw-empty > h3').textContent).toBe('No requests');
  await render(<ResultsView {...texts} empty={<p id="own">Nothing here</p>} />); expect(find('#own')).toBeNull();
});
it('[rv-error] shows the alert above the content, with a retry button only while the handler is bound', async () => {
  const retry = vi.fn(); await render(<ResultsView {...texts} status="error" retryLabel="Try again" onRetry={retry}><ul /></ResultsView>);
  expect(markup(find('.hw-alert'))).toBe(markup(alertMarkup)); expect(find('.hw-alert').nextElementSibling).toBe(find('.hw-results-content')); expect(find('ul')).not.toBeNull();
  await press(find('.hw-alert button')); expect(retry.mock.calls).toEqual([[]]);
  await render(<ResultsView {...texts} status="error" />); expect(find('.hw-alert button')).toBeNull(); await render(<ResultsView {...texts} />); expect(find('.hw-alert')).toBeNull();
});
it('[rv-retry-focus] moves focus to the heading when the retry button is removed with the focus on it', async () => {
  const view = (current: ResultsStatus) => <StrictMode><ResultsView {...texts} status={current} retryLabel="Try again" onRetry={() => {}}><input /></ResultsView></StrictMode>;
  await render(view('error')); await press(find('.hw-alert button')); expect(document.activeElement).toBe(find('.hw-alert button')); await render(view('loading')); expect(document.activeElement).toBe(find('h2'));
  await render(view('error')); await press(find('.hw-alert button')); find('input').focus(); await render(view('loading')); expect(document.activeElement).toBe(find('input'));
  // Safari does not focus a button that is clicked.
  await render(view('error')); find('input').blur(); await act(async () => find('.hw-alert button').click()); await render(view('loading')); expect(document.activeElement).toBe(find('h2'));
});
it('[rv-retry-unbound] moves focus to the heading when a retry takes the handler and its button away', async () => {
  function Once() { const [left, setLeft] = useState(1); return <ResultsView {...texts} status="error" retryLabel="Try again" onRetry={left ? () => setLeft(0) : undefined} />; }
  await render(<Once />); await press(find('.hw-alert button')); expect(find('.hw-alert button')).toBeNull(); expect(document.activeElement).toBe(find('h2'));
});
/** What a screen reader is told and nobody sees. */
const heard = async () => { await new Promise(resolve => setTimeout(resolve, 300)); return document.querySelector('[data-hw-announcer][role="status"]')?.textContent; };
const more = { hasMore: true, loadMoreLabel: 'Load more', onLoadMore: () => {} };
const moreButton = () => find('.hw-results-more button');
it('[rv-more] shows a button below the content only while there is more, the status is "ready" and the handler is bound', async () => {
  const load = vi.fn(), view = (props: Partial<ResultsViewProps> = {}) => render(<ResultsView {...texts} {...more} onLoadMore={load} pagination={<nav />} {...props}><ul /></ResultsView>);
  await view(); expect(markup(find('.hw-results-more'))).toBe(markup(moreMarkup)); expect(find('.hw-results-more').previousElementSibling).toBe(find('.hw-results-content')); expect(find('.hw-results-more').nextElementSibling).toBe(find('.hw-results-pagination'));
  await press(moreButton()); expect(load.mock.calls).toEqual([[]]);
  for (const props of [{ hasMore: false }, { onLoadMore: undefined }, { status: 'loading' }, { status: 'error' }, { status: 'empty' }] as const) { await view(props); expect(find('.hw-results-more'), JSON.stringify(props)).toBeNull(); }
});
it('[rv-more-loading] keeps the focus on the busy button, ignores a press, leaves the results as they are and is heard once', async () => {
  const load = vi.fn(), view = (props: Partial<ResultsViewProps> = {}) => render(<ResultsView {...texts} {...more} onLoadMore={load} {...props}><ul /></ResultsView>);
  await view(); const button = moreButton() as HTMLButtonElement; await press(button); await view({ loadingMore: true });
  expect(moreButton()).toBe(button); expect([button.getAttribute('aria-busy'), button.getAttribute('aria-disabled'), button.disabled]).toEqual(['true', 'true', false]); expect(document.activeElement).toBe(button);
  await press(button); expect(load).toHaveBeenCalledTimes(1); expect(section().dataset.status).toBe('ready'); expect(find('.hw-results-content').hasAttribute('aria-busy')).toBe(false); expect(status().textContent).toBe('24 requests'); expect(await heard()).toBe('Loading requests');
  await view(); expect([button.hasAttribute('aria-busy'), button.hasAttribute('aria-disabled')]).toEqual([false, false]); await press(button); expect(load).toHaveBeenCalledTimes(2); expect(warnings()).toEqual([]);
  await view({ loadingMore: true, loadingMessage: undefined }); expect(warnings()).toEqual(['loadingMessage']);
});
it('[rv-more-focus] moves the focus to the first new control and writes the new count once', async () => {
  const written: MutationRecord[] = [], view = (rows: string[], props: Partial<ResultsViewProps> = {}) => render(<StrictMode><ResultsView {...texts} {...more} resultsMessage={`${rows.length} of 5 requests`} {...props}><ul>{rows.map(row => <li key={row}>{row.startsWith('-') ? row : <a href={`#${row}`}>{row}</a>}</li>)}</ul></ResultsView></StrictMode>);
  await view(['a', 'b']); const observer = new MutationObserver(records => written.push(...records)); observer.observe(status(), { characterData: true, childList: true, subtree: true });
  await press(moreButton()); await view(['a', 'b'], { loadingMore: true }); expect(document.activeElement).toBe(moreButton()); await view(['a', 'b', 'c', 'd']); expect(document.activeElement!.textContent).toBe('c'); expect(written).toHaveLength(1); observer.disconnect();
  await press(moreButton()); await view(['a', 'b', 'c', 'd', '-e']); expect(document.activeElement).toBe(moreButton());
  await press(moreButton()); await view(['a', 'b', 'c', 'd', '-e', 'f'], { hasMore: false }); expect(document.activeElement!.textContent).toBe('f');
});
it('[rv-more-last] moves the focus to the heading when the button goes with a batch that has no control', async () => {
  const view = (props: Partial<ResultsViewProps> = {}) => render(<ResultsView {...texts} {...more} {...props}><a href="#a">a</a></ResultsView>);
  await view(); await press(moreButton()); await view({ loadingMore: true }); await view({ hasMore: false }); expect(document.activeElement).toBe(find('h2'));
});
it('[rv-sort] reports the chosen value once, and shows a bound value until the application changes it', async () => {
  const change = vi.fn(); await render(<ResultsView {...texts} {...sorts} defaultSort="old" onSortChange={change} />); expect(select('sort').value).toBe('old'); expect(change).not.toHaveBeenCalled();
  await choose('sort', 'new'); expect(change.mock.calls).toEqual([['new']]); expect(select('sort').value).toBe('new');
  const bound = vi.fn(); await render(<ResultsView key="bound" {...texts} {...sorts} sort="new" onSortChange={bound} />); await choose('sort', 'old'); expect(bound.mock.calls).toEqual([['old']]); expect(select('sort').value).toBe('new');
  await render(<ResultsView key="bound" {...texts} {...sorts} sort="old" onSortChange={bound} />); expect(select('sort').value).toBe('old'); expect(bound).toHaveBeenCalledTimes(1);
});
it('[rv-page-size] reports the chosen size as a number, and shows a bound value until the application changes it', async () => {
  const change = vi.fn(); await render(<ResultsView {...texts} {...sizes} defaultPageSize={25} onPageSizeChange={change} />); expect(select('page-size').value).toBe('25');
  await choose('page-size', '10'); expect(change.mock.calls).toEqual([[10]]); expect(select('page-size').value).toBe('10');
  const bound = vi.fn(); await render(<ResultsView key="bound" {...texts} {...sizes} pageSize={10} onPageSizeChange={bound} />); await choose('page-size', '25'); expect(bound.mock.calls).toEqual([[25]]); expect(select('page-size').value).toBe('10');
});
it('[rv-page-size-format] shows a size as the application writes it, and still reports the number', async () => {
  const change = vi.fn(); await render(<ResultsView {...texts} {...sizes} formatPageSize={size => new Intl.NumberFormat('ar-SA-u-nu-arab').format(size)} onPageSizeChange={change} />);
  expect([...select('page-size').options].map(option => [option.value, option.text])).toEqual([['10', '١٠'], ['25', '٢٥']]); await choose('page-size', '25'); expect(change.mock.calls).toEqual([[25]]);
});
it('[rv-controls] renders a select only with both its label and its options', async () => {
  await render(<ResultsView {...texts} sortLabel="Sort by" sortOptions={[]} pageSizeLabel="Per page" />); expect(container.querySelectorAll('select')).toHaveLength(0); expect(warnings()).toEqual([]);
  await render(<ResultsView {...texts} sortOptions={sorts.sortOptions} pageSizeOptions={sizes.pageSizeOptions} />); expect(container.querySelectorAll('select')).toHaveLength(0); expect(find('.hw-results-controls')).toBeNull(); expect(warnings()).toEqual(['sortLabel', 'pageSizeLabel']);
});
it('[rv-unknown] shows the first option that is not disabled for a value no option carries, and for options that arrive later', async () => {
  const change = vi.fn(), view = (sortOptions: ResultsViewProps['sortOptions'], sort?: string) => <form><ResultsView {...texts} sortLabel="Sort by" sortOptions={sortOptions} sort={sort} {...sizes} pageSizeOptions={sortOptions?.length ? [10, 25] : []} onSortChange={change} onPageSizeChange={change} /></form>;
  await render(view([])); await render(view([{ value: 'off', label: 'Off', disabled: true }, ...sorts.sortOptions])); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10'); await reset(); expect(select('sort').value).toBe('new'); expect(change).not.toHaveBeenCalled();
  await render(view(sorts.sortOptions, 'gone')); expect(select('sort').value).toBe('new'); await choose('sort', 'old'); expect(change.mock.calls).toEqual([['old']]);
});
it('[rv-reset] returns to the defaults with a form reset and reports each change once', async () => {
  const log: unknown[] = []; await render(<form><ResultsView {...texts} {...sorts} {...sizes} defaultSort="old" onSortChange={value => log.push(value)} onPageSizeChange={value => log.push(value)} /></form>);
  await choose('sort', 'new'); await choose('page-size', '25'); log.length = 0; await reset(); expect(log).toEqual(['old', 10]); expect(select('sort').value).toBe('old'); expect(select('page-size').value).toBe('10');
  await reset(); expect(log).toHaveLength(2); expect(select('sort').value).toBe('old');
});
it('[rv-reset-unknown] reports the option a form reset shows when no option carries the default', async () => {
  const log: unknown[] = []; await render(<form><ResultsView {...texts} {...sorts} {...sizes} defaultSort="gone" defaultPageSize={99} onSortChange={value => log.push(value)} onPageSizeChange={value => log.push(value)} /></form>);
  await reset(); expect(log).toEqual([]); await choose('sort', 'old'); await choose('page-size', '25'); log.length = 0; await reset(); expect(log).toEqual(['new', 10]); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10');
});
it('[rv-focus] focus() focuses the heading, which is not a tab stop, and nothing moves focus on mount', async () => {
  let node: HTMLElement | null = null; await render(<ResultsView {...texts} ref={element => { node = element; }} />); expect(document.activeElement).toBe(document.body);
  expect(node).toBe(section()); node!.focus(); expect(document.activeElement).toBe(find('h2')); expect(find('h2').tabIndex).toBe(-1);
});
it('[rv-text] renders nothing for missing text and reports each once', async () => {
  const View = ResultsView as unknown as (props: Partial<ResultsViewProps>) => ReactNode;
  for (let turn = 0; turn < 2; turn++) await render(<><View /><View status="loading" /><View status="empty" /><View status="error" onRetry={() => {}} /><View hasMore onLoadMore={() => {}} /></>);
  expect(container.querySelectorAll('h2, h3')).toHaveLength(0); expect([...container.querySelectorAll('section')].map(node => node.hasAttribute('aria-labelledby'))).toEqual([false, false, false, false, false]); expect(container.textContent).toBe('');
  expect(warnings().sort()).toEqual(['emptyTitle', 'errorMessage', 'loadMoreLabel', 'loadingMessage', 'resultsMessage', 'retryLabel', 'title']);
});
it('[rv-rtl] shows Arabic text as given and writes no direction', async () => {
  await render(<div dir="rtl"><ResultsView title="الطلبات" resultsMessage="٢٤ طلبًا" sortLabel="الترتيب" sortOptions={[{ value: 'new', label: 'الأحدث' }]} /></div>);
  expect(find('h2').textContent).toBe('الطلبات'); expect(status().textContent).toBe('٢٤ طلبًا'); expect(find('label').textContent).toBe('الترتيب'); expect(select('sort').textContent).toBe('الأحدث'); expect(container.querySelectorAll('[dir]')).toHaveLength(1);
});
it('[rv-server] renders on the server and hydrates without a mismatch', async () => {
  const node = <><ResultsView {...texts} {...sorts} {...sizes} defaultSort="old" pagination={<nav />}><ul /></ResultsView><ResultsView {...texts} status="empty" /><ResultsView {...texts} status="error" retryLabel="Try again" onRetry={() => {}} /><ResultsView {...texts} {...more} loadingMore /></>;
  container.innerHTML = renderToString(node); expect(moreButton().getAttribute('aria-busy')).toBe('true'); expect(select('sort').value).toBe('old'); expect(status().textContent).toBe('24 requests'); const recovered = vi.fn(), live = status();
  await act(async () => { root = hydrateRoot(container, node, { onRecoverableError: recovered }); });
  expect(recovered).not.toHaveBeenCalled(); expect(status()).toBe(live); await choose('sort', 'new'); expect(select('sort').value).toBe('new');
});
