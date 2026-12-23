// The four adapters show the same row of pages, so their tests share these checks. Each test file mounts its own adapter.
import { afterEach, expect, it, vi } from 'vitest';
import { giveBox, giveWindow, stubObservers, watched } from './layout.js';

export interface PaginationGiven {
  page?: number; totalPages?: number; hasNextPage?: boolean; siblingCount?: number; disabled?: boolean; hideOnSinglePage?: boolean; showArrowLabels?: boolean;
  getPageHref?: string | ((page: number) => string); getStatusLabel?: string | ((page: number, total: number | undefined) => string); display?: 'responsive' | 'compact';
}
export interface MountedPagination {
  root: HTMLElement;
  /** The pages that the component reported. */
  changed: number[];
  /** What the application gives next, for example because its router shows another page. */
  update(next: PaginationGiven): Promise<void>;
  /** Runs `step` and lets the adapter show what came of it. */
  run(step: () => void): Promise<void>;
  /** Takes the component away. */
  end(): void;
}
export const paginationTexts = { label: 'Results pages', previousLabel: 'Previous page', nextLabel: 'Next page', getPageLabel: 'Page {page}', getGapLabel: 'Pages {start} to {end}', jumpLabel: 'Page number', goLabel: 'Go' };
const address = (page: number) => `?page=${page}`, links = { getPageHref: address };
const status = (page: number, total: number | undefined) => total === undefined ? `Page ${page}` : `Page ${page} of ${total}`;

const nameOf = (node: Element) => node.getAttribute('aria-label') ?? node.textContent!.trim();
/** A control in words: what it is, its name, its address, and its state. */
const control = (node: Element) => [node.localName === 'a' ? 'link' : node.localName, nameOf(node), node.getAttribute('href'), node.getAttribute('rel'), node.getAttribute('aria-current') === 'page' && 'current', node.getAttribute('aria-disabled') === 'true' && 'off', (node as HTMLButtonElement).disabled && 'disabled'].filter(Boolean).join(' ');
/** The row in words. The vanilla markup keeps its pages in a container, whose content stands in its place here. */
export function readPages(root: HTMLElement): string[] {
  return [...root.children].flatMap(node => node.matches('.hw-pagination-items') ? [...node.children] : [node]).map(node => node.localName === 'details' ? `gap ${nameOf(node.querySelector('summary')!)}`
    : node.matches('.hw-pagination-status') ? `status ${node.textContent}` : node.matches('.hw-pagination-ellipsis') ? `dots ${node.getAttribute('aria-hidden')}` : control(node));
}
const find = (root: HTMLElement, selector: string) => { const found = root.querySelector<HTMLElement>(selector); if (!found) throw new Error(`no ${selector}`); return found; };
const linkState = (node: HTMLElement) => [node.getAttribute('href'), node.getAttribute('rel'), node.getAttribute('role'), node.getAttribute('aria-disabled'), node.getAttribute('tabindex')];

/** The checks of what a row of pages does in every adapter. */
export function testPagination(mount: (given: PaginationGiven) => Promise<MountedPagination>): void {
  /** The addresses that a click opens. It stops the browser from going there, as a router does. */
  let followed: (string | null)[] = [];
  const router = (event: Event) => { const link = (event.target as Element).closest('a[href]'); if (link && !event.defaultPrevented) { event.preventDefault(); followed.push(link.getAttribute('href')); } };
  const follow = () => { followed = []; document.addEventListener('click', router); };
  afterEach(() => { document.removeEventListener('click', router); vi.unstubAllGlobals(); });

  it('[pagination-links] pages, hidden pages and arrows are links, and the component neither keeps nor reports a page', async () => {
    follow(); const { root, run, changed } = await mount({ ...links, page: 10, totalPages: 20 });
    expect(readPages(root)).toEqual(['link Previous page ?page=9 prev', 'link Page 1 ?page=1', 'gap Pages 2 to 8', 'link Page 9 ?page=9', 'link Page 10 ?page=10 current', 'link Page 11 ?page=11', 'gap Pages 12 to 19', 'link Page 20 ?page=20', 'link Next page ?page=11 next']);
    expect([...find(root, '.hw-pagination-menu').children].map(control)).toEqual([2, 3, 4, 5, 6, 7, 8].map(page => `link Page ${page} ?page=${page}`)); expect(root.querySelector('button')).toBeNull();
    await run(() => find(root, '[data-hw-page="11"]').click()); await run(() => find(root, '[data-hw-next]').click()); await run(() => find(root, '[data-hw-previous]').click());
    expect(followed).toEqual(['?page=11', '?page=11', '?page=9']); expect(changed).toEqual([]); expect(control(find(root, '[aria-current]'))).toBe('link Page 10 ?page=10 current');
    expect(readPages((await mount({ page: 1, totalPages: 2, getPageHref: '/results/{page}' })).root)).toEqual(['link Previous page off', 'link Page 1 /results/1 current', 'link Page 2 /results/2', 'link Next page /results/2 next']);
  });

  it('[pagination-links] the arrow at the last page is the same link without an address, and keeps the focus', async () => {
    follow(); const { root, update, run } = await mount({ ...links, page: 19, totalPages: 20 }), next = find(root, '[data-hw-next]'); next.focus();
    await update({ page: 20 }); expect(find(root, '[data-hw-next]')).toBe(next); expect(document.activeElement).toBe(next); expect(linkState(next)).toEqual([null, null, 'link', 'true', '0']); await run(() => next.click()); expect(followed).toEqual([]);
    await update({ page: 19 }); expect(linkState(next)).toEqual(['?page=20', 'next', null, null, null]);
  });

  it('[pagination-links] a pagination that is off has no address, and one in a fieldset that is off keeps its links', async () => {
    const { root, update } = await mount({ ...links, page: 10, totalPages: 20 }), fieldset = document.createElement('fieldset'); await update({ disabled: true });
    expect(readPages(root)).toEqual(['link Previous page off', 'link Page 1 off', 'dots true', 'link Page 9 off', 'link Page 10 current off', 'link Page 11 off', 'dots true', 'link Page 20 off', 'link Next page off']);
    for (const link of root.querySelectorAll('a')) expect(linkState(link)).toEqual([null, null, 'link', 'true', '0']); expect(root.dataset.disabled).toBe('true'); await update({ disabled: false }); expect(root.hasAttribute('data-disabled')).toBe(false); expect(readPages(root)[0]).toBe('link Previous page ?page=9 prev');
    fieldset.disabled = true; document.body.append(fieldset); const inside = await mount({ ...links, page: 1, totalPages: 2 }); fieldset.append([...document.body.children].find(child => child.contains(inside.root))!); await inside.update({ page: 2 });
    expect(readPages(inside.root)).toEqual(['link Previous page ?page=1 prev', 'link Page 1 ?page=1', 'link Page 2 ?page=2 current', 'link Next page off']);
  });

  it('[pagination-links] a page chosen in a gap takes the focus when it shows, unless it opened elsewhere or the focus has moved on', async () => {
    follow(); const { root, update, run } = await mount({ ...links, page: 10, totalPages: 20 }), current = () => find(root, '[aria-current="page"]');
    const choose = async (page: number, init: MouseEventInit = {}) => { const details = find(root, 'details') as HTMLDetailsElement, link = find(details, `[data-hw-page="${page}"]`); details.open = true; link.focus(); await run(() => link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }))); };
    await choose(5); await update({ page: 5 }); expect(document.activeElement).toBe(current()); expect(nameOf(current())).toBe('Page 5'); expect(root.querySelector('details[open]')).toBeNull();
    await update({ page: 10 }); await choose(6, { ctrlKey: true }); (document.activeElement as HTMLElement).blur(); await update({ page: 6 }); expect(document.activeElement).toBe(document.body);
    const heading = document.createElement('h1'); heading.tabIndex = -1; document.body.append(heading); await update({ page: 10 }); await choose(7); heading.focus(); await update({ page: 7 }); expect(document.activeElement).toBe(heading);
  });

  it('[pagination-links] in a long gap "Go" is a link to the page in the field, and Enter follows it', async () => {
    follow(); const { root, run, changed } = await mount({ ...links, page: 5000, totalPages: 10000 }), field = find(root, '[data-hw-jump-input]') as HTMLInputElement, go = find(field.closest('.hw-pagination-jump')!, '[data-hw-jump-submit]');
    const type = (value: string) => run(() => { field.value = value; field.dispatchEvent(new Event('input', { bubbles: true })); }); expect(control(go)).toBe('link Go ?page=2');
    await type('150'); expect(linkState(go)).toEqual(['?page=150', null, null, null, null]); await type('4999'); expect(linkState(go)).toEqual([null, null, 'link', 'true', '0']); expect(field.hasAttribute('aria-invalid')).toBe(false);
    await run(() => go.click()); expect(followed).toEqual([]); expect(field.getAttribute('aria-invalid')).toBe('true'); await type('150'); expect(field.hasAttribute('aria-invalid')).toBe(false);
    await run(() => field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))); expect(followed).toEqual(['?page=150']);
    // A browser that restores a form sends no event for the value.
    field.value = '200'; await run(() => go.click()); expect(followed).toEqual(['?page=150', '?page=200']); expect(changed).toEqual([]);
  });

  it('[pagination-compact] the status stands after the first arrow, says where the reader is and is no live region', async () => {
    const { root, update } = await mount({ page: 2, totalPages: 12, getStatusLabel: status }); expect(readPages(root).slice(0, 3)).toEqual(['button Previous page', 'status Page 2 of 12', 'button Page 1']); expect(root.dataset.display).toBe('responsive');
    expect(root.querySelector('[role="status"], [aria-live], output')).toBeNull(); await update({ page: 3 }); expect(readPages(root)[1]).toBe('status Page 3 of 12');
    const compact = await mount({ page: 2, totalPages: 12, getStatusLabel: '{page} / {total}', display: 'compact' }); expect([compact.root.dataset.display, readPages(compact.root)[1]]).toEqual(['compact', 'status 2 / 12']);
    const plain = await mount({ page: 2, totalPages: 12, display: 'compact' }); expect(plain.root.hasAttribute('data-display')).toBe(false); expect(plain.root.querySelector('.hw-pagination-status')).toBeNull();
  });

  it('[pagination-unknown-total] the pages up to the current one show, dots stand for what follows, and next leads one further', async () => {
    const { root, update, run, changed } = await mount({ page: 8, hasNextPage: true, getStatusLabel: status });
    expect(readPages(root)).toEqual(['button Previous page', 'status Page 8', 'button Page 1', 'gap Pages 2 to 3', 'button Page 4', 'button Page 5', 'button Page 6', 'button Page 7', 'button Page 8 current', 'dots true', 'button Next page']);
    await run(() => find(root, '[data-hw-next]').click()); expect(changed).toEqual([9]);
    await update({ page: 9, hasNextPage: false }); expect(readPages(root).slice(-2)).toEqual(['button Page 9 current', 'button Next page off']); await run(() => find(root, '[data-hw-next]').click()); expect(changed).toEqual([9]);
    expect(readPages((await mount({ ...links, page: 1, hasNextPage: true })).root)).toEqual(['link Previous page off', 'link Page 1 ?page=1 current', 'dots true', 'link Next page ?page=2 next']);
    expect((await mount({ page: 1, hasNextPage: true, hideOnSinglePage: true })).root.hidden).toBe(false); expect((await mount({ page: 1, hasNextPage: false, hideOnSinglePage: true })).root.hidden).toBe(true);
  });

  it('[pagination-arrow-text] the words beside an arrow are its name', async () => {
    const arrows = ({ root }: MountedPagination) => ['previous', 'next'].map(side => { const arrow = find(root, `[data-hw-${side}]`); return [arrow.getAttribute('aria-label'), arrow.querySelector(':scope > .hw-pagination-arrow-label')?.textContent, arrow.textContent!.trim()]; });
    for (const given of [{}, links]) {
      expect(arrows(await mount({ ...given, page: 2, totalPages: 3, showArrowLabels: true }))).toEqual([[null, 'Previous page', 'Previous page'], [null, 'Next page', 'Next page']]);
      expect(arrows(await mount({ ...given, page: 2, totalPages: 3 }))).toEqual([['Previous page', undefined, ''], ['Next page', undefined, '']]);
    }
  });

  it('[look-n17] a menu opens above its dots where the window has no room below them, moves until all of it shows, and leaves nothing behind', async () => {
    stubObservers(); giveWindow(400, 300); const { root, run, end } = await mount({ page: 10, totalPages: 20 }), gaps = [...root.querySelectorAll('details')], [first, second] = gaps as [HTMLDetailsElement, HTMLDetailsElement], menuOf = (gap: HTMLElement) => find(gap, '.hw-pagination-menu');
    for (const gap of gaps) { giveBox(find(gap, 'summary'), { left: 50, top: 250, width: 40, height: 40 }); giveBox(menuOf(gap), { left: 0, top: 0, width: 200, height: 200 }); }
    const show = async (gap: HTMLDetailsElement, open: boolean) => { gap.open = open; await new Promise<void>(done => { setTimeout(done, 10); }); await run(() => {}); }, places = () => gaps.map(gap => [gap.open, menuOf(gap).dataset.side, menuOf(gap).style.getPropertyValue('--hw-panel-x')]);
    await show(first, true); expect(places()).toEqual([[true, 'top', '8px'], [false, undefined, '']]); await show(second, true); expect(places()).toEqual([[false, undefined, ''], [true, 'top', '8px']]); expect(menuOf(first).hasAttribute('style')).toBe(false);
    await show(second, false); expect(watched()).toBe(0); await show(first, true); expect(watched()).toBeGreaterThan(0); end(); expect(watched()).toBe(0);
  });

  it('[look-n17] "Go" is a secondary button, as a button and as a link', async () => {
    for (const given of [{}, links]) { const { root } = await mount({ ...given, page: 5000, totalPages: 10000 }), go = find(root, '[data-hw-jump-submit]'); expect([go.className, go.dataset.variant, go.textContent!.trim()]).toEqual(['hw-button', 'secondary', 'Go']); }
  });
}
