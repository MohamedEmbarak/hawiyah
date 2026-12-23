import { getView } from './browser-view.js';
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { createFrameTask } from './frame-task.js';

const OFFSET = '--hw-floating-offset', CONSENT = '--hw-cookie-consent-size';
interface ReservedSpace {
  readonly bars: Set<{ readonly element: HTMLElement }>;
  /** What the root element held inline before the first bar. */
  before: string;
}
const records = new WeakMap<Document, Map<string, ReservedSpace>>();

/** The largest space that one of the registered elements covers stands as `property` on the root element. `covered` measures one
 * that is in the document. When nothing is covered the property says 0, or with `quiet` it goes. */
function reserve(element: HTMLElement, property: string, covered: (element: HTMLElement, view: Window) => number, quiet = false): () => void {
  const view = getView(element); if (!view) return () => {};
  const document = element.ownerDocument; const root = document.documentElement;
  let properties = records.get(document); if (!properties) records.set(document, properties = new Map());
  let record = properties.get(property); if (!record) properties.set(property, record = { bars: new Set(), before: '' });
  const { bars } = record; const bar = { element }; const present = record;
  if (!bars.size) present.before = root.style.getPropertyValue(property);
  const giveBack = () => { if (present.before) root.style.setProperty(property, present.before); else removeProperties(root, property); };
  const write = () => {
    const size = Math.max(...[...bars].map(({ element: node }) => node.isConnected ? covered(node, view) : 0));
    if (size || !quiet) writeProperty(root, property, pixels(size)); else giveBack();
  };
  bars.add(bar); write();
  // In the next frame: the page can change its size with the value, and the window reports an error when that happens while the
  // observers are told.
  const task = createFrameTask(view, write); const sizes = view.ResizeObserver ? new view.ResizeObserver(task.request) : undefined;
  // The border box, because the padding of a bar grows with the safe area of the screen when a phone is turned.
  sizes?.observe(element, { box: 'border-box' }); view.addEventListener('resize', task.request);
  return () => {
    if (!bars.delete(bar)) return;
    task.cancel(); sizes?.disconnect(); view.removeEventListener('resize', task.request);
    if (bars.size) write(); else giveBack();
  };
}

/**
 * Keeps floating buttons, messages and the control that has the focus clear of a bar at the bottom of the window. While the
 * bar is registered its height is watched, and the largest height of all registered bars stands as `--hw-floating-offset` on
 * the root element. A bar that is not shown counts as 0. Call it when the bar is in the document and takes its place at the
 * bottom; the returned function releases the space.
 */
export function reserveBottomSpace(element: HTMLElement): () => void {
  return reserve(element, OFFSET, node => node.getBoundingClientRect().height);
}

/** The same for the question about cookies: from its upper edge to the bottom of the window, as `--hw-cookie-consent-size`. A
 * region that is closed, or that stands in the flow of the page, covers nothing and writes nothing. */
export function reserveConsentSpace(region: HTMLElement): () => void {
  return reserve(region, CONSENT, (node, view) => {
    const { height } = node.getBoundingClientRect(), { position, bottom } = view.getComputedStyle(node);
    return height && position === 'fixed' ? height + (Number.parseFloat(bottom) || 0) : 0;
  }, true);
}
