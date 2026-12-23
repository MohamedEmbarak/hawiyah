import { afterEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, shallowReactive } from 'vue';
import type { App } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { Pagination } from '../src/index.js';
import { paginationTexts, readPages, testPagination } from '../../core/test/fixtures/pagination.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });

testPagination(async given => {
  const container = document.createElement('div'), changed: number[] = [], props = shallowReactive({ ...given }); document.body.append(container);
  const app = createApp({ render: () => h(Pagination, { ...paginationTexts, ...props, 'onUpdate:page': (page: number) => { changed.push(page); } }) }); apps.push(app); app.mount(container);
  const settled = async () => { await nextTick(); await nextTick(); };
  return { root: container.querySelector<HTMLElement>('.hw-pagination')!, changed, update: async next => { Object.assign(props, next); await settled(); }, run: async step => { step(); await settled(); }, end: () => { apps.splice(apps.indexOf(app), 1); app.unmount(); } };
});

it('[pagination-ssr] renders every link on the server and hydrates without a mismatch', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  const make = () => createSSRApp({ render: () => h(Pagination, { ...paginationTexts, page: 5000, totalPages: 10000, getPageHref: '?page={page}', getStatusLabel: 'Page {page} of {total}', showArrowLabels: true }) });
  const container = document.createElement('div'); container.innerHTML = await renderToString(make()); document.body.append(container); const served = container.querySelector<HTMLElement>('.hw-pagination')!, before = readPages(served);
  expect(before).toEqual(['link Previous page ?page=4999 prev', 'status Page 5000 of 10000', 'link Page 1 ?page=1', 'gap Pages 2 to 4998', 'link Page 4999 ?page=4999', 'link Page 5000 ?page=5000 current', 'link Page 5001 ?page=5001', 'gap Pages 5002 to 9999', 'link Page 10000 ?page=10000', 'link Next page ?page=5001 next']);
  const app = make(); apps.push(app); app.mount(container); await nextTick(); expect(container.querySelector('.hw-pagination')).toBe(served); expect(readPages(served)).toEqual(before); expect([...warn.mock.calls, ...errors.mock.calls]).toEqual([]);
});
