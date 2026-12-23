import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindSwipeDismiss, createSwipe, type SwipeDismissOptions, type SwipeOptions } from '../src/internal.js';
import { countListeners, giveBox } from './fixtures/layout';

let ends: Array<() => void> = [];
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.replaceChildren(); });

type Point = [x: number, y: number, time: number];
/** One event of a finger at a place and a time that the test decides. */
function send(target: EventTarget, type: string, [clientX, clientY, time]: Point, options: PointerEventInit = {}): PointerEvent {
  const event = new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', pointerId: 1, button: 0, clientX, clientY, ...options }); Object.defineProperty(event, 'timeStamp', { value: time }); target.dispatchEvent(event); return event;
}
/** A press on `target`, the way over the given points, and the end at the last one. */
function swipe(target: EventTarget, points: Point[], options: PointerEventInit = {}): void {
  send(target, 'pointerdown', points[0]!, options); for (const point of points.slice(1)) send(target, 'pointermove', point, options); send(target, 'pointerup', points.at(-1)!, options);
}
/** Slow enough that only the distance counts: every 10 pixels take 100 milliseconds. */
const slowly = (from: [number, number], to: [number, number]): Point[] => { const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1])) / 10; return Array.from({ length: steps + 1 }, (_, step) => [from[0] + (to[0] - from[0]) * step / steps, from[1] + (to[1] - from[1]) * step / steps, step * 100] as Point); };
/** The click that a browser sends for a press. `element.click()` is the one of a script. */
const click = (target: Element) => { const event = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }); target.dispatchEvent(event); return event; };
const size = (element: Element, properties: Record<string, number>) => { for (const [name, value] of Object.entries(properties)) Object.defineProperty(element, name, { configurable: true, writable: true, value }); };

describe('createSwipe', () => {
  function pages(markup = '<p>Slide</p>', options: Partial<SwipeOptions> = {}, rtl = false) {
    const viewport = document.createElement('div'); viewport.innerHTML = markup; if (rtl) viewport.style.direction = 'rtl'; document.body.append(viewport); size(viewport, { clientWidth: 300 }); const moves: number[] = []; const turns: number[] = [];
    const control = createSwipe(viewport, { getIndex: () => 1, getCount: () => 3, canMove: () => true, onMove: px => moves.push(px), onEnd: direction => turns.push(direction), ...options }); ends.push(control.destroy); return { viewport, moves, turns, control, target: viewport.firstElementChild ?? viewport };
  }
  it('[SWIPE-01] follows the finger from 8 pixels on, when they lead more sideways than up or down', () => {
    const { target, moves, turns } = pages(); send(target, 'pointerdown', [100, 100, 0]); send(target, 'pointermove', [107, 100, 100]); expect(moves).toEqual([]); send(target, 'pointermove', [108, 102, 200]); send(target, 'pointermove', [90, 180, 300]); expect(moves).toEqual([8, -10]); send(target, 'pointerup', [90, 180, 600]); expect(turns).toEqual([0]);
    moves.length = 0; turns.length = 0; swipe(target, [[100, 100, 0], [106, 109, 100], [250, 110, 200]]); swipe(target, [[100, 100, 0], [108, 108, 100], [250, 110, 200]]); expect(moves).toEqual([]); expect(turns).toEqual([]);
  });
  it('[SWIPE-01] turns after a fifth of the width, one item at a time', () => {
    const { target, turns } = pages(); swipe(target, slowly([200, 50], [140, 50])); expect(turns).toEqual([0]); swipe(target, slowly([200, 50], [130, 50])); expect(turns).toEqual([0, 1]); swipe(target, slowly([0, 50], [290, 50])); expect(turns).toEqual([0, 1, -1]);
  });
  it('[SWIPE-01] turns after a short swipe that ends fast, and not after a rest or on the way back', () => {
    const { target, turns } = pages(); swipe(target, [[200, 50, 0], [180, 50, 30], [165, 50, 80]]); expect(turns).toEqual([1]); swipe(target, [[200, 50, 0], [180, 50, 70], [172, 50, 98]]); expect(turns).toEqual([1, 0]);
    turns.length = 0; swipe(target, [[200, 50, 0], [165, 50, 80], [165, 50, 400]]); expect(turns).toEqual([0]); swipe(target, [[200, 50, 0], [100, 50, 300], [120, 50, 380]]); expect(turns).toEqual([0, 0]); swipe(target, [[200, 50, 0], [100, 50, 300], [102, 50, 380]]); expect(turns).toEqual([0, 0, 1]);
    // Two events of one moment have no speed.
    turns.length = 0; swipe(target, [[200, 50, 0], [160, 50, 4]]); expect(turns).toEqual([0]);
  });
  it('[SWIPE-01] turns in the direction of the text', () => { const { target, moves, turns } = pages(undefined, {}, true); swipe(target, slowly([100, 50], [200, 50])); expect(turns).toEqual([1]); expect(moves.at(-1)).toBe(100); swipe(target, slowly([200, 50], [100, 50])); expect(turns).toEqual([1, -1]); });
  it('[SWIPE-01] follows with a third of the way where the row ends, and returns', () => {
    const { target, moves, turns } = pages(undefined, { canMove: direction => direction === -1 }); swipe(target, slowly([200, 50], [80, 50])); expect(moves.at(-1)).toBe(-40); expect(turns).toEqual([0]); swipe(target, slowly([50, 50], [170, 50])); expect(moves.at(-1)).toBe(120); expect(turns).toEqual([0, -1]);
  });
  it('[SWIPE-01] takes one step only: another item that has come into view meanwhile counts as one', () => { let index = 1; const { target, turns } = pages(undefined, { getIndex: () => index }); const points = slowly([200, 50], [100, 50]); send(target, 'pointerdown', points[0]!); for (const point of points.slice(1)) send(target, 'pointermove', point); index = 2; send(target, 'pointerup', points.at(-1)!); expect(turns).toEqual([0]); });
  it('[SWIPE-02] leaves the mouse alone and follows a pen, with its tip only', () => {
    const { target, turns } = pages(); const way = slowly([200, 50], [100, 50]); swipe(target, way, { pointerType: 'mouse' }); expect(turns).toEqual([]); swipe(target, way, { pointerType: 'pen', button: 2 }); expect(turns).toEqual([]); swipe(target, way, { pointerType: 'pen' }); expect(turns).toEqual([1]);
  });
  it('[SWIPE-02] has nothing to turn with fewer than two items', () => { for (const count of [0, 1]) { const { target, moves, turns } = pages(undefined, { getCount: () => count }); swipe(target, slowly([200, 50], [100, 50])); expect([moves, turns]).toEqual([[], []]); } });
  it('[SWIPE-02] leaves alone what a finger already moves or selects', () => {
    for (const markup of ['<input>', '<textarea></textarea>', '<select></select>', '<div contenteditable="true">Text</div>', '<div role="slider"></div>', '<div data-hw-no-swipe>Map</div>']) { const { target, turns } = pages(markup); swipe(target, slowly([200, 50], [100, 50])); expect(turns, markup).toEqual([]); }
    for (const markup of ['<a href="#">Link</a>', '<button>Button</button>', '<div contenteditable="false">Text</div>']) { const { target, turns } = pages(markup); swipe(target, slowly([200, 50], [100, 50])); expect(turns, markup).toEqual([1]); }
    const { target, turns } = pages(); const selection = getSelection()!; selection.selectAllChildren(target); swipe(target, slowly([200, 50], [100, 50])); expect(turns).toEqual([]); selection.removeAllRanges(); swipe(target, slowly([200, 50], [100, 50])); expect(turns).toEqual([1]);
  });
  it('[SWIPE-02] leaves an area alone that can still scroll in the direction of the finger', () => {
    const area = (rtl: boolean) => { const built = pages('<div style="overflow-x: auto"><p>Table</p></div>', {}, rtl); const scroller = built.target as HTMLElement; if (rtl) scroller.style.direction = 'rtl'; size(scroller, { clientWidth: 200, scrollWidth: 500, scrollLeft: 0 }); return { ...built, scroller, target: scroller.firstElementChild! }; };
    const left = slowly([200, 50], [100, 50]); const right = slowly([100, 50], [200, 50]); const { target, scroller, turns } = area(false); swipe(target, left); expect(turns).toEqual([]); swipe(target, right); expect(turns).toEqual([-1]); scroller.scrollLeft = 300; swipe(target, left); expect(turns).toEqual([-1, 1]); swipe(target, right); expect(turns).toEqual([-1, 1]);
    const other = area(true); swipe(other.target, right); expect(other.turns).toEqual([]); swipe(other.target, left); expect(other.turns).toEqual([-1]); other.scroller.scrollLeft = -300; swipe(other.target, right); expect(other.turns).toEqual([-1, 1]);
    scroller.style.overflowX = 'hidden'; scroller.scrollLeft = 0; swipe(target, left); expect(turns).toEqual([-1, 1, 1]);
  });
  it('[SWIPE-02] gives a swipe to the inner one of two areas', () => {
    const outer = pages('<div><p>Inner</p></div>'); const inner = outer.target as HTMLElement; size(inner, { clientWidth: 300 }); const turns: number[] = []; ends.push(createSwipe(inner, { getIndex: () => 0, getCount: () => 2, canMove: () => true, onMove: () => {}, onEnd: direction => turns.push(direction) }).destroy);
    swipe(inner.firstElementChild!, slowly([200, 50], [100, 50])); expect(turns).toEqual([1]); expect(outer.turns).toEqual([]); swipe(outer.viewport, slowly([200, 50], [100, 50])); expect(outer.turns).toEqual([1]);
  });
  it('[SWIPE-03] ends with a second finger and when the browser takes the touch over', () => {
    const { target, turns, moves } = pages(); send(target, 'pointerdown', [200, 50, 0]); send(target, 'pointermove', [100, 50, 100]); send(document.body, 'pointerdown', [10, 10, 150], { pointerId: 2 }); expect(turns).toEqual([0]); const { length } = moves; send(target, 'pointermove', [50, 50, 200]); send(target, 'pointerup', [50, 50, 250]); expect(turns).toEqual([0]); expect(moves).toHaveLength(length); send(document.body, 'pointerup', [10, 10, 300], { pointerId: 2 });
    send(target, 'pointerdown', [200, 50, 0]); send(target, 'pointermove', [100, 50, 100]); send(target, 'pointercancel', [100, 50, 150]); expect(turns).toEqual([0, 0]);
    // The second finger does not go on with a swipe of its own, as two fingers that zoom would.
    send(target, 'pointerdown', [200, 50, 0]); send(target, 'pointerdown', [250, 50, 50], { pointerId: 2 }); send(target, 'pointermove', [350, 50, 100], { pointerId: 2 }); send(target, 'pointerup', [350, 50, 400], { pointerId: 2 }); expect(turns).toEqual([0, 0]);
    // A touch that never became a swipe ends silently.
    send(target, 'pointerdown', [200, 50, 0]); send(target, 'pointercancel', [200, 50, 50]); swipe(target, [[200, 50, 0], [203, 50, 50]]); expect(turns).toEqual([0, 0]);
  });
  it('[SWIPE-03] ends a swipe whose end the browser never told with the next press of the same pointer, and follows that', () => {
    const { target, turns } = pages(); send(target, 'pointerdown', [200, 50, 0], { pointerType: 'pen' }); send(target, 'pointermove', [100, 50, 100], { pointerType: 'pen' }); swipe(target, slowly([200, 50], [100, 50]), { pointerType: 'pen' }); expect(turns).toEqual([0, 1]);
  });
  it('[SWIPE-03] follows the finger outside of the area, and only the finger that began', () => {
    const { target, turns } = pages(); send(target, 'pointerdown', [200, 50, 0]); send(target, 'pointermove', [180, 50, 100]); send(document.body, 'pointermove', [500, 50, 150], { pointerId: 2 }); send(document.body, 'pointermove', [100, 50, 300]); send(document.body, 'pointerup', [100, 50, 600]); expect(turns).toEqual([1]);
  });
  it('[SWIPE-04] stops the click that ends a swipe once, and leaves a tap alone', () => {
    const { target } = pages('<a href="#">Link</a>'); const heard = vi.fn((event: Event) => event.preventDefault()); target.addEventListener('click', heard); swipe(target, [[200, 50, 0], [202, 50, 50]]); click(target); expect(heard).toHaveBeenCalledTimes(1);
    swipe(target, slowly([200, 50], [100, 50])); expect(click(target).defaultPrevented).toBe(true); expect(heard).toHaveBeenCalledTimes(1); click(target); expect(heard).toHaveBeenCalledTimes(2);
    // Also after a swipe that returned; and a browser that sends no click costs nothing.
    swipe(target, slowly([200, 50], [180, 50])); click(target); expect(heard).toHaveBeenCalledTimes(2); swipe(target, slowly([200, 50], [180, 50])); vi.advanceTimersByTime(400); click(target); expect(heard).toHaveBeenCalledTimes(3);
  });
  it('[SWIPE-04] stops the click also when the swipe area ends with the swipe, as it does in a component that closes', () => {
    for (const how of ['in the handler', 'after it']) {
      const heard = vi.fn(); document.addEventListener('click', heard); ends.push(() => document.removeEventListener('click', heard)); const { target, control } = pages('<a href="#">Link</a>', { onEnd: () => { if (how === 'in the handler') control.destroy(); } });
      swipe(target, slowly([200, 50], [100, 50])); control.destroy(); expect(click(target).defaultPrevented, how).toBe(true); expect(heard, how).not.toHaveBeenCalled(); click(target); expect(heard, how).toHaveBeenCalledTimes(1);
    }
  });
  it('[SWIPE-04] leaves the click of a script alone, in the handler and after it', () => {
    const button = document.createElement('button'); document.body.append(button); const pressed = vi.fn(); button.addEventListener('click', pressed); const { target } = pages(undefined, { onEnd: () => button.click() });
    swipe(target, slowly([200, 50], [100, 50])); expect(pressed).toHaveBeenCalledTimes(1); button.click(); expect(pressed).toHaveBeenCalledTimes(2); expect(click(target).defaultPrevented).toBe(true);
  });
  it('[SWIPE-06] keeps the browser from dragging a link or an image away under a pen, and leaves a finger that rests to it', () => {
    const pen = { pointerType: 'pen' }; const drag = (target: EventTarget) => { const event = new Event('dragstart', { bubbles: true, cancelable: true }); target.dispatchEvent(event); return !event.defaultPrevented; };
    for (const markup of ['<a href="#">Link</a>', '<img alt="">', '<a href="#" draggable="false">Link</a>']) {
      const { target, turns } = pages(markup); expect(drag(target), markup).toBe(true); send(target, 'pointerdown', [200, 50, 0], pen); expect(drag(target), markup).toBe(false); send(target, 'pointermove', [100, 50, 100], pen); expect(drag(target.firstChild ?? target), markup).toBe(false); send(target, 'pointerup', [100, 50, 400], pen); expect(turns).toEqual([1]); expect(drag(target), markup).toBe(true);
      send(target, 'pointerdown', [200, 50, 0]); expect(drag(target), markup).toBe(true); send(target, 'pointercancel', [200, 50, 600]); expect(turns).toEqual([1]);
    }
    // What the application made draggable itself wins. The swipe returns, because nobody tells it any more where the pen is.
    const { target, turns } = pages('<div draggable="true">Card</div>'); send(target, 'pointerdown', [200, 50, 0], pen); send(target, 'pointermove', [150, 50, 50], pen); expect(drag(target)).toBe(true); expect(turns).toEqual([0]); send(target, 'pointermove', [100, 50, 100], pen); send(target, 'pointerup', [100, 50, 400], pen); expect(turns).toEqual([0]);
  });
  it('[SWIPE-07] keeps the finger once a swipe has begun, and leaves it to the browser before that and across', () => {
    const { target, turns } = pages('<div style="overflow-y: auto"><p>Long text</p></div>'); const isKept = () => { const event = new Event('touchmove', { bubbles: true, cancelable: true }); target.firstElementChild!.dispatchEvent(event); return event.defaultPrevented; };
    send(target, 'pointerdown', [200, 50, 0]); send(target, 'pointermove', [195, 50, 50]); expect(isKept()).toBe(false); send(target, 'pointermove', [100, 50, 100]); expect(isKept()).toBe(true); send(target, 'pointerup', [100, 50, 400]); expect(isKept()).toBe(false); expect(turns).toEqual([1]);
    send(target, 'pointerdown', [200, 50, 0]); send(target, 'pointermove', [195, 80, 50]); send(target, 'pointermove', [100, 90, 100]); expect(isKept()).toBe(false);
  });
  it('[SWIPE-05] ends in the middle of a swipe with the item in view, and leaves nothing behind', () => {
    const left = countListeners(); const { target, turns, control } = pages(); send(target, 'pointerdown', [200, 50, 0]); send(target, 'pointermove', [100, 50, 100]); control.destroy(); control.destroy(); expect(turns).toEqual([0]); expect(left()).toEqual([]); expect(vi.getTimerCount()).toBe(0);
    const second = pages(); swipe(second.target, slowly([200, 50], [100, 50])); second.control.destroy();
    // The click of the finger is still on its way. The wait for it is all that is left, and it ends by itself.
    expect(left()).toEqual(['window:click', 'window:pointerdown', 'window:keydown']); vi.advanceTimersByTime(400); expect(left()).toEqual([]); expect(vi.getTimerCount()).toBe(0); swipe(second.target, slowly([200, 50], [100, 50])); expect(second.turns).toEqual([1]);
  });
});

describe('bindSwipeDismiss', () => {
  const offset = (element: HTMLElement) => element.style.getPropertyValue('--hw-swipe-offset'); const swiping = (element: HTMLElement) => element.hasAttribute('data-hw-swiping');
  function drawer(options: Partial<SwipeDismissOptions> = {}, rtl = false, markup = '<p>Text</p>') {
    const element = document.createElement('div'); element.innerHTML = markup; if (rtl) element.style.direction = 'rtl'; document.body.append(element); size(element, { offsetWidth: 400, offsetHeight: 200 }); const onDismiss = vi.fn((_: PointerEvent) => true); const stop = bindSwipeDismiss(element, { edge: () => 'end', onDismiss, ...options }); ends.push(stop); return { element, target: element.firstElementChild!, onDismiss, stop };
  }
  it('[SWIPE-10] follows the finger towards the edge from 10 pixels on, and never past its own place', () => {
    const { element, target, onDismiss } = drawer(); send(target, 'pointerdown', [100, 50, 0]); send(target, 'pointermove', [109, 50, 50]); expect(swiping(element)).toBe(false); expect(offset(element)).toBe(''); send(target, 'pointermove', [110, 50, 100]); expect(swiping(element)).toBe(true); expect(offset(element)).toBe('10px'); send(target, 'pointermove', [140.256, 90, 200]); expect(offset(element)).toBe('40.26px'); send(target, 'pointermove', [60, 50, 400]); expect(offset(element)).toBe('0px');
    send(target, 'pointerup', [60, 50, 600]); expect(onDismiss).not.toHaveBeenCalled(); expect(swiping(element)).toBe(false); expect(element.hasAttribute('style')).toBe(false);
  });
  it('[SWIPE-10] knows the four edges in both directions of text', () => {
    const way = { right: [200, 0], left: [-200, 0], down: [0, 100], up: [0, -100] } as const; const cases = [['end', false, 'right', '400px'], ['start', false, 'left', '-400px'], ['end', true, 'left', '-400px'], ['start', true, 'right', '400px'], ['bottom', false, 'down', '200px'], ['top', false, 'up', '-200px']] as const;
    for (const [edge, rtl, direction, expected] of cases) for (const name of Object.keys(way) as Array<keyof typeof way>) {
      const { element, target, onDismiss } = drawer({ edge: () => edge }, rtl); swipe(target, slowly([500, 500], [500 + way[name][0], 500 + way[name][1]])); expect(onDismiss, `${edge} ${rtl} ${name}`).toHaveBeenCalledTimes(name === direction ? 1 : 0); expect(offset(element)).toBe(name === direction ? expected : '');
    }
  });
  it('[SWIPE-10] asks after 40% of its size or a fast end, and not when the finger was on its way back', () => {
    const { target, onDismiss } = drawer({ onDismiss: () => false }); const asked = (points: Point[]) => { const { target: next, onDismiss: heard } = drawer(); swipe(next, points); return heard.mock.calls.length; }; expect(onDismiss).not.toHaveBeenCalled(); swipe(target, slowly([0, 0], [200, 0]));
    expect(asked(slowly([0, 0], [150, 0]))).toBe(0); expect(asked(slowly([0, 0], [160, 0]))).toBe(1); expect(asked([[0, 0, 0], [30, 0, 40], [60, 0, 80]])).toBe(1); expect(asked([[0, 0, 0], [20, 0, 50], [36, 0, 80]])).toBe(0); expect(asked([[0, 0, 0], [300, 0, 300], [250, 0, 380]])).toBe(0); expect(asked([[0, 0, 0], [60, 0, 80], [60, 0, 400]])).toBe(0);
  });
  it('[SWIPE-10] gives up when the finger first moves across, so that the content scrolls', () => {
    const { element, target, onDismiss } = drawer(); swipe(target, [[0, 0, 0], [4, 11, 50], [300, 11, 200]]); swipe(target, [[0, 0, 0], [12, 12, 50], [300, 12, 200]]); expect(onDismiss).not.toHaveBeenCalled(); expect(element.hasAttribute('style')).toBe(false); swipe(target, [[0, 0, 0], [12, 11, 50], [300, 12, 200]]); expect(onDismiss).toHaveBeenCalledTimes(1);
  });
  it('[SWIPE-11] comes back when the application keeps it open, when the touch is taken over, and with a second finger', () => {
    const onDismiss = vi.fn(() => false); const { element, target } = drawer({ onDismiss }); swipe(target, slowly([0, 0], [300, 0])); expect(onDismiss).toHaveBeenCalledTimes(1); expect(element.hasAttribute('style')).toBe(false); expect(swiping(element)).toBe(false);
    send(target, 'pointerdown', [0, 0, 0]); send(target, 'pointermove', [300, 0, 100]); send(target, 'pointercancel', [300, 0, 150]); expect(element.hasAttribute('style')).toBe(false); send(target, 'pointerdown', [0, 0, 0]); send(target, 'pointermove', [300, 0, 100]); send(target, 'pointerdown', [0, 0, 150], { pointerId: 2 }); expect(element.hasAttribute('style')).toBe(false); expect(onDismiss).toHaveBeenCalledTimes(1);
  });
  it('[SWIPE-11] leaves for the duration of the stylesheet, and is back in its place when it stays in the page', () => {
    const { element, target, onDismiss } = drawer(); element.style.setProperty('--hw-duration-fast', '.2s'); swipe(target, slowly([0, 0], [200, 0])); expect(onDismiss.mock.calls[0]![0].type).toBe('pointerup'); expect(offset(element)).toBe('400px'); expect(swiping(element)).toBe(false);
    // A press while it leaves begins nothing.
    swipe(target, slowly([0, 0], [100, 0])); expect(offset(element)).toBe('400px'); vi.advanceTimersByTime(199); expect(offset(element)).toBe('400px'); vi.advanceTimersByTime(1); expect(offset(element)).toBe('');
    const plain = drawer(); swipe(plain.target, slowly([0, 0], [450, 0])); expect(offset(plain.element)).toBe('450px'); vi.advanceTimersByTime(120); expect(plain.element.hasAttribute('style')).toBe(false);
  });
  it('[SWIPE-11] with reduced motion it still follows the finger, and leaves without a movement', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)' })); const { element, target, onDismiss } = drawer(); send(target, 'pointerdown', [0, 0, 0]); send(target, 'pointermove', [200, 0, 1000]); expect(offset(element)).toBe('200px'); send(target, 'pointerup', [200, 0, 2000]); expect(onDismiss).toHaveBeenCalledTimes(1); expect(offset(element)).toBe('200px'); vi.advanceTimersByTime(120); expect(element.hasAttribute('style')).toBe(false);
  });
  it('[SWIPE-13] asks the stylesheet at every press for its edge, and has no swipe where that names none', () => {
    const { element, target, onDismiss } = drawer({ edge: undefined }); const canStart = vi.fn(() => true); const all = () => { for (const [x, y] of [[300, 0], [-300, 0], [0, 150], [0, -150]] as const) { swipe(target, slowly([500, 500], [500 + x, 500 + y])); vi.advanceTimersByTime(120); } return onDismiss.mock.calls.splice(0).length; };
    for (const word of ['', 'none', 'middle']) { element.style.setProperty('--_hw-swipe-edge', word); expect(all(), word).toBe(0); }
    for (const word of ['start', 'end', 'top', 'bottom']) { element.style.setProperty('--_hw-swipe-edge', word); expect(all(), word).toBe(1); }
    // Without an edge there is nothing to ask the component, and with one it hears which it is.
    const other = drawer({ edge: () => undefined, canStart }); swipe(other.target, slowly([0, 0], [300, 0])); expect(canStart).not.toHaveBeenCalled(); const last = drawer({ canStart }); swipe(last.target, slowly([0, 0], [300, 0])); expect(canStart).toHaveBeenCalledWith(expect.objectContaining({ type: 'pointerdown' }), 'end');
  });
  it('[SWIPE-11] begins only where the component allows it, and leaves the mouse and the content that scrolls alone', () => {
    const { target, onDismiss } = drawer({ canStart: event => (event.target as Element).matches('h2') }, false, '<h2>Title</h2><p>Text</p>'); swipe(target.nextElementSibling!, slowly([0, 0], [300, 0])); swipe(target, slowly([0, 0], [300, 0]), { pointerType: 'mouse' }); expect(onDismiss).not.toHaveBeenCalled(); swipe(target, slowly([0, 0], [300, 0])); expect(onDismiss).toHaveBeenCalledTimes(1);
    const sheet = drawer({ edge: () => 'bottom' }, false, '<div style="overflow-y: auto"></div>'); size(sheet.target, { clientHeight: 100, scrollHeight: 500, scrollTop: 40 }); swipe(sheet.target, slowly([0, 0], [0, 150])); expect(sheet.onDismiss).not.toHaveBeenCalled(); (sheet.target as HTMLElement).scrollTop = 0; swipe(sheet.target, slowly([0, 0], [0, 150])); expect(sheet.onDismiss).toHaveBeenCalledTimes(1);
  });
  it('[SWIPE-11] begins on the element only, and not on the backdrop of a dialog, which has the dialog as its target', () => {
    const { element, onDismiss } = drawer(); giveBox(element, { left: 400, top: 0, width: 400, height: 600 });
    swipe(element, slowly([100, 300], [390, 300])); expect(onDismiss).not.toHaveBeenCalled(); swipe(element, slowly([410, 300], [700, 300])); expect(onDismiss).toHaveBeenCalledTimes(1);
    // An element without a layout, as in the tests of the adapters, has no place beside it.
    const plain = drawer(); swipe(plain.element, slowly([100, 300], [400, 300])); expect(plain.onDismiss).toHaveBeenCalledTimes(1);
  });
  it('[SWIPE-11] opens nothing by accident when a swipe begins on a link', () => { const { target } = drawer({}, false, '<a href="#">Link</a>'); const heard = vi.fn(); target.addEventListener('click', heard); swipe(target, slowly([0, 0], [300, 0])); expect(click(target).defaultPrevented).toBe(true); expect(heard).not.toHaveBeenCalled(); });
  it('[SWIPE-12] ends at any moment, also while onDismiss runs, and leaves nothing behind', () => {
    const left = countListeners(); const during = drawer(); send(during.target, 'pointerdown', [0, 0, 0]); send(during.target, 'pointermove', [300, 0, 100]); during.stop(); during.stop(); expect(during.element.getAttributeNames()).toEqual([]);
    const leaving = drawer(); swipe(leaving.target, slowly([0, 0], [300, 0])); leaving.stop(); expect(leaving.element.getAttributeNames()).toEqual([]);
    let stop: () => void = () => {}; const built = drawer({ onDismiss: () => { stop(); return true; } }); stop = built.stop; swipe(built.target, slowly([0, 0], [300, 0])); expect(built.element.getAttributeNames()).toEqual([]);
    expect(left()).toEqual(['window:click', 'window:pointerdown', 'window:keydown']); vi.advanceTimersByTime(400); expect(left()).toEqual([]); expect(vi.getTimerCount()).toBe(0);
  });
});
