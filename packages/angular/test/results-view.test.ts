import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

const sorts = [{ value: 'new', label: 'Newest' }, { value: 'old', label: 'Oldest' }], sizes = [10, 25];
const texts = 'title="Requests" resultsMessage="24 requests" loadingMessage="Loading requests" emptyTitle="No requests" errorMessage="The requests could not be loaded."';
const controls = 'sortLabel="Sort by" [sortOptions]="sorts" pageSizeLabel="Per page" [pageSizeOptions]="sizes"';
// The same markup in the four adapters, inside the host. The hw-select host is the .hw-results-control, and it names its select with label[for] alone.
const control = (id: string, label: string, options: string) => `<hw-select class="hw-results-control"><div class="hw-field"><label class="hw-label" id="{id}-${id}-label" for="{id}-${id}">${label}</label><select class="hw-select" data-size="md" data-variant="outline" id="{id}-${id}">${options}</select></div></hw-select>`;
const viewMarkup = `<section class="hw-results" data-status="ready" aria-labelledby="{id}-title"><div class="hw-results-header hw-toolbar"><h2 class="hw-results-title" id="{id}-title" tabindex="-1">Requests</h2><p class="hw-results-status" role="status">24 requests</p><div class="hw-results-controls">${control('sort', 'Sort by', '<option value="new">Newest</option><option value="old">Oldest</option>')}${control('page-size', 'Per page', '<option value="10">10</option><option value="25">25</option>')}<button hwresultstoolbar="">Grid</button></div></div><div class="hw-results-content"><ul></ul></div><div class="hw-results-pagination"><nav hwresultspagination=""></nav></div></section>`;
const emptyMarkup = '<div class="hw-empty"><h3>No requests</h3><p>Change the filters.</p></div>';
const alertMarkup = '<div class="hw-alert" data-tone="danger" role="alert"><div class="hw-alert-content"><p>The requests could not be loaded.</p><button type="button" class="hw-button" data-variant="secondary" data-size="md">Try again</button></div></div>';
const moreMarkup = '<div class="hw-results-more"><button type="button" class="hw-button" data-variant="secondary" data-size="md">Load more</button></div>';
/** What the existing hw-select and Angular write themselves is left out. */
function markup(source: Node | string): string {
  if (typeof source === 'string') { const holder = document.createElement('template'); holder.innerHTML = source; return [...holder.content.childNodes].map(markup).join(''); }
  if (source.nodeType === Node.TEXT_NODE) return source.textContent!;
  if (source.nodeType !== Node.ELEMENT_NODE) return '';
  const element = source as Element, select = element.localName === 'select', host = element.localName === 'hw-select';
  return `<${element.localName}${[...element.attributes].filter(({ name }) => !/^(?:data-hw-filled|_ng.*|ng-.*)$/.test(name) && !(select && name === 'name') && !(host && name !== 'class')).map(({ name, value }) => ` ${name}="${name === 'class' ? value.split(' ').sort().join(' ') : value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
const parts = (root: HTMLElement) => ({
  section: root.querySelector<HTMLElement>('section')!, status: root.querySelector<HTMLElement>('.hw-results-status')!, heading: root.querySelector<HTMLElement>('.hw-results-title')!, content: root.querySelector<HTMLElement>('.hw-results-content')!,
  retry: () => root.querySelector<HTMLButtonElement>('.hw-alert button')!, select: (name: 'sort' | 'page-size') => root.querySelector<HTMLSelectElement>(`select[id$="-${name}"]`)!,
});
const choose = (select: HTMLSelectElement, value: string, update: () => void) => { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })); update(); };
const press = (element: HTMLElement, update: () => void) => { element.focus(); element.click(); update(); };

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

it('[rv-markup] renders the header, the two selects, the regions and the content', () => {
  const { root } = page(`<hw-results-view ${texts} ${controls}><button hwResultsToolbar>Grid</button><ul></ul><nav hwResultsPagination></nav></hw-results-view>`, { sorts, sizes }); const { section, heading, select } = parts(root);
  expect(markup(section)).toBe(markup(viewMarkup.replaceAll('{id}', heading.id.replace(/-title$/, '')))); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10');
  // Without controls and pagination the two boxes match :empty, which the stylesheet hides.
  const plain = page(`<hw-results-view ${texts} />`); expect([...plain.root.querySelectorAll('.hw-results-controls:empty, .hw-results-pagination:empty')]).toHaveLength(2);
});
it('[rv-name] is named by its heading, or by a name the application gives, and leaves none on the host', () => {
  const { root } = page(`<hw-results-view id="requests" class="extra" ${texts} /><hw-results-view aria-label="Own name" ${texts} /><hw-results-view aria-labelledby="other" ${texts} />`);
  const hosts = [...root.querySelectorAll('hw-results-view')], names = hosts.map(host => { const { section, heading } = parts(host as HTMLElement); return [section.getAttribute('aria-label'), section.getAttribute('aria-labelledby') === heading.id ? 'title' : section.getAttribute('aria-labelledby')]; });
  expect(names).toEqual([[null, 'title'], ['Own name', null], [null, 'other']]); expect(hosts[0]!.id).toBe('requests'); expect(hosts[0]!.className).toBe('extra');
  for (const host of hosts) for (const name of ['title', 'aria-label', 'aria-labelledby']) expect(host.hasAttribute(name)).toBe(false);
});
it('[rv-id] an id on the host stays there and gives the parts theirs, as in the other adapters', () => {
  for (const id of ['id="requests"', '[id]="id"', '[attr.id]="id"']) {
    const { root } = page(`<hw-results-view ${id} ${texts} ${controls} />`, { id: 'requests', sorts, sizes }), { section, heading, select } = parts(root);
    expect([section.id, heading.id, section.getAttribute('aria-labelledby'), select('sort').id, select('page-size').id, root.querySelector('label')!.getAttribute('for')], id).toEqual(['', 'requests-title', 'requests-title', 'requests-sort', 'requests-page-size', 'requests-sort']);
  }
});
it('[rv-heading] renders the level given and the empty heading one below it, at most 6', () => {
  const { root, update } = page(`<hw-results-view ${texts} [headingLevel]="level" status="empty" />`, { level: 1 });
  for (const [level, below] of [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 6]]) { update({ level }); expect(root.querySelector(`h${level}.hw-results-title`)!.id).toBe(root.querySelector('section')!.getAttribute('aria-labelledby')); expect(root.querySelector(`.hw-empty > h${below}`)!.textContent).toBe('No requests'); }
});
it('[rv-status] changes only the text of one status element and keeps the content and the pagination rendered, hidden while empty', () => {
  const { root, update } = page(`<hw-results-view ${texts} [status]="status"><ul><li>1</li></ul><nav hwResultsPagination></nav></hw-results-view>`, { status: 'ready' });
  const { section, status, content } = parts(root), list = root.querySelector('ul'), nav = root.querySelector('nav'), seen: unknown[] = [];
  for (const current of ['ready', 'loading', 'ready', 'error', 'empty']) {
    update({ status: current }); expect(root.querySelectorAll('[role="status"]')).toHaveLength(1); expect(parts(root).status).toBe(status); expect(content.contains(list)).toBe(true); expect(root.contains(nav)).toBe(true);
    expect(root.querySelector<HTMLElement>('.hw-results-pagination')!.hidden).toBe(content.hidden); seen.push([section.dataset.status, status.textContent, content.getAttribute('aria-busy'), content.hidden]);
  }
  expect(seen).toEqual([['ready', '24 requests', null, false], ['loading', 'Loading requests', 'true', false], ['ready', '24 requests', null, false], ['error', '', null, false], ['empty', 'No requests', null, true]]);
});
it('[rv-empty] shows the default message, or the region that replaces it, only while empty', () => {
  const plain = page(`<hw-results-view ${texts} emptyDescription="Change the filters." status="empty" />`); expect(markup(plain.root.querySelector('.hw-empty')!)).toBe(markup(emptyMarkup)); expect(plain.root.querySelector('.hw-empty')!.nextElementSibling).toBe(parts(plain.root).content);
  const { root, update } = page(`<hw-results-view ${texts} [status]="status"><p hwResultsEmpty id="own">Nothing here</p></hw-results-view>`, { status: 'empty' });
  expect(root.querySelector('.hw-empty')).toBeNull(); expect(root.querySelector('#own')!.parentElement).toBe(parts(root).section); expect(parts(root).status.textContent).toBe('No requests'); update({ status: 'ready' }); expect(root.querySelector('#own')).toBeNull();
});
it('[rv-error] shows the alert above the content, with a retry button only while the listener is bound', () => {
  const retry = vi.fn(); const { root, update } = page(`<hw-results-view ${texts} [status]="status" retryLabel="Try again" (retried)="retry($event)"><ul></ul></hw-results-view>`, { retry, status: 'error' }); const { content } = parts(root);
  expect(markup(root.querySelector('.hw-alert')!)).toBe(markup(alertMarkup)); expect(root.querySelector('.hw-alert')!.nextElementSibling).toBe(content); expect(content.querySelector('ul')).not.toBeNull();
  press(parts(root).retry(), update); expect(retry.mock.calls).toEqual([[undefined]]); update({ status: 'ready' }); expect(root.querySelector('.hw-alert')).toBeNull();
  expect(parts(page(`<hw-results-view ${texts} status="error" />`).root).retry()).toBeNull();
});
it('[rv-retry-focus] moves focus to the heading when the retry button is removed with the focus on it', () => {
  const { root, update } = page(`<hw-results-view ${texts} [status]="status" retryLabel="Try again" (retried)="noop()"><input></hw-results-view>`, { status: 'error', noop: () => {} }); const { heading, retry } = parts(root);
  press(retry(), update); expect(document.activeElement).toBe(retry()); update({ status: 'loading' }); expect(document.activeElement).toBe(heading);
  update({ status: 'error' }); press(retry(), update); root.querySelector('input')!.focus(); update({ status: 'loading' }); expect(document.activeElement).toBe(root.querySelector('input'));
  // Safari does not focus a button that is clicked.
  update({ status: 'error' }); root.querySelector('input')!.blur(); retry().click(); update({ status: 'loading' }); expect(document.activeElement).toBe(heading);
});
/** What a screen reader is told and nobody sees. */
const heard = async () => { await new Promise(resolve => setTimeout(resolve, 300)); return document.querySelector('[data-hw-announcer][role="status"]')?.textContent; };
const settled = () => new Promise(resolve => setTimeout(resolve));
const moreButton = (root: HTMLElement) => root.querySelector<HTMLButtonElement>('.hw-results-more button')!;
it('[rv-more] shows a button below the content only while there is more, the status is "ready" and the listener is bound', () => {
  const load = vi.fn(); const { root, update } = page(`<hw-results-view ${texts} [status]="status" [hasMore]="hasMore" loadMoreLabel="Load more" (moreRequested)="load($event)"><nav hwResultsPagination></nav></hw-results-view>`, { status: 'ready', hasMore: true, load });
  const button = root.querySelector('.hw-results-more')!; expect(markup(button)).toBe(markup(moreMarkup)); expect(button.previousElementSibling).toBe(parts(root).content); expect(button.nextElementSibling).toBe(root.querySelector('.hw-results-pagination'));
  press(moreButton(root), update); expect(load.mock.calls).toEqual([[undefined]]);
  for (const change of [{ hasMore: false }, { status: 'loading' }, { status: 'error' }, { status: 'empty' }]) { update({ status: 'ready', hasMore: true, ...change }); expect(moreButton(root), JSON.stringify(change)).toBeNull(); }
  expect(moreButton(page(`<hw-results-view ${texts} hasMore loadMoreLabel="Load more" />`).root)).toBeNull();
});
it('[rv-more-loading] keeps the focus on the busy button, ignores a press, leaves the results as they are and is heard once', async () => {
  const warnings = missingTextWarnings(), load = vi.fn(); const { root, update } = page('<hw-results-view title="Requests" resultsMessage="24 requests" [loadingMessage]="message" hasMore [loadingMore]="loading" loadMoreLabel="Load more" (moreRequested)="load()" />', { loading: false, load, message: 'Loading requests' });
  const button = moreButton(root), { section, status, content } = parts(root); press(button, update); update({ loading: true });
  expect(moreButton(root)).toBe(button); expect([button.getAttribute('aria-busy'), button.getAttribute('aria-disabled'), button.disabled]).toEqual(['true', 'true', false]); expect(document.activeElement).toBe(button);
  press(button, update); expect(load).toHaveBeenCalledTimes(1); expect(section.dataset.status).toBe('ready'); expect(content.hasAttribute('aria-busy')).toBe(false); expect(status.textContent).toBe('24 requests'); expect(await heard()).toBe('Loading requests');
  update({ loading: false }); expect([button.hasAttribute('aria-busy'), button.hasAttribute('aria-disabled')]).toEqual([false, false]); press(button, update); expect(load).toHaveBeenCalledTimes(2); expect(warnings).toEqual([]);
  update({ loading: true, message: '' }); expect(warnings.map(message => /requires "([^"]+)"/.exec(message)![1])).toEqual(['loadingMessage']);
});
it('[rv-more-focus] moves the focus to the first new control and writes the new count once', async () => {
  const written: MutationRecord[] = []; const { root, update } = page(`<hw-results-view title="Requests" [resultsMessage]="rows.length + ' of 5 requests'" loadingMessage="Loading requests" [hasMore]="hasMore" [loadingMore]="loading" loadMoreLabel="Load more" (moreRequested)="noop()"><ul>@for (row of rows; track row) {<li>@if (row[0] === '-') {<span>{{ row }}</span>} @else {<a [href]="'#' + row">{{ row }}</a>}</li>}</ul></hw-results-view>`, { rows: ['a', 'b'], hasMore: true, loading: false, noop: () => {} });
  const observer = new MutationObserver(records => written.push(...records)); observer.observe(parts(root).status, { characterData: true, childList: true, subtree: true });
  press(moreButton(root), update); update({ loading: true }); await settled(); expect(document.activeElement).toBe(moreButton(root)); update({ rows: ['a', 'b', 'c', 'd'], loading: false }); await settled(); expect(document.activeElement!.textContent).toBe('c'); expect(written).toHaveLength(1); observer.disconnect();
  press(moreButton(root), update); update({ rows: ['a', 'b', 'c', 'd', '-e'] }); await settled(); expect(document.activeElement).toBe(moreButton(root));
  press(moreButton(root), update); update({ rows: ['a', 'b', 'c', 'd', '-e', 'f'], hasMore: false }); await settled(); expect(document.activeElement!.textContent).toBe('f');
});
it('[rv-more-last] moves the focus to the heading when the button goes with a batch that has no control', async () => {
  const { root, update } = page(`<hw-results-view ${texts} [hasMore]="hasMore" [loadingMore]="loading" loadMoreLabel="Load more" (moreRequested)="noop()"><a href="#a">a</a></hw-results-view>`, { hasMore: true, loading: false, noop: () => {} });
  press(moreButton(root), update); update({ loading: true }); await settled(); update({ hasMore: false, loading: false }); await settled(); expect(document.activeElement).toBe(parts(root).heading);
});
it('[rv-sort] reports the chosen value once and follows the bound value', () => {
  const change = vi.fn(); const { root, update, state } = page(`<hw-results-view ${texts} ${controls} [sort]="sort" (sortChange)="sort = $event; change($event)" />`, { sorts, sizes, sort: 'old', change }); const select = parts(root).select('sort');
  expect(select.value).toBe('old'); expect(change).not.toHaveBeenCalled(); choose(select, 'new', update); expect(change.mock.calls).toEqual([['new']]); expect(state.sort).toBe('new'); expect(select.value).toBe('new'); update({ sort: 'old' }); expect(select.value).toBe('old'); expect(change).toHaveBeenCalledTimes(1);
});
it('[rv-page-size] reports the chosen size as a number and follows the bound value', () => {
  const change = vi.fn(); const { root, update, state } = page(`<hw-results-view ${texts} ${controls} [(pageSize)]="size" (pageSizeChange)="change($event)" />`, { sorts, sizes, size: 25, change }); const select = parts(root).select('page-size');
  expect(select.value).toBe('25'); choose(select, '10', update); expect(change.mock.calls).toEqual([[10]]); expect(state.size).toBe(10); update({ size: 25 }); expect(select.value).toBe('25'); expect(change).toHaveBeenCalledTimes(1);
});
it('[rv-page-size-format] shows a size as the application writes it, and still reports the number', () => {
  const change = vi.fn(), arabic = (size: number) => new Intl.NumberFormat('ar-SA-u-nu-arab').format(size); const { root, update } = page(`<hw-results-view ${texts} ${controls} [formatPageSize]="format" (pageSizeChange)="change($event)" />`, { sorts, sizes, format: arabic, change }); const select = parts(root).select('page-size'), shown = () => [...select.options].map(option => [option.value, option.text]);
  expect(shown()).toEqual([['10', '١٠'], ['25', '٢٥']]); choose(select, '25', update); expect(change.mock.calls).toEqual([[25]]); update({ sizes: [25, 50] }); expect(shown()).toEqual([['25', '٢٥'], ['50', '٥٠']]); update({ format: String }); expect(shown()).toEqual([['25', '25'], ['50', '50']]); expect(select.value).toBe('25');
});
it('[rv-controls] renders a select only with both its label and its options', () => {
  const warnings = missingTextWarnings();
  const { root } = page(`<hw-results-view ${texts} sortLabel="Sort by" [sortOptions]="[]" pageSizeLabel="Per page" />`); expect(root.querySelectorAll('select')).toHaveLength(0); expect(warnings).toEqual([]);
  const missing = page(`<hw-results-view ${texts} [sortOptions]="sorts" [pageSizeOptions]="sizes" />`, { sorts, sizes }); expect(missing.root.querySelectorAll('select')).toHaveLength(0); expect(warnings.map(message => /requires "([^"]+)"/.exec(message)![1])).toEqual(['sortLabel', 'pageSizeLabel']);
});
it('[rv-unknown] shows the first option that is not disabled for a value no option carries, and for options that arrive later', async () => {
  const change = vi.fn(); const { root, update } = page(`<form><hw-results-view ${texts} ${controls} [sort]="sort" (sortChange)="change($event)" (pageSizeChange)="change($event)" /></form>`, { sorts: [] as unknown[], sizes: [] as number[], sort: '', change }); const { select } = parts(root);
  update({ sorts: [{ value: 'off', label: 'Off', disabled: true }, ...sorts], sizes }); await new Promise(resolve => setTimeout(resolve)); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10');
  root.querySelector('form')!.reset(); await new Promise(resolve => setTimeout(resolve, 5)); update(); expect(select('sort').value).toBe('new'); expect(change).not.toHaveBeenCalled();
  update({ sorts, sort: 'gone' }); expect(select('sort').value).toBe('new'); choose(select('sort'), 'old', update); expect(change.mock.calls).toEqual([['old']]);
});
it('[rv-reset] returns to the initial values with a form reset and reports each change once', async () => {
  const log: unknown[] = []; const { root, update } = page(`<form><hw-results-view ${texts} ${controls} sort="old" (sortChange)="log.push($event)" (pageSizeChange)="log.push($event)" /></form>`, { sorts, sizes, log }); const { select } = parts(root);
  await new Promise(resolve => setTimeout(resolve)); choose(select('sort'), 'new', update); choose(select('page-size'), '25', update); log.length = 0;
  for (let turn = 0; turn < 2; turn++) { root.querySelector('form')!.reset(); await new Promise(resolve => setTimeout(resolve, 5)); update(); expect(log).toEqual(['old', 10]); expect(select('sort').value).toBe('old'); expect(select('page-size').value).toBe('10'); }
});
it('[rv-reset-unknown] reports the option a form reset shows when no option carries the initial value', async () => {
  const log: unknown[] = []; const { root, update } = page(`<form><hw-results-view ${texts} ${controls} sort="gone" [pageSize]="99" (sortChange)="log.push($event)" (pageSizeChange)="log.push($event)" /></form>`, { sorts, sizes, log }); const { select } = parts(root);
  const reset = async () => { root.querySelector('form')!.reset(); await new Promise(resolve => setTimeout(resolve, 5)); update(); };
  await new Promise(resolve => setTimeout(resolve)); await reset(); expect(log).toEqual([]); choose(select('sort'), 'old', update); choose(select('page-size'), '25', update); log.length = 0; await reset(); expect(log).toEqual(['new', 10]); expect(select('sort').value).toBe('new'); expect(select('page-size').value).toBe('10');
});
it('[rv-focus] focus() focuses the heading, which is not a tab stop, and nothing moves focus on creation', () => {
  const { root, fixture } = page(`<hw-results-view #view ${texts} /><button (click)="view.focus()">Focus</button>`); expect(document.activeElement).toBe(document.body);
  root.querySelector('button')!.click(); fixture.detectChanges(); expect(document.activeElement).toBe(parts(root).heading); expect(parts(root).heading.tabIndex).toBe(-1);
});
it('[rv-text] renders nothing for missing text and reports each once', () => {
  const warnings = missingTextWarnings();
  const { root, update } = page('<hw-results-view title="" /><hw-results-view title="" status="loading" /><hw-results-view title="" status="empty" /><hw-results-view title="" status="error" (retried)="noop()" /><hw-results-view title="" hasMore (moreRequested)="noop()" />', { noop: () => {} }); update();
  expect(root.querySelectorAll('h2, h3')).toHaveLength(0); expect([...root.querySelectorAll('section')].map(node => node.hasAttribute('aria-labelledby'))).toEqual([false, false, false, false, false]); expect(root.textContent).toBe('');
  expect(warnings.map(message => /requires "([^"]+)"/.exec(message)![1]).sort()).toEqual(['emptyTitle', 'errorMessage', 'loadMoreLabel', 'loadingMessage', 'resultsMessage', 'retryLabel', 'title']);
});
it('[rv-rtl] shows Arabic text as given and writes no direction', () => {
  const { root } = page('<div dir="rtl"><hw-results-view title="الطلبات" resultsMessage="٢٤ طلبًا" sortLabel="الترتيب" [sortOptions]="sorts" /></div>', { sorts: [{ value: 'new', label: 'الأحدث' }] }); const { heading, status, select } = parts(root);
  expect(heading.textContent).toBe('الطلبات'); expect(status.textContent).toBe('٢٤ طلبًا'); expect(root.querySelector('label')!.textContent).toBe('الترتيب'); expect(select('sort').textContent).toBe('الأحدث'); expect(root.querySelectorAll('[dir]')).toHaveLength(1);
});
