import { createCleanup } from './cleanup.js';
import { placePanel } from './panel.js';
import { warnInDevelopment } from './text.js';

export type PaginationItem = number | {start: number; end: number};

export function normalizePaginationTotal(total: number): number {
  return Number.isFinite(total) ? Math.max(1, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(total))) : 1;
}
export function normalizePaginationPage(page: number, total: number): number {
  return Number.isFinite(page) ? Math.max(1, Math.min(normalizePaginationTotal(total), Math.floor(page))) : 1;
}

/** Bounded page windows; gap ranges retain every omitted destination. */
export function getPaginationItems(page: number, totalPages: number, siblingCount = 1): PaginationItem[] {
  const total = normalizePaginationTotal(totalPages), current = normalizePaginationPage(page, total);
  const radius = Number.isFinite(siblingCount) ? Math.max(0, Math.min(5, Math.floor(siblingCount))) : 1;
  const edgeCount = radius * 2 + 3;
  const start = current <= radius + 2 ? 1 : current >= total - radius - 1 ? Math.max(1, total - edgeCount + 1) : current - radius;
  const end = current <= radius + 2 ? Math.min(total, edgeCount) : current >= total - radius - 1 ? total : current + radius;
  const pages = [...new Set([1, ...Array.from({length: end - start + 1}, (_, index) => start + index), total])].sort((a,b)=>a-b);
  return pages.flatMap<PaginationItem>((value,index)=>{
    const previous=pages[index-1];
    if(previous === undefined || value === previous+1) return [value];
    if(value === previous+2) return [previous+1,value];
    return [{start:previous+1,end:value-1},value];
  });
}

/** What a pagination shows, in every adapter. */
export interface PaginationView {
  /** The number of pages; undefined while the application does not know it. */
  total: number | undefined;
  current: number;
  /** The last page that can be asked for. */
  last: number;
  items: PaginationItem[];
  /** Whether pages follow whose number is not known. */
  more: boolean;
}
/** Without `totalPages` the pages up to the current one are known, and `hasNextPage` tells whether another one follows. */
export function getPaginationView(component: string, page: number, totalPages: number | null | undefined, hasNextPage: boolean | null | undefined, siblingCount?: number): PaginationView {
  const known = totalPages != null || hasNextPage == null;
  if (known && totalPages == null) warnInDevelopment(`${component}\u0000totalPages`, `Hawiyah: ${component} needs "totalPages", or "hasNextPage" while the number of pages is not known. It shows one page.`);
  const total = known ? normalizePaginationTotal(totalPages ?? 1) : undefined, current = normalizePaginationPage(page, total ?? Number.MAX_SAFE_INTEGER);
  return { total, current, last: total ?? current + (hasNextPage ? 1 : 0), items: getPaginationItems(current, total ?? current, siblingCount), more: total === undefined && !!hasNextPage };
}

/** The page in the field of a long gap, or undefined while the text is not a page of that gap. */
export function getPaginationJump(text: string, { start, end }: { start: number; end: number }): number | undefined {
  const page = Number(text);
  return Number.isInteger(page) && page >= start && page <= end ? page : undefined;
}

/** Whether a click on a link opens the page here: Ctrl, Cmd, Shift and the middle button open it elsewhere. */
export function isPlainClick(event: { button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }): boolean {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

/** After a page from a gap has come, its number takes the focus that the closed gap lost. A focus that the reader or the
 * router has put elsewhere stays there. */
export function focusCurrentPage(root: HTMLElement): void {
  const active = root.ownerDocument.activeElement;
  if (!active || active === root.ownerDocument.body || root.contains(active)) root.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
}

/** Keeps the open menu of a gap inside the window: above its dots where there is no room below them, and moved along the row
 * until all of it shows. It listens on the row; the returned function stops it. */
export function placeGapMenus(root: HTMLElement): () => void {
  const scope = createCleanup(); let shown: HTMLDetailsElement | undefined, stop: (() => void) | undefined;
  const end = () => { stop?.(); shown = stop = undefined; };
  scope.listen(root, 'toggle', ({ target }) => {
    const gap = target as HTMLDetailsElement; if (!gap.matches('.hw-pagination-gap') || !gap.open && gap !== shown) return;
    end(); if (!gap.open) return;
    const placement = createCleanup(), menu = gap.querySelector<HTMLElement>('.hw-pagination-menu'), dots = gap.querySelector('summary'); if (!menu || !dots) return;
    placement.add(placePanel(menu, dots, { placement: 'bottom', align: 'center', gap: 4 }));
    // A page chosen in the gap can take the gap away before it tells that it has closed.
    const Observer = root.ownerDocument.defaultView?.MutationObserver;
    if (Observer) { const pages = new Observer(() => { if (!root.contains(gap)) end(); }); pages.observe(root, { childList: true, subtree: true }); placement.add(() => pages.disconnect()); }
    shown = gap; stop = placement.destroy;
  }, { capture: true });
  scope.add(end); return scope.destroy;
}
