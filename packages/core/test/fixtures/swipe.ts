// A finger in jsdom: the pointer events of a swipe, at places and times that the test decides.
export type Point = [x: number, y: number, time: number];

export function send(target: EventTarget, type: string, [clientX, clientY, time]: Point, options: PointerEventInit = {}): PointerEvent {
  const event = new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', pointerId: 1, button: 0, clientX, clientY, ...options });
  Object.defineProperty(event, 'timeStamp', { value: time }); target.dispatchEvent(event); return event;
}
/** The finger goes down on `target` and moves over the points. `lift` ends it at the last one. */
export function drag(target: EventTarget, points: Point[]): { lift(): void } {
  send(target, 'pointerdown', points[0]!); for (const point of points.slice(1)) send(target, 'pointermove', point);
  return { lift: () => { send(target, 'pointerup', points.at(-1)!); } };
}
/** Sideways over so many pixels, and slow enough that only the distance counts: 10 pixels take 100 milliseconds. */
export const slowly = (distance: number, from = 200): Point[] => Array.from({ length: Math.abs(distance) / 10 + 1 }, (_, step) => [from + Math.sign(distance) * step * 10, 50, step * 100]);
/** Gives an element the size that jsdom does not have. */
export const giveSize = (element: Element, sizes: Record<string, number>): void => { for (const [name, value] of Object.entries(sizes)) Object.defineProperty(element, name, { configurable: true, writable: true, value }); };
