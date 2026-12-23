/** One event of a finger, at a place and a time that the test decides. */
export function touch(target: EventTarget, type: string, [clientX, clientY, time]: readonly [x: number, y: number, time: number], options: PointerEventInit = {}): PointerEvent {
  const event = new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', pointerId: 1, button: 0, clientX, clientY, ...options });
  Object.defineProperty(event, 'timeStamp', { value: time }); target.dispatchEvent(event); return event;
}
/** A finger that comes down on `target`, moves by x and y within a second, which is slow, and lets go. */
export function swipe(target: EventTarget, x: number, y: number, options?: PointerEventInit): void {
  touch(target, 'pointerdown', [150, 150, 0], options);
  for (const step of [1, 2, 3, 4]) touch(target, 'pointermove', [150 + x * step / 4, 150 + y * step / 4, step * 250], options);
  touch(target, 'pointerup', [150 + x, 150 + y, 1000], options);
}
/** jsdom knows no layout: the size of the element that is pushed. */
export const giveSize = (element: Element, size: number) => Object.defineProperties(element, { offsetWidth: { configurable: true, value: size }, offsetHeight: { configurable: true, value: size } });
