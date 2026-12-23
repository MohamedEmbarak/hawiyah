import { vi } from 'vitest';

/** The boxes that jsdom does not have. A function is asked at every measurement. */
export interface Box { left: number; top: number; width: number; height: number }
export const rect = ({ left, top, width, height }: Box) => ({ left, top, width, height, x: left, y: top, right: left + width, bottom: top + height, toJSON: () => ({}) }) as DOMRect;
export function giveBox(element: Element, box: Box | (() => Box)): void {
  const read = () => typeof box === 'function' ? box() : box;
  element.getBoundingClientRect = () => rect(read());
  for (const [name, size] of [['offsetWidth', 'width'], ['offsetHeight', 'height']] as const) Object.defineProperty(element, name, { configurable: true, get: () => Math.round(read()[size]) });
}

/** The size of the window without scroll bars, with its height above the on-screen keyboard. */
export function giveWindow(width: number, height: number): { width: number; height: number } {
  const size = { width, height };
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockImplementation(() => size.width); vi.spyOn(document.documentElement, 'clientHeight', 'get').mockImplementation(() => size.height);
  return size;
}

type ObserverCallback = (entries: Array<{ target: Element; isIntersecting?: boolean }>) => void;
export class FakeObserver {
  static all: FakeObserver[] = [];
  targets: Element[] = [];
  options = new Map<Element, unknown>();
  constructor(readonly callback: ObserverCallback) { FakeObserver.all.push(this); }
  observe(target: Element, options?: unknown) { if (!this.targets.includes(target)) this.targets.push(target); this.options.set(target, options); }
  unobserve(target: Element) { this.targets = this.targets.filter(other => other !== target); }
  disconnect() { this.targets = []; }
}
export class FakeResizeObserver extends FakeObserver {}
export class FakeIntersectionObserver extends FakeObserver {}
/** Observers for jsdom, which has neither of the two. `vi.unstubAllGlobals()` takes them away again. */
export function stubObservers(): void { FakeObserver.all = []; vi.stubGlobal('ResizeObserver', FakeResizeObserver); vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver); }
/** Tells every observer of this kind that watches one of the elements. */
export function report(kind: typeof FakeResizeObserver | typeof FakeIntersectionObserver, targets: Element[], detail: { isIntersecting?: boolean } = {}): void {
  for (const observer of FakeObserver.all) { const seen = observer instanceof kind ? targets.filter(target => observer.targets.includes(target)) : []; if (seen.length) observer.callback(seen.map(target => ({ target, ...detail }))); }
}
/** How many elements are still watched. */
export const watched = () => FakeObserver.all.reduce((sum, { targets }) => sum + targets.length, 0);

/** Names the listeners that are left on every target, from this call on. */
export function countListeners(): () => string[] {
  const left: Array<{ target: EventTarget; type: string; listener: unknown; capture: boolean }> = [];
  const isCapture = (options: unknown) => typeof options === 'object' && options ? Boolean((options as AddEventListenerOptions).capture) : Boolean(options);
  const find = (target: EventTarget, type: string, listener: unknown, options: unknown) => left.findIndex(item => item.target === target && item.type === type && item.listener === listener && item.capture === isCapture(options));
  // The window of the test environment has the two functions on itself.
  for (const owner of [EventTarget.prototype, window]) {
    const { addEventListener, removeEventListener } = owner;
    vi.spyOn(owner, 'addEventListener').mockImplementation(function (this: EventTarget | undefined, type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions) {
      const target = this ?? window; if (find(target, type, listener, options) < 0) left.push({ target, type, listener, capture: isCapture(options) });
      addEventListener.call(target as Window, type, listener!, options);
    } as typeof addEventListener);
    vi.spyOn(owner, 'removeEventListener').mockImplementation(function (this: EventTarget | undefined, type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | EventListenerOptions) {
      const target = this ?? window; const index = find(target, type, listener, options); if (index >= 0) left.splice(index, 1);
      removeEventListener.call(target as Window, type, listener!, options);
    } as typeof removeEventListener);
  }
  return () => left.map(({ target, type }) => `${target === window ? 'window' : target === document ? 'document' : target instanceof Element ? target.localName : 'other'}:${type}`);
}

/** A window in which the stylesheet keeps the header of a shell in view where `data-sticky` names it. The header is 72px high,
 * and both side areas are longer than the window. */
export function giveShellLayout(): void {
  stubObservers();
  const sheet = document.createElement('style'); sheet.textContent = "[data-sticky='header'] > .hw-app-shell-header, [data-sticky='all'] > .hw-app-shell-header { position: sticky; }"; document.head.append(sheet);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { return rect({ left: 0, top: 0, width: 900, height: this.matches('.hw-app-shell-header') ? 72 : 0 }); });
  for (const [name, value] of [['clientHeight', 400], ['scrollHeight', 900]] as const) vi.spyOn(Element.prototype, name, 'get').mockImplementation(function (this: Element) { return this.matches('aside') ? value : 0; });
}
/** What `sticky` has written on the page: the height that is kept free at the top, and the tab stop of each side area. */
export const keptInView = () => [document.documentElement.style.getPropertyValue('--hw-sticky-offset'), ...Array.from(document.querySelectorAll('aside:not(:empty)'), side => side.getAttribute('tabindex'))];
