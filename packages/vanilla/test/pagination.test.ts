import { afterEach, expect, it, vi } from 'vitest';
import { createPagination } from '../src/index.js';
import type { PaginationOptions } from '../src/index.js';
import { paginationTexts, readPages, testPagination } from '../../core/test/fixtures/pagination.js';

const ends: Array<() => void> = [];
afterEach(() => { for (const end of ends.splice(0)) end(); document.body.replaceChildren(); vi.restoreAllMocks(); });

const { label, previousLabel, nextLabel, ...generated } = paginationTexts;
/** The markup an author writes: a named nav, the arrows, and the place of the pages between them. */
function authored({ link = false, words = false, attributes = '', content = '' } = {}) {
  const arrow = (side: string, name: string) => { const tag = link ? 'a' : 'button'; return `<${tag} class="hw-button hw-pagination-arrow" data-variant="ghost"${link ? '' : ' type="button"'} data-hw-${side} data-hw-page="${side}"${words ? '' : ` aria-label="${name}"`}>${words ? `<span class="hw-pagination-arrow-label">${name}</span>` : ''}</${tag}>`; };
  return `<nav class="hw-pagination" data-hw="pagination" aria-label="${label}"${attributes}>${arrow('previous', previousLabel)}<div class="hw-pagination-items" data-hw-pagination-items>${content}</div>${arrow('next', nextLabel)}</nav>`;
}
function setup(source: string, options: PaginationOptions = {}) {
  const holder = document.createElement('div'); holder.innerHTML = source; document.body.append(holder); const root = holder.querySelector<HTMLElement>('.hw-pagination')!, before = root.outerHTML, controller = createPagination(root, options); ends.push(controller.destroy); return { root, controller, before };
}

testPagination(async ({ showArrowLabels, disabled, ...options }) => {
  const changed: number[] = [], { root, controller } = setup(authored({ link: !!options.getPageHref, words: showArrowLabels }), { ...generated, ...options, disabled, onPageChange: page => changed.push(page) }), settled = () => new Promise<void>(done => { setTimeout(done); });
  return { root, changed, end: controller.destroy, run: async step => { step(); await settled(); }, update: async next => {
    if (next.disabled !== undefined) root.setAttribute('aria-disabled', String(next.disabled)); if (next.hasNextPage !== undefined) root.dataset.hwHasNext = String(next.hasNextPage);
    if (next.page !== undefined) controller.select(next.page); await settled();
  } };
});

it('[pagination-links] everything can be written in the markup, and destroy gives the markup back', () => {
  const attributes = ` data-hw-total="20" data-hw-current="10" data-hw-page-href="?page={page}" data-hw-page-label="Page {page}" data-hw-gap-label="Pages {start} to {end}" data-hw-jump-label="Page number" data-hw-go-label="Go" data-hw-status-label="Page {page} of {total}" data-display="compact"`;
  const served = authored({ link: true, words: true, attributes, content: '<a class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="10" href="?page=10" aria-current="page">10</a>' }).replace('data-hw-page="next"', 'data-hw-page="next" href="?page=11" rel="next"');
  const { root, controller, before } = setup(served); expect(root.dataset.display).toBe('compact');
  expect(readPages(root)).toEqual(['link Previous page ?page=9 prev', 'status Page 10 of 20', 'link Page 1 ?page=1', 'gap Pages 2 to 8', 'link Page 9 ?page=9', 'link Page 10 ?page=10 current', 'link Page 11 ?page=11', 'gap Pages 12 to 19', 'link Page 20 ?page=20', 'link Next page ?page=11 next']);
  controller.select(20); expect(readPages(root).at(-1)).toBe('link Next page off'); controller.destroy(); expect(root.outerHTML).toBe(before);
});

it('[pagination-compact] a status that the author wrote is used and given back', () => {
  const served = authored({ attributes: ' data-hw-total="3" data-hw-status-label="{page} / {total}"' }).replace('<div class="hw-pagination-items"', '<span class="hw-pagination-status">1 / 3</span><div class="hw-pagination-items"');
  const { root, controller, before } = setup(served, generated); expect(root.querySelectorAll('.hw-pagination-status')).toHaveLength(1); controller.select(2); expect(readPages(root)[1]).toBe('status 2 / 3'); controller.destroy(); expect(root.outerHTML).toBe(before);
});

it('[pagination-unknown-total] data-hw-has-next says whether a page follows, and the focus stays on the page that has it', async () => {
  const { root, controller } = setup(authored({ attributes: ' data-hw-has-next' }), generated); expect(readPages(root)).toEqual(['button Previous page off', 'button Page 1 current', 'dots true', 'button Next page']);
  controller.select(3); expect(controller.page).toBe(3); root.querySelector<HTMLElement>('[data-hw-page="2"]')!.focus(); root.dataset.hwHasNext = 'false'; await new Promise<void>(done => { setTimeout(done); });
  expect(readPages(root)).toEqual(['button Previous page', 'button Page 1', 'button Page 2', 'button Page 3 current', 'button Next page off']); expect(document.activeElement).toBe(root.querySelector('[data-hw-page="2"]'));
  controller.destroy(); expect(root.dataset.hwHasNext).toBe('');
});
