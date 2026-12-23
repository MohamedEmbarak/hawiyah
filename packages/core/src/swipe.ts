// Two gestures of a finger or a pen on one tracker: createSwipe turns a page, bindSwipeDismiss pushes an element over its
// edge. A mouse is left out, because dragging with it selects text and the buttons are beside it. The stylesheet has to
// leave the direction of the swipe to the script with touch-action; the browser keeps the other one for scrolling.
import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { getDirection } from './direction.js';
import { suppressClick } from './suppress-click.js';

/** The time that counts for the speed at the end, in milliseconds. Whoever rests before letting go is slow. */
const RECENT = 100;
/** Slower than this against the direction of the swipe, in pixels per millisecond, is an unsteady hand and no way back. */
const STEADY = 0.05;
/** Here a movement of the finger already has a meaning, or the application wants none. */
const NO_SWIPE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="slider"], [data-hw-no-swipe]';

type Axis = 'x' | 'y';
/** Distance since the press in pixels, and speed at the end in pixels per millisecond, to the right and downwards. */
interface Movement { x: number; y: number; speedX: number; speedY: number }
interface SwipeHandlers {
  /** Asked at the press. */
  accept(event: PointerEvent): boolean;
  /** Asked while the finger moves, until the answer is yes or no. */
  begins(x: number, y: number, target: Element): boolean | undefined;
  start(): void;
  move(x: number, y: number): void;
  /** Once for every start. Without a movement the browser or a second finger has ended the swipe. */
  end(movement?: Movement, event?: PointerEvent): void;
}

/** Presses that begin no swipe any more: an area inside has taken them, or they are the second finger that ended one. */
const taken = new WeakSet<Event>();

/** A press on selected text belongs to the selection. */
function isSelected(target: Element, view: Window): boolean {
  const selection = view.getSelection?.();
  return Boolean(selection?.rangeCount && !selection.isCollapsed && selection.getRangeAt(0).intersectsNode(target));
}

/** Whether something from `target` up to `area` can still scroll the way the finger pulls. Then the browser scrolls it. */
function scrolls(target: Element, area: Element, axis: Axis, distance: number): boolean {
  const view = area.ownerDocument.defaultView!;
  for (let node: Element | null = target; node; node = node === area ? null : node.parentElement) {
    const range = axis === 'x' ? node.scrollWidth - node.clientWidth : node.scrollHeight - node.clientHeight; if (range <= 1) continue;
    const { overflowX, overflowY, direction } = view.getComputedStyle(node); if (!/auto|scroll/.test(axis === 'x' ? overflowX : overflowY)) continue;
    // In right-to-left text the position runs from 0 to a negative number.
    const first = axis === 'x' && direction === 'rtl' ? -range : 0; const position = axis === 'x' ? node.scrollLeft : node.scrollTop;
    if (distance < 0 ? position < first + range - 1 : position > first + 1) return true;
  }
  return false;
}

function trackSwipe(area: HTMLElement, handlers: SwipeHandlers): () => void {
  const view = getView(area); if (!view) return () => {};
  const document = area.ownerDocument; const scope = createCleanup(); let endPress: (() => void) | undefined; let active = false;
  // An area inside that scrolls gives the browser every direction back, whatever touch-action says around it and also when
  // nothing in it can scroll that way. The browser asks here before it takes the finger away from a swipe.
  scope.listen(area, 'touchmove', event => { if (active && event.cancelable) event.preventDefault(); }, { passive: false });
  scope.listen(area, 'pointerdown', event => {
    const down = event as PointerEvent; const target = down.target as Element;
    if (endPress || taken.has(down) || (down.pointerType !== 'touch' && down.pointerType !== 'pen') || down.button !== 0) return;
    if (target.closest(NO_SWIPE) || isSelected(target, view) || !handlers.accept(down)) return;
    taken.add(down);
    const press = createCleanup();
    const points = [{ x: down.clientX, y: down.clientY, time: down.timeStamp }];
    const note = ({ clientX, clientY, timeStamp }: PointerEvent) => {
      points.push({ x: clientX, y: clientY, time: timeStamp });
      while (timeStamp - points[0]!.time > RECENT) points.shift();
      return { x: clientX - down.clientX, y: clientY - down.clientY };
    };
    const finish = (movement?: Movement, up?: PointerEvent) => {
      press.destroy(); endPress = undefined;
      if (active) { active = false; handlers.end(movement, up); }
    };
    endPress = () => finish();
    const listen = (type: string, handler: (event: PointerEvent, own: boolean) => void) => press.listen(document, type, event => handler(event as PointerEvent, (event as PointerEvent).pointerId === down.pointerId), true);
    listen('pointermove', (event, own) => {
      if (!own) return;
      const { x, y } = note(event);
      if (!active) {
        const begins = handlers.begins(x, y, target); if (begins === undefined) return;
        if (!begins) { finish(); return; }
        active = true; handlers.start();
        // The pen may leave the area, and the finger may be over an element that goes away.
        try { area.setPointerCapture(down.pointerId); } catch { /* The pointer has gone. */ }
      }
      handlers.move(x, y);
    });
    listen('pointerup', (event, own) => {
      if (!own) return;
      const { x, y } = note(event); const [first] = points; const elapsed = event.timeStamp - first!.time;
      // Two events of one moment say nothing about a speed.
      const speed = (from: number, to: number) => elapsed >= 10 ? (to - from) / elapsed : 0;
      // This wait does not end with the swipe area: a component that closes gives the area up before the browser sends the click.
      if (active) suppressClick(view);
      finish({ x, y, speedX: speed(first!.x, event.clientX), speedY: speed(first!.y, event.clientY) }, event);
    });
    listen('pointercancel', (_, own) => { if (own) finish(); });
    // A second finger ends the swipe and begins none. The same pointer begins anew: the end of its last press got lost.
    listen('pointerdown', (event, own) => { if (!own) taken.add(event); finish(); });
    // Under a pen most browsers drag a link or an image away, as under a mouse, and Chromium then sends no end for the pen.
    // The swipe goes first. What the application made draggable itself goes before it.
    if (down.pointerType === 'pen') press.listen(document, 'dragstart', event => {
      if ((event.target as Element).matches?.('[draggable="true"]')) finish(); else event.preventDefault();
    }, true);
  });
  scope.add(() => endPress?.());
  return scope.destroy;
}

export interface SwipeOptions {
  /** The position of the item in view, and the number of items. */
  getIndex(): number;
  getCount(): number;
  /** Whether the row goes on in this direction: 1 is the next item, -1 the previous one. */
  canMove(direction: -1 | 1): boolean;
  /** How far the row follows the finger, in pixels to the right. Where it does not go on, that is a third of the way. */
  onMove(px: number): void;
  /** The finger has gone: 1 and -1 turn to that item, 0 returns to the one in view. Once for every swipe that began. */
  onEnd(direction: -1 | 0 | 1): void;
}

/**
 * Turns the pages of a carousel or of tabs with a finger or a pen. A swipe begins after 8 pixels when they lead more
 * sideways than up or down. It turns by one item after a fifth of the width or when it ends faster than 0.3 pixels per
 * millisecond, in the direction of the text, and otherwise returns; a second finger or a browser that starts to scroll
 * returns it too. It leaves fields, sliders, `[data-hw-no-swipe]`, selected text, a swipe area inside and everything that
 * can still scroll sideways alone. Links and buttons work, but the click that ends a swipe is held back, and a pen drags no
 * link and no image away.
 *
 * It needs `touch-action: pan-y pinch-zoom` on `viewport`.
 */
export function createSwipe(viewport: HTMLElement, options: SwipeOptions): { destroy(): void } {
  let index = 0;
  const directionOf = (x: number) => (x < 0) === (getDirection(viewport) === 'rtl') ? -1 : 1;
  const destroy = trackSwipe(viewport, {
    accept: () => options.getCount() > 1,
    begins: (x, y, target) => Math.max(Math.abs(x), Math.abs(y)) < 8 ? undefined : Math.abs(x) > Math.abs(y) && !scrolls(target, viewport, 'x', x),
    start() { index = options.getIndex(); },
    move(x) { options.onMove(options.canMove(directionOf(x)) ? x : x / 3); },
    end(movement) {
      if (!movement) { options.onEnd(0); return; }
      const { x } = movement; const direction = directionOf(x); const speed = movement.speedX * Math.sign(x);
      const turns = speed > -STEADY && (Math.abs(x) > viewport.clientWidth / 5 || speed > 0.3);
      // Another item can have come into view meanwhile, by itself or through the application. One step is enough.
      options.onEnd(turns && options.getIndex() === index && options.canMove(direction) ? direction : 0);
    },
  });
  return { destroy };
}

const OFFSET = '--hw-swipe-offset';
const SWIPING = 'data-hw-swiping';
const EDGES = ['start', 'end', 'top', 'bottom'] as const;

/** The edge over which an element leaves, in the direction of the text. */
export type SwipeEdge = (typeof EDGES)[number];
export interface SwipeDismissOptions {
  /** Asked at every press. Without it the stylesheet answers with `--_hw-swipe-edge`, because it alone knows the layout of a
   * narrow window. An element that names no edge has no swipe. */
  edge?(): SwipeEdge | undefined;
  /** Whether a swipe may begin with this press, for example on the header only. */
  canStart?(event: PointerEvent, edge: SwipeEdge): boolean;
  /** The finger went far or fast enough. Close the element and return true, or return false to bring it back. */
  onDismiss(event: PointerEvent): boolean;
}

/** The value of `--hw-duration-fast` for the element, in milliseconds. */
function fastDuration(element: HTMLElement, view: Window): number {
  const value = view.getComputedStyle(element).getPropertyValue('--hw-duration-fast').trim(); const amount = Number.parseFloat(value);
  return Number.isFinite(amount) ? amount * (value.endsWith('ms') ? 1 : 1000) : 120;
}

/**
 * Lets a finger or a pen push an element over its edge: a drawer, a sheet, a message. A swipe begins after 10 pixels towards
 * the edge and gives up when the finger first moves across. It asks `onDismiss` when it ends after 40% of the size of the
 * element or faster than 0.5 pixels per millisecond, and not on its way back. In every other case the element returns. What
 * `createSwipe` leaves alone is left alone here too, and so is the backdrop of a dialog. The click that ends a swipe is held
 * back, also when the component closes and ends this binding in `onDismiss`.
 *
 * While the finger moves, the element carries `data-hw-swiping` and `--hw-swipe-offset`, a length to the right or downwards
 * for `translate`. After `onDismiss` has returned true the offset is the size of the element for `--hw-duration-fast`, so it
 * moves out, and then goes: an element that the application keeps comes back. With reduced motion it does not move further.
 * It needs `touch-action: pan-y pinch-zoom` for the edges start and end, and `pinch-zoom` where a swipe to the top or the
 * bottom begins. Two fingers still enlarge the page there.
 */
export function bindSwipeDismiss(element: HTMLElement, options: SwipeDismissOptions): () => void {
  const view = getView(element); if (!view) return () => {};
  let axis: Axis = 'x'; let sign = 1; let leaving: number | undefined; let ended = false;
  const towards = (x: number, y: number) => sign * (axis === 'x' ? x : y);
  const styleEdge = () => { const word = view.getComputedStyle(element).getPropertyValue('--_hw-swipe-edge').trim(); return EDGES.find(edge => edge === word); };
  const reset = () => { view.clearTimeout(leaving); leaving = undefined; element.removeAttribute(SWIPING); removeProperties(element, OFFSET); };
  const stop = trackSwipe(element, {
    accept(event) {
      // The backdrop of a modal dialog has the dialog as its target. A press there is beside the element.
      const { left, top, right, bottom, width } = element.getBoundingClientRect(); const { target, clientX, clientY } = event;
      if (target === element && width && (clientX < left || clientX > right || clientY < top || clientY > bottom)) return false;
      const edge = leaving === undefined && (options.edge ?? styleEdge)(); if (!edge || options.canStart?.(event, edge) === false) return false;
      axis = edge === 'top' || edge === 'bottom' ? 'y' : 'x';
      sign = edge === 'bottom' || edge === (getDirection(element) === 'rtl' ? 'start' : 'end') ? 1 : -1;
      return true;
    },
    begins(x, y, target) {
      const distance = towards(x, y); const across = Math.abs(axis === 'x' ? y : x);
      if (across >= 10 && across >= distance) return false;
      return distance < 10 ? undefined : !scrolls(target, element, axis, axis === 'x' ? x : y);
    },
    start() { element.setAttribute(SWIPING, ''); },
    move(x, y) { writeProperty(element, OFFSET, pixels(sign * Math.max(0, towards(x, y)))); },
    end(movement, event) {
      const size = axis === 'x' ? element.offsetWidth : element.offsetHeight; let leaves = false; let distance = 0;
      if (movement && event) {
        distance = towards(movement.x, movement.y); const speed = towards(movement.speedX, movement.speedY);
        leaves = speed > -STEADY && (distance >= size * 0.4 || speed > 0.5) && options.onDismiss(event);
      }
      // The component can have ended the swipe while it closed.
      if (ended) return;
      if (!leaves) { reset(); return; }
      element.removeAttribute(SWIPING);
      if (!view.matchMedia?.('(prefers-reduced-motion: reduce)').matches) writeProperty(element, OFFSET, pixels(sign * Math.max(size, distance)));
      leaving = view.setTimeout(reset, fastDuration(element, view));
    },
  });
  return () => { if (ended) return; stop(); ended = true; reset(); };
}
