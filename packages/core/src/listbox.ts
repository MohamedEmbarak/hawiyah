import type { Direction, Orientation } from './direction.js';

const isEnabled = (item: { disabled?: boolean }) => !item.disabled;

/**
 * The index that an arrow key, Home or End leads to from `current`, or `current` for any other key. Items that
 * `isReachable` refuses are passed over: by default the disabled ones. A list whose unavailable items can be reached and
 * explained passes a test of its own, `() => true` for a menu, and then decides itself what a press does there.
 */
export function getNextEnabledIndex<T extends { disabled?: boolean }>(
  current: number,
  key: string,
  items: readonly T[],
  direction: Direction = 'ltr',
  orientation: Orientation = 'horizontal',
  wrap = true,
  isReachable: (item: T) => boolean = isEnabled,
): number {
  const count = items.length;
  if (!items.some(isReachable)) return -1;
  let delta: number;
  let start: number;
  if (key === 'Home') { delta = 1; start = -1; }
  else if (key === 'End') { delta = -1; start = count; }
  else {
    if (orientation === 'vertical') {
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return current;
      delta = key === 'ArrowDown' ? 1 : -1;
    } else {
      if (key !== 'ArrowRight' && key !== 'ArrowLeft') return current;
      delta = (key === 'ArrowRight' ? 1 : -1) * (direction === 'rtl' ? -1 : 1);
    }
    start = !Number.isInteger(current) || current < 0 || current >= count ? (delta === 1 ? -1 : count) : current;
  }
  for (let offset = 1; offset <= count; offset++) {
    const position = start + delta * offset;
    if (!wrap && (position < 0 || position >= count)) return current;
    const candidate = (position % count + count) % count;
    if (isReachable(items[candidate]!)) return candidate;
  }
  return -1;
}

/** Page Down and Page Up in a list whose options are the `items`. */
export type PageKey = 'PageDown' | 'PageUp';

/** Options moved by Page Down and Page Up where the list has no layout to measure. */
export const DEFAULT_LISTBOX_PAGE_SIZE = 10;

/**
 * Moves `current` by `pageSize` items towards the end (PageDown) or the start (PageUp), without
 * wrapping, onto the nearest enabled item at or before that point, else the nearest one past it.
 * Without a current item, PageDown counts from before the first item and PageUp from after the
 * last, as ArrowDown and ArrowUp do. Returns -1 when no item is enabled. `isReachable` is the test
 * of getNextEnabledIndex.
 */
export function getPageEnabledIndex<T extends { disabled?: boolean }>(
  current: number,
  key: PageKey,
  items: readonly T[],
  pageSize: number,
  isReachable: (item: T) => boolean = isEnabled,
): number {
  const count = items.length;
  if (!items.some(isReachable)) return -1;
  const delta = key === 'PageDown' ? 1 : -1;
  const step = Number.isFinite(pageSize) && pageSize >= 1 ? Math.floor(pageSize) : 1;
  const from = !Number.isInteger(current) || current < 0 || current >= count ? (delta === 1 ? -1 : count) : current;
  const target = Math.min(count - 1, Math.max(0, from + delta * step));
  // Back towards the current item first, so a move never goes further than one page.
  for (let index = target; index !== from; index -= delta) if (isReachable(items[index]!)) return index;
  for (let index = target + delta; index >= 0 && index < count; index += delta) if (isReachable(items[index]!)) return index;
  return from >= 0 && from < count ? from : -1;
}

/**
 * The number of options that one page of a scrolling list shows: the visible block size of
 * `list` over the block size of its first rendered `[role="option"]`, at least 1. Hidden
 * options are skipped. Without layout (a closed list, server rendering, a DOM without layout)
 * it returns `fallback`. Reads layout only; it changes nothing.
 */
export function getListboxPageSize(list: Element | null | undefined, fallback = DEFAULT_LISTBOX_PAGE_SIZE): number {
  const viewport = list?.clientHeight ?? 0;
  if (!list || !(viewport > 0)) return fallback;
  for (const option of list.querySelectorAll('[role="option"]')) {
    const row = option.getBoundingClientRect().height;
    if (row > 0) return Math.max(1, Math.floor(viewport / row));
  }
  return fallback;
}
