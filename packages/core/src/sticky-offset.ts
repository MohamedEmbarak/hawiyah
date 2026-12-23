import { getView } from './browser-view.js';
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { createFrameTask } from './frame-task.js';

const OFFSET = '--hw-sticky-offset';
/** The height that a stylesheet assumes until a bar is measured. It writes the value under both names, so that it can be told
 * from one that the application has set. */
const ASSUMED = '--_hw-sticky-offset';
interface TopSpace {
  readonly bars: Set<{ readonly element: HTMLElement }>;
  /** What stands inline on the root element because of the bars, empty without one. */
  written: string;
}
const records = new WeakMap<Document, TopSpace>();

/**
 * The counterpart of `reserveBottomSpace` for a bar that stays at the top of the window: the largest height of all registered
 * bars stands as `--hw-sticky-offset` on the root element, and the target of a link, a control that has the focus and every
 * other part that stays in view keep clear of it. A bar counts only while the stylesheet gives it `position: sticky`, which
 * depends on the size of the window. A value that the application has set for the page stays. Call it when the bar is in the
 * document; the returned function releases the space.
 */
export function reserveTopSpace(element: HTMLElement): () => void {
  const view = getView(element); if (!view) return () => {};
  const document = element.ownerDocument; const root = document.documentElement;
  let record = records.get(document);
  if (!record) records.set(document, record = { bars: new Set(), written: '' });
  const space = record; const bar = { element };
  /** Whether the value on the root element is one of the application. */
  const isTheirs = () => {
    const inline = root.style.getPropertyValue(OFFSET); if (inline) return inline !== space.written;
    const styles = view.getComputedStyle(root); const value = styles.getPropertyValue(OFFSET).trim();
    return value !== '' && value !== styles.getPropertyValue(ASSUMED).trim();
  };
  const write = () => {
    if (isTheirs()) return;
    const heights = [...space.bars].flatMap(({ element: node }) => node.isConnected && view.getComputedStyle(node).position === 'sticky' ? [node.getBoundingClientRect().height] : []);
    const next = heights.length ? pixels(Math.max(...heights)) : '';
    if (next) writeProperty(root, OFFSET, next); else if (space.written) removeProperties(root, OFFSET);
    space.written = next;
  };
  space.bars.add(bar); write();
  // In the next frame, as for a bar at the bottom.
  const task = createFrameTask(view, write); const sizes = view.ResizeObserver ? new view.ResizeObserver(task.request) : undefined;
  sizes?.observe(element, { box: 'border-box' }); view.addEventListener('resize', task.request);
  return () => {
    if (!space.bars.delete(bar)) return;
    task.cancel(); sizes?.disconnect(); view.removeEventListener('resize', task.request); write();
  };
}
