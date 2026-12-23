// What does not fit into a row or a scrolling area: which edges hide something, which entries of a row belong into a menu,
// and how to bring one entry back into view.
import { getView } from './browser-view.js';
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { getDirection } from './direction.js';
import { createFrameTask } from './frame-task.js';

/** The edges of a scrolling area behind which content is hidden, in the direction of the text. */
export type OverflowEdges = 'none' | 'start' | 'end' | 'both';
export interface OverflowOptions {
  /** `inline` for an area that scrolls sideways, `block` for one that scrolls up and down. Default `inline`. */
  axis?: 'inline' | 'block';
  /** The edges that hide something: at once, then whenever they change. */
  onChange?: (overflow: OverflowEdges) => void;
}
export interface OverflowObserver { refresh(): void; destroy(): void }

const VISIBLE_SIZE = '--hw-table-visible-size';
const HEADER_SIZE = '--hw-table-header-size';

const inert: OverflowObserver = { refresh() {}, destroy() {} };

/** Runs `onChange` when the element or one of its children has another size, and when its children or what `mutations` names
 * have changed. Returns what ends it. */
export function watchContent(element: HTMLElement, onChange: () => void, mutations?: MutationObserverInit): () => void {
  const view = getView(element); if (!view) return () => {};
  const sizes = view.ResizeObserver ? new view.ResizeObserver(onChange) : undefined;
  const observe = () => { for (const part of [element, ...Array.from(element.children)]) sizes?.observe(part); };
  const content = view.MutationObserver ? new view.MutationObserver(records => {
    if (records.some(({ type, target }) => type === 'childList' && target === element)) { sizes?.disconnect(); observe(); }
    onChange();
  }) : undefined;
  observe(); content?.observe(element, { childList: true, ...mutations });
  return () => { sizes?.disconnect(); content?.disconnect(); };
}

/**
 * Watches a scrolling area and says which of its edges hide something. The adapters write the answer as `data-overflow` and
 * keep the tab stop of the area while it is needed. For a table that scrolls sideways it also writes two lengths on the
 * element: `--hw-table-visible-size`, the width of the visible part, and `--hw-table-header-size`, the height of the table
 * header. Nothing is reported while the element has no box. `refresh()` measures again in the next frame, `destroy()` ends
 * it and removes both lengths.
 */
export function observeOverflow(element: HTMLElement, { axis = 'inline', onChange }: OverflowOptions = {}): OverflowObserver {
  const view = getView(element); if (!view) return inert;
  let last: OverflowEdges | undefined; let destroyed = false;
  const measure = () => {
    const { clientWidth, clientHeight, scrollWidth, scrollHeight, scrollLeft, scrollTop } = element;
    if (!clientWidth || !clientHeight) return;
    if (axis === 'inline') {
      const header = element.querySelector<HTMLElement>('table > thead');
      writeProperty(element, VISIBLE_SIZE, pixels(clientWidth));
      if (header) writeProperty(element, HEADER_SIZE, pixels(header.getBoundingClientRect().height)); else removeProperties(element, HEADER_SIZE);
    }
    // From the edge at which the text starts, so the position is negative in right-to-left text. Rounding can cost a pixel.
    const position = Math.abs(axis === 'inline' ? scrollLeft : scrollTop); const range = axis === 'inline' ? scrollWidth - clientWidth : scrollHeight - clientHeight;
    const start = range > 1 && position > 1; const end = range > 1 && position < range - 1;
    const edges = start && end ? 'both' : start ? 'start' : end ? 'end' : 'none';
    if (edges !== last) { last = edges; onChange?.(edges); }
  };
  const task = createFrameTask(view, measure); const stopWatching = watchContent(element, task.request);
  element.addEventListener('scroll', task.request, { passive: true });
  measure();
  return {
    refresh() { if (!destroyed) task.request(); },
    destroy() {
      if (destroyed) return;
      destroyed = true; task.cancel(); stopWatching();
      element.removeEventListener('scroll', task.request); removeProperties(element, VISIBLE_SIZE, HEADER_SIZE);
    },
  };
}

export interface ItemOverflowObserver extends OverflowObserver {
  /** The positions of the entries to hide, in the order of the row. */
  readonly hidden: readonly number[];
}
export interface ItemWidth {
  width: number;
  /** `never` keeps the entry in the row, `always` puts it into the menu at every width. */
  overflow?: 'never' | 'always';
}

/**
 * The positions of the entries that do not fit into `width`. The row stays whole while everything fits. Otherwise `reserve`
 * pixels are kept free for the button that holds the hidden entries, and a later entry may stay when it fits into the rest.
 * The first entry is never hidden, so the row is never empty. A width without a value counts as 0.
 */
export function getItemOverflow(items: readonly ItemWidth[], width: number, reserve: number, gap = 0): number[] {
  const always = items.flatMap(({ overflow }, index) => overflow === 'always' ? [index] : []);
  if (!Number.isFinite(width) || width <= 0) return always;
  const sizes = items.map(item => Number.isFinite(item.width) ? Math.max(0, item.width) : 0);
  const row = items.flatMap(({ overflow }, index) => overflow === 'always' ? [] : [index]);
  const total = (indices: readonly number[]) => indices.reduce((sum, index) => sum + sizes[index]!, 0) + gap * Math.max(0, indices.length - 1);
  // Entries that share the space add up to the exact width of the row, while a browser can round one of the two.
  const free = (always.length ? width - reserve : width) + 1;
  if (total(row) <= free) return always;
  const kept = new Set(row.filter((index, position) => position === 0 || items[index]!.overflow === 'never'));
  for (const index of row) if (!kept.has(index) && total([...kept, index]) <= width - reserve + 1) kept.add(index);
  return items.flatMap((_, index) => kept.has(index) ? [] : [index]);
}

/**
 * Watches a row of entries and says which of them do not fit: the tabs, the links or the buttons that a menu at the end of
 * the row then holds. `list` is the element whose width counts, `items` returns the entries in their order, and `reserve` is
 * the width of the button of that menu with its gap. The answer comes at once, then when the width, an entry, a label or a
 * font has changed it, and stands in `hidden`. An entry with `data-hw-overflow="never"` keeps its place, one with
 * `data-hw-overflow="always"` is in the menu at every width.
 *
 * The adapter hides the entries, moves the focus and draws the button. The entries are measured as they stand, so the
 * stylesheet must not let them shrink. One that is hidden without a box (`display: none`) counts with its last width.
 */
export function observeItemOverflow(list: HTMLElement, items: () => readonly HTMLElement[], reserve: number | (() => number), onChange?: (hidden: readonly number[]) => void): ItemOverflowObserver {
  const view = getView(list); if (!view) return { ...inert, hidden: [] };
  const document = list.ownerDocument;
  const widths = new WeakMap<Element, number>(); let observed: readonly HTMLElement[] = [];
  let hidden: readonly number[] = []; let known = false; let destroyed = false;
  const amount = (value: string) => Number.parseFloat(value) || 0;
  const widthOf = (item: HTMLElement): number => {
    const { width } = item.getBoundingClientRect(); if (!width) return widths.get(item) ?? 0;
    const { marginInlineStart, marginInlineEnd } = view.getComputedStyle(item); const outer = width + amount(marginInlineStart) + amount(marginInlineEnd);
    widths.set(item, outer); return outer;
  };
  const measure = () => {
    const entries = items();
    for (const item of observed) if (!entries.includes(item)) sizes?.unobserve(item);
    for (const item of entries) if (!observed.includes(item)) sizes?.observe(item);
    observed = [...entries];
    // The entries stand in the list or in an element inside of it, which can have a space of its own around them.
    const row = entries[0]?.parentElement ?? list; let { width } = list.getBoundingClientRect();
    for (const box of new Set([list, row])) {
      const css = view.getComputedStyle(box);
      width -= amount(css.paddingInlineStart) + amount(css.paddingInlineEnd) + amount(css.borderInlineStartWidth) + amount(css.borderInlineEndWidth);
    }
    if (width <= 0) return;
    const gap = amount(view.getComputedStyle(row).columnGap);
    const next = getItemOverflow(entries.map(item => {
      const overflow = item.getAttribute('data-hw-overflow');
      return { width: widthOf(item), overflow: overflow === 'never' || overflow === 'always' ? overflow : undefined };
    }), width, typeof reserve === 'function' ? reserve() : reserve, gap);
    if (known && next.join() === hidden.join()) return;
    known = true; hidden = next; onChange?.(next);
  };
  const task = createFrameTask(view, measure);
  const sizes = view.ResizeObserver ? new view.ResizeObserver(task.request) : undefined;
  // A label can change its width without a change of the row.
  const labels = view.MutationObserver ? new view.MutationObserver(task.request) : undefined;
  sizes?.observe(list); labels?.observe(list, { childList: true, characterData: true, subtree: true });
  const { fonts } = document; fonts?.addEventListener('loadingdone', task.request);
  const destroy = () => {
    if (destroyed) return;
    destroyed = true; task.cancel(); sizes?.disconnect(); labels?.disconnect(); fonts?.removeEventListener('loadingdone', task.request);
  };
  // The caller cannot end what it never got, so a mistake in its first answer ends it here.
  try { measure(); } catch (error) { destroy(); throw error; }
  return { get hidden() { return hidden; }, refresh() { if (!destroyed) task.request(); }, destroy };
}

/** Moves the content of a scrolling area to a position: at once, also when a stylesheet asks for smooth scrolling. */
export function scrollInside(area: Element, position: { left?: number; top?: number }, smooth = false): void {
  if (typeof area.scrollTo === 'function') { area.scrollTo({ ...position, behavior: smooth ? 'smooth' : 'instant' }); return; }
  if (position.left !== undefined) area.scrollLeft = position.left;
  if (position.top !== undefined) area.scrollTop = position.top;
}

/**
 * Brings `item` into view inside a row that scrolls sideways, in both directions of text. It changes only the scroll
 * position of `container`, never the page and never the focus, and leaves about 2rem of the neighbour in view, which shows
 * that the row goes on. It jumps, unless `smooth` is given and the reader has not asked for less motion.
 */
export function revealInline(container: HTMLElement, item: HTMLElement, { smooth = false }: { smooth?: boolean } = {}): void {
  const view = getView(container); if (!view || container.scrollWidth <= container.clientWidth + 1) return;
  const { ownerDocument: document, clientLeft, clientWidth } = container;
  const outer = container.getBoundingClientRect(); const inner = item.getBoundingClientRect(); if (!inner.width) return;
  const left = outer.left + clientLeft; const right = left + clientWidth; const spare = clientWidth - inner.width;
  const cue = Math.min(2 * (Number.parseFloat(view.getComputedStyle(document.documentElement).fontSize) || 16), Math.max(0, spare / 2));
  const toLeft = inner.left - cue - left; const toRight = inner.right + cue - right;
  // An entry wider than the row shows the edge at which its text starts. At either end of the row the browser stops the
  // movement, and there is no neighbour to show.
  const distance = spare < 0 ? (getDirection(container) === 'rtl' ? toRight : toLeft) : toLeft < 0 ? toLeft : Math.max(0, toRight);
  if (Math.abs(distance) < 1) return;
  const reduced = view.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  scrollInside(container, { left: container.scrollLeft + distance }, smooth && !reduced);
}
