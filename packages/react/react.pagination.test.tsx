import { act } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { Pagination } from './src/index.js';
import type { PaginationProps } from './src/index.js';
import { paginationTexts, readPages, testPagination } from '../core/test/fixtures/pagination.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: Root[] = [];
afterEach(() => { for (const root of roots.splice(0)) act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });

testPagination(async given => {
  const container = document.createElement('div'), root = createRoot(container), changed: number[] = []; document.body.append(container); roots.push(root); let props = given;
  const draw = () => act(() => root.render(<Pagination {...paginationTexts} {...{ ...props, onPageChange: (page: number) => { changed.push(page); } } as PaginationProps} />)); draw();
  return { root: container.querySelector<HTMLElement>('.hw-pagination')!, changed, update: async next => { props = { ...props, ...next }; draw(); }, run: async step => { await act(async () => step()); }, end: () => act(() => root.unmount()) };
});

it('[pagination-ssr] renders every link on the server and hydrates without a mismatch', async () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {}), node = <Pagination {...paginationTexts} page={5000} totalPages={10000} getPageHref="?page={page}" getStatusLabel="Page {page} of {total}" showArrowLabels />;
  const container = document.createElement('div'); container.innerHTML = renderToString(node); document.body.append(container); const served = container.querySelector<HTMLElement>('.hw-pagination')!, before = readPages(served);
  expect(before).toEqual(['link Previous page ?page=4999 prev', 'status Page 5000 of 10000', 'link Page 1 ?page=1', 'gap Pages 2 to 4998', 'link Page 4999 ?page=4999', 'link Page 5000 ?page=5000 current', 'link Page 5001 ?page=5001', 'gap Pages 5002 to 9999', 'link Page 10000 ?page=10000', 'link Next page ?page=5001 next']);
  await act(async () => { roots.push(hydrateRoot(container, node)); }); expect(container.querySelector('.hw-pagination')).toBe(served); expect(readPages(served)).toEqual(before); expect(errors).not.toHaveBeenCalled();
});
