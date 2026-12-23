// What every open panel needs, whether it is a popover, a menu, a tooltip or a list of options: a place beside its trigger
// that stays on the screen, a layer in front of the page, and the two ways out that lie outside its own markup, a press
// elsewhere and Escape. The component keeps the state, the focus and the roles.
import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { createFrameTask } from './frame-task.js';
import { scrollInside } from './overflow.js';
import { getOpenModal } from './page-lock.js';

export type PanelPlacement = 'bottom' | 'top' | 'start' | 'end';
export type PanelAlign = 'start' | 'center' | 'end';
/** An element, or a point or a text selection that can say where it is. */
export interface PanelAnchor { getBoundingClientRect(): DOMRect }
export interface PanelOptions {
  /** The side of the anchor that is tried first. */
  placement: PanelPlacement;
  /** The edges that line up, in the direction of the text. */
  align: PanelAlign;
  /** Space between anchor and panel, in pixels. Default 8. */
  gap?: number;
  /** Space between panel and window, in pixels. Default 8. */
  gutter?: number;
  /** Whether a side had room for the whole panel. Called once `placePanel` has returned, then when a scroll or another size of
   * the window or the anchor changes the answer. A panel that only changes its own size keeps its place and tells nothing. */
  onPlace?(fits: boolean): void;
}

const SIDE = 'data-side';
const ANCHOR_HIDDEN = 'data-hw-anchor-hidden';
const LEFT = '--hw-panel-x';
const TOP = '--hw-panel-y';
const SHIFT = '--hw-panel-shift';
const LIMIT = '--hw-panel-available-block-size';
const ANCHOR_SIZE = '--hw-panel-anchor-inline-size';
const BEAK = '--hw-panel-beak-offset';
const opposite: Record<PanelPlacement, PanelPlacement> = { bottom: 'top', top: 'bottom', start: 'end', end: 'start' };
const isBlockSide = (side: PanelPlacement) => side === 'top' || side === 'bottom';

/** The part of the window that the reader sees: without scroll bars and without the on-screen keyboard. A pinch zoom does not
 * count: the reader looks around in a larger picture then, and a panel that followed every movement would be hard to read. */
function visibleArea(view: Window, root: HTMLElement) {
  const visual = view.visualViewport && view.visualViewport.scale <= 1.01 ? view.visualViewport : undefined;
  const top = visual?.offsetTop ?? 0;
  return { width: root.clientWidth, top, bottom: top + (visual?.height ?? root.clientHeight) };
}

/** The element whose box counts. A host of Angular can have none of its own (`display: contents`): then it is its content. */
function withBox(element: Element, view: Window): Element {
  let node = element;
  while (node.firstElementChild && view.getComputedStyle(node).display === 'contents') node = node.firstElementChild;
  return node;
}

/** The element from which the stylesheet counts the place of a panel that is `position: absolute`. */
function frameOf(panel: HTMLElement, view: Window): Element | null {
  let node = panel.parentElement;
  while (node?.parentElement && view.getComputedStyle(node).position === 'static') node = node.parentElement;
  return node;
}

/**
 * Places an open panel beside its anchor and keeps it there while the page scrolls or changes its size. It keeps the side
 * that was asked for when the panel fits there or the opposite side has less room, lines up in the direction of the text and
 * moves along the edge until the gutter is free. The results are on the panel: `data-side`, `--hw-panel-x` and
 * `--hw-panel-y` for a panel in the top layer or `--hw-panel-shift` for one that is `position: absolute`,
 * `--hw-panel-available-block-size`, `--hw-panel-anchor-inline-size` and `--hw-panel-beak-offset`. While the anchor is
 * scrolled out of view, a panel in the top layer carries `data-hw-anchor-hidden`.
 *
 * Call it when the panel is visible and, if it goes there, in the top layer, never while rendering. The returned function
 * stops it and takes everything back.
 */
export function placePanel(panel: HTMLElement, anchor: PanelAnchor, options: PanelOptions): () => void {
  const view = getView(panel); if (!view) return () => {};
  const { placement, align, gap = 8, gutter = 8, onPlace } = options;
  const document = panel.ownerDocument; const root = document.documentElement; const scope = createCleanup();
  const trigger = (anchor as Partial<Element>).nodeType === 1 ? withBox(anchor as unknown as Element, view) : null;
  const authoredSide = panel.getAttribute(SIDE);
  let side: PanelPlacement | undefined; let limit: number | undefined;
  let answer: boolean | undefined; let returned = false;

  /** The size that the panel has in the layout. While it opens with a scale, what is drawn is smaller. */
  const measure = () => {
    const { width, height } = panel.getBoundingClientRect();
    const size = (drawn: number, laidOut: number) => laidOut && Math.abs(drawn - laidOut) >= 1 ? laidOut : drawn;
    return { width: size(width, panel.offsetWidth), height: size(height, panel.offsetHeight) };
  };

  const setSide = (at: PanelPlacement) => { if (panel.getAttribute(SIDE) !== at) panel.setAttribute(SIDE, at); };
  const tell = (fits: boolean) => {
    if (fits === answer) return;
    answer = fits; if (returned) onPlace?.(fits);
  };

  /** `choose` takes the best side, `settle` only when the present side has become too small, and `keep` never. */
  const place = (mode: 'choose' | 'settle' | 'keep', again = false): void => {
    // The look can depend on the side, so the panel is measured with one: at first with the one that was asked for.
    const shown = side ?? placement; setSide(shown);
    const area = visibleArea(view, root); if (!area.width) return;
    const css = view.getComputedStyle(panel); const rtl = css.direction === 'rtl'; const absolute = css.position === 'absolute';
    const rem = Number.parseFloat(view.getComputedStyle(root).fontSize) || 16;
    const { position } = panel.style; const scrolled: Array<() => void> = []; const results: Array<[name: string, value: number]> = []; let hasRoom: boolean;
    // Browsers keep the space that an absolute panel once took in a line of text as scrollable, also after it has moved. So
    // it is never laid out there: it is measured outside the line, and gets its results together with its old position. What
    // changes before that is measured before that, because Chrome can keep the place outside the line otherwise.
    const frame = absolute ? frameOf(panel, view) : null;
    if (absolute) panel.style.position = 'fixed';
    try {
      const target = (trigger ?? anchor).getBoundingClientRect(); const box = frame?.getBoundingClientRect() ?? target;
      writeProperty(panel, ANCHOR_SIZE, pixels(target.width));
      let size = measure();
      if (!size.width || !size.height) return;
      // A list that fills its frame fills the window while it is measured outside of it.
      const fills = absolute && size.width >= area.width - 1;
      if (fills) size.width = box.width;
      const top = area.top + gutter; const bottom = area.bottom - gutter; const left = gutter; const right = area.width - gutter;
      const before = box.left - gap - left; const after = right - box.right - gap;
      const room: Record<PanelPlacement, number> = { bottom: bottom - box.bottom - gap, top: box.top - gap - top, start: rtl ? after : before, end: rtl ? before : after };
      // The height that the content asks for. It is known unless the limit of the last time holds it back.
      let { height } = size; const limited = limit !== undefined && height >= limit - 1;
      const fits = (at: PanelPlacement) => (isBlockSide(at) ? height : size.width) <= room[at] + 0.5;
      const better = (at: PanelPlacement) => fits(at) || room[at] >= room[opposite[at]] ? at : opposite[at];
      let next = mode === 'choose' ? undefined : side;
      if (!next || (mode === 'settle' && (limited || !fits(next)))) {
        if (limit !== undefined) {
          // Without the limit the panel can lose its scroll position, and those of the areas inside it.
          for (const part of [panel, ...panel.querySelectorAll('*')]) {
            const { scrollTop, scrollLeft } = part;
            if (scrollTop || scrollLeft) scrolled.push(() => scrollInside(part, { top: scrollTop, left: scrollLeft }));
          }
          panel.style.removeProperty(LIMIT); height = measure().height;
        }
        if (!next || !fits(next)) next = better(placement);
        // No room on either side of the trigger: then below it or above it.
        if (!isBlockSide(next) && !fits(next)) next = better('bottom');
      }
      const free = isBlockSide(next) ? room[next] : bottom - top;
      // Where there is hardly any room, three rows stay readable and the panel covers its trigger instead.
      const nextLimit = Math.max(free, 8 * rem);
      if (next !== shown || limited || scrolled.length > 0 || height > nextLimit) {
        setSide(next); writeProperty(panel, LIMIT, pixels(nextLimit));
        size = measure(); if (fills) size.width = box.width;
      }

      let x: number; let y: number;
      if (isBlockSide(next)) {
        x = align === 'center' ? box.left + (box.width - size.width) / 2 : (align === 'end') === rtl ? box.left : box.right - size.width;
        y = next === 'bottom' ? box.bottom + gap : box.top - gap - size.height;
      } else {
        x = (next === 'end') === rtl ? box.left - gap - size.width : box.right + gap;
        y = align === 'center' ? box.top + (box.height - size.height) / 2 : align === 'end' ? box.bottom - size.height : box.top;
      }
      // A panel that is larger than the window keeps the edge visible at which reading starts.
      const shownX = rtl ? Math.min(Math.max(x, left), right - size.width) : Math.max(Math.min(x, right - size.width), left);
      const shownY = Math.max(Math.min(y, bottom - size.height), top);

      const [length, border, middle] = isBlockSide(next)
        ? [size.width, css.borderInlineStartWidth, rtl ? shownX + size.width - (target.left + target.right) / 2 : (target.left + target.right) / 2 - shownX]
        : [size.height, css.borderBlockStartWidth, (target.top + target.bottom) / 2 - shownY];
      const beak = Math.max(Math.min(middle, length - rem), Math.min(rem, length / 2)) - (Number.parseFloat(border) || 0);

      results.push([LIMIT, nextLimit], [BEAK, beak]);
      if (absolute) results.push([SHIFT, isBlockSide(next) ? shownX - x : shownY - y]); else results.push([LEFT, shownX], [TOP, shownY]);
      side = next; limit = nextLimit; hasRoom = fits(next);
    } finally { if (absolute) panel.style.position = position; }
    for (const [name, value] of results) writeProperty(panel, name, pixels(value));
    for (const restore of scrolled) restore();
    // A panel that makes the page scroll brings a scroll bar, which moves everything: then once more.
    if (absolute && !again && root.clientWidth !== area.width) { place(mode, true); return; }
    if (mode !== 'keep' || answer === undefined) tell(hasRoom);
  };

  let waiting: 'settle' | 'keep' = 'keep';
  const task = createFrameTask(view, () => { const mode = waiting; waiting = 'keep'; place(mode); });
  const request = (mode: 'settle' | 'keep') => { if (mode === 'settle') waiting = mode; task.request(); };
  // Scrolling inside the panel does not move it. An animation around the trigger does, for example that of an opening dialog.
  const moved = ({ target, type }: Event) => {
    const node = target as Node;
    if (node === document || (trigger ? node.contains(trigger) : !panel.contains(node))) request(type === 'scroll' ? 'settle' : 'keep');
  };
  const resized = () => request('settle');
  scope.listen(view, 'resize', resized);
  if (view.visualViewport) for (const type of ['resize', 'scroll']) scope.listen(view.visualViewport, type, resized);
  for (const type of ['scroll', 'animationend', 'transitionend']) scope.listen(document, type, moved, { capture: true, passive: true });
  if (view.ResizeObserver) {
    const sizes = new view.ResizeObserver(entries => {
      // The panel itself: it is placed before the browser paints, and nothing that is written then changes its size again.
      if (entries.every(entry => entry.target === panel)) place('keep');
      else request(entries.some(entry => entry.target === trigger) ? 'settle' : 'keep');
    });
    sizes.observe(panel);
    // What appears above the trigger moves it without a scroll. It makes an element around the trigger larger.
    for (let node = trigger; node; node = node.parentElement) sizes.observe(node);
    scope.add(() => sizes.disconnect());
  }
  if (trigger && view.IntersectionObserver) {
    // It also notices that a container around the trigger scrolls and clips it. An absolute panel is clipped with it.
    const sight = new view.IntersectionObserver(entries => {
      panel.toggleAttribute(ANCHOR_HIDDEN, !entries.at(-1)!.isIntersecting && view.getComputedStyle(panel).position !== 'absolute');
    });
    sight.observe(trigger); scope.add(() => sight.disconnect());
  }
  scope.add(() => {
    task.cancel(); panel.removeAttribute(ANCHOR_HIDDEN);
    if (authoredSide === null) panel.removeAttribute(SIDE); else panel.setAttribute(SIDE, authoredSide);
    removeProperties(panel, LEFT, TOP, SHIFT, LIMIT, ANCHOR_SIZE, BEAK);
  });
  place('choose');
  // The caller holds the returned function when it hears the first answer, so it can stop the panel in its handler.
  void Promise.resolve().then(() => { returned = true; if (!scope.destroyed && answer !== undefined) onPlace?.(answer); });
  return scope.destroy;
}

const isInTopLayer = (panel: Element) => { try { return panel.matches(':popover-open'); } catch { return false; } };
/** The panels that `openInTopLayer` holds there. A popover of the application is never touched. */
const layered = new WeakSet<Element>();

/** Puts the open panels inside an element in front of it, when it has entered the top layer after them. The effects of a
 * component run after those of its children, so that happens when both open at once. */
export function raiseOpenPanels(element: Element): void {
  for (const panel of element.querySelectorAll<HTMLElement>('[popover]')) if (layered.has(panel) && isInTopLayer(panel)) { panel.hidePopover(); panel.showPopover(); }
}

/**
 * Puts an open panel into the top layer, so that no container cuts it off and nothing covers it: what opened last is in
 * front, also in a modal dialog. Call it after `hidden` has been removed and before `placePanel`. The returned function takes
 * the panel out again, with the attribute `popover` that a closed panel does not have. The value is `manual`, because Escape,
 * the press outside and the focus are the component's own; `auto` would also close the panels of the application. A browser
 * without `showPopover` does nothing, and the panel stays `position: absolute`.
 *
 * A panel that is still seen while it closes, because it fades out, ends this call and that of `placePanel` when the movement
 * is over: its place goes with them.
 */
export function openInTopLayer(panel: HTMLElement): () => void {
  if (typeof panel.showPopover !== 'function') return () => {};
  if (isInTopLayer(panel)) return () => {};
  const authored = panel.getAttribute('popover'); let open = true;
  const takeBack = () => { if (authored === null) panel.removeAttribute('popover'); else panel.setAttribute('popover', authored); };
  panel.setAttribute('popover', 'manual');
  // A panel that is not in the document cannot open. It keeps the place that the stylesheet gives it.
  try { panel.showPopover(); } catch { takeBack(); return () => {}; }
  layered.add(panel); raiseOpenPanels(panel);
  return () => {
    if (!open) return;
    open = false; layered.delete(panel); if (isInTopLayer(panel)) panel.hidePopover();
    takeBack();
  };
}

/**
 * Reports a press that begins and ends outside, with every mouse button, a finger or a pen. A press that starts inside, such
 * as the selection of a text, is none, and neither is a touch that becomes a scroll. The press is not held back: what lies
 * under the pointer works with it. `isInside` is asked for the target and, when that is not inside, for what is around it.
 * The returned function ends it.
 */
export function observeOutsidePress(document: Document, isInside: (target: Node) => boolean, onPress: (event: PointerEvent) => void): () => void {
  if (!getView(document)) return () => {};
  const scope = createCleanup(); let outside = false;
  // The path also leads out of the shadow tree of a control inside, and into the one that holds the panel itself.
  const isOutside = (event: Event) => !event.composedPath().some(node => 'nodeType' in node && isInside(node as Node));
  scope.listen(document, 'pointerdown', event => { outside = isOutside(event); }, true);
  scope.listen(document, 'pointerup', event => { const began = outside; outside = false; if (began && isOutside(event)) onPress(event as PointerEvent); }, true);
  scope.listen(document, 'pointercancel', () => { outside = false; }, true);
  return scope.destroy;
}

interface OpenPanel { readonly panel: HTMLElement; readonly close: () => void }
/** Chrome has it; the type is written out because not every version of the DOM types does. */
interface CloseWatcherLike extends EventTarget { destroy(): void }
const openPanels = new WeakMap<Document, OpenPanel[]>();

/** The panel that the next Escape closes. Behind a modal dialog, the key belongs to the dialog. A panel waits for those inside
 * it: the effects of a component run after those of its children, so it can stand after them in the order. */
function lastOpenPanel(document: Document): OpenPanel | undefined {
  const panels = openPanels.get(document); if (!panels?.length) return undefined;
  const modal = getOpenModal(document); const open = panels.filter(({ panel }) => panel.isConnected && (!modal || modal.contains(panel)));
  return open.filter(({ panel }) => !open.some(other => other.panel !== panel && panel.contains(other.panel))).at(-1);
}

/** Whether the next Escape closes a panel inside `element`, so that a control in between leaves the key to it. */
export function hasOpenPanel(element: Element): boolean {
  const last = lastOpenPanel(element.ownerDocument);
  return Boolean(last && element.contains(last.panel));
}

function closeLastPanel(event: Event): void {
  const { key, isComposing, keyCode, defaultPrevented, currentTarget } = event as KeyboardEvent;
  // Safari ends a composition with a key that no longer belongs to it, but still has the code of the input method.
  if (key !== 'Escape' || defaultPrevented || isComposing || keyCode === 229) return;
  const last = lastOpenPanel(currentTarget as Document); if (!last) return;
  event.preventDefault(); event.stopPropagation(); last.close();
}

/**
 * Closes an open panel with Escape and with the Back gesture, wherever the focus is. Call it when the panel opens; the
 * returned function ends it when the panel closes. The open panels of a document are kept in the order of their opening, and
 * Escape reaches the last one after the controls inside it, which may need the key themselves. A key that is used closes
 * nothing else: no dialog around the panel and no second panel.
 *
 * With `gesture`, true by default, a browser that has `CloseWatcher` also closes the panel with the Back gesture. Pass false
 * for a panel that opened without a press, such as a tooltip: its watcher could be joined to the one below it.
 */
export function watchCloseRequest(panel: HTMLElement, onClose: () => void, { gesture = true }: { gesture?: boolean } = {}): () => void {
  const view = getView(panel); if (!view) return () => {};
  const document = panel.ownerDocument; const panels = openPanels.get(document) ?? []; const entry: OpenPanel = { panel, close: () => onClose() };
  openPanels.set(document, panels);
  if (!panels.length) document.addEventListener('keydown', closeLastPanel);
  panels.push(entry);
  let endWatcher: (() => void) | undefined;
  const watch = () => {
    const { CloseWatcher } = view as unknown as { CloseWatcher?: new () => CloseWatcherLike };
    if (!gesture || !CloseWatcher) return;
    let watcher: CloseWatcherLike;
    // A document that is not the active one of its window makes none.
    try { watcher = new CloseWatcher(); } catch { return; }
    const closed = () => {
      endWatcher = undefined; onClose();
      // The application kept the panel open, so the next gesture needs a watcher again.
      if (panels.includes(entry)) watch();
    };
    watcher.addEventListener('close', closed, { once: true });
    endWatcher = () => { endWatcher = undefined; watcher.removeEventListener('close', closed); watcher.destroy(); };
  };
  watch();
  return () => {
    const index = panels.indexOf(entry); if (index < 0) return;
    panels.splice(index, 1); endWatcher?.();
    if (!panels.length) document.removeEventListener('keydown', closeLastPanel);
  };
}
