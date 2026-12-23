import { getView } from './browser-view.js';
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { createFrameTask } from './frame-task.js';

const OFFSET = '--hw-floating-offset';
interface ReservedSpace {
  readonly bars: Set<{ readonly element: HTMLElement }>;
  /** What the root element held inline before the first bar. */
  before: string;
}
const records = new WeakMap<Document, ReservedSpace>();

/**
 * Keeps floating buttons, messages and the control that has the focus clear of a bar at the bottom of the window. While the
 * bar is registered its height is watched, and the largest height of all registered bars stands as `--hw-floating-offset` on
 * the root element. A bar that is not shown counts as 0. Call it when the bar is in the document and takes its place at the
 * bottom; the returned function releases the space.
 */
export function reserveBottomSpace(element: HTMLElement): () => void {
  const view = getView(element); if (!view) return () => {};
  const document = element.ownerDocument; const root = document.documentElement;
  let record = records.get(document);
  if (!record) records.set(document, record = { bars: new Set(), before: '' });
  const { bars } = record; const bar = { element }; const present = record;
  if (!bars.size) present.before = root.style.getPropertyValue(OFFSET);
  const write = () => writeProperty(root, OFFSET, pixels(Math.max(...[...bars].map(({ element: { isConnected }, element: node }) => isConnected ? node.getBoundingClientRect().height : 0))));
  bars.add(bar); write();
  // In the next frame: the page can change its size with the value, and the window reports an error when that happens while the
  // observers are told.
  const task = createFrameTask(view, write); const sizes = view.ResizeObserver ? new view.ResizeObserver(task.request) : undefined;
  // The border box, because the padding of a bar grows with the safe area of the screen when a phone is turned.
  sizes?.observe(element, { box: 'border-box' });
  return () => {
    if (!bars.delete(bar)) return;
    task.cancel(); sizes?.disconnect();
    if (bars.size) write(); else if (present.before) root.style.setProperty(OFFSET, present.before); else removeProperties(root, OFFSET);
  };
}

/** The same for a bar that the stylesheet keeps at the bottom only in some windows: elsewhere it stands in the page, covers
 * nothing and counts for nothing. */
export function reserveStickySpace(element: HTMLElement): () => void {
  const view = getView(element); if (!view) return () => {};
  let release: (() => void) | undefined;
  const update = () => {
    const placed = view.getComputedStyle(element).position === 'sticky';
    if (placed) release ??= reserveBottomSpace(element); else { release?.(); release = undefined; }
  };
  update(); view.addEventListener('resize', update);
  return () => { view.removeEventListener('resize', update); release?.(); release = undefined; };
}
