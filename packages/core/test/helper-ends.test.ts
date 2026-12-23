import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createRovingFocus, observeFieldFocus, observeFormSubmit, observeReadonlySelect, observeRequiredMessage } from '../src/internal.js';

// Every helper of core returns what ends it. After that the page is as if it had never been there.
const listeners = new Set<string>(), timers = new Set<unknown>(), watching = new Set<object>();
const ids = new WeakMap<object, number>(); let count = 0;
const id = (value: unknown) => { if (typeof value !== 'object' && typeof value !== 'function' || !value) return String(value); if (!ids.has(value)) ids.set(value, ++count); return ids.get(value); };
const slot = (target: EventTarget, type: string, listener: unknown, options?: boolean | AddEventListenerOptions) => `${id(target)} ${type} ${id(listener)} ${typeof options === 'object' ? Boolean(options.capture) : Boolean(options)}`;
class Watcher { constructor(readonly run: () => void) {} observe() { watching.add(this); } disconnect() { watching.delete(this); } unobserve() {} takeRecords() { return []; } }

beforeEach(() => {
  listeners.clear(); timers.clear(); watching.clear();
  const view = document.defaultView!, add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener, set = view.setTimeout, clear = view.clearTimeout;
  vi.spyOn(EventTarget.prototype, 'addEventListener').mockImplementation(function (this: EventTarget, ...[type, listener, options]: Parameters<EventTarget['addEventListener']>) { listeners.add(slot(this, type, listener, options)); add.call(this, type, listener, options); });
  vi.spyOn(EventTarget.prototype, 'removeEventListener').mockImplementation(function (this: EventTarget, ...[type, listener, options]: Parameters<EventTarget['removeEventListener']>) { listeners.delete(slot(this, type, listener, options)); remove.call(this, type, listener, options); });
  // jsdom has timers of its own, for the selection for example.
  vi.spyOn(view, 'setTimeout').mockImplementation(((run: () => void, wait?: number) => { const ours = /core[\\/]src/.test(new Error().stack ?? ''), timer = set.call(view, () => { timers.delete(timer); run(); }, wait); if (ours) timers.add(timer); return timer; }) as typeof view.setTimeout);
  vi.spyOn(view, 'clearTimeout').mockImplementation(timer => { timers.delete(timer); clear.call(view, timer); });
  for (const name of ['MutationObserver', 'ResizeObserver']) Object.defineProperty(view, name, { configurable: true, writable: true, value: Watcher });
  document.body.innerHTML = `<form><div id="field"><button id="one" type="button">One</button><button id="two" type="button" tabindex="0">Two</button>
    <select id="city" required data-hw-readonly="true"><option value="">-</option><option value="a">A</option></select><input id="yes" type="checkbox" required></div><button id="send" type="button">Send</button></form>`;
});
afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren(); });

const element = <T extends HTMLElement = HTMLElement>(name: string) => document.getElementById(name) as T;
const press = (type: string) => element('send').dispatchEvent(new MouseEvent(type, { bubbles: true, buttons: type === 'mousedown' ? 1 : 0 }));

it.each([
  ['createRovingFocus', () => createRovingFocus(element('field')), () => { element('two').focus(); }],
  ['observeRequiredMessage', () => observeRequiredMessage([element<HTMLSelectElement>('city'), element<HTMLInputElement>('yes')], () => 'Choose'), () => { element('yes').click(); }],
  ['observeReadonlySelect', () => observeReadonlySelect(element('city')), () => { element('city').focus(); }],
  ['observeFormSubmit', () => observeFormSubmit(element('city'), () => {}), () => { element<HTMLButtonElement>('send').form!.requestSubmit(); }],
  // The press has ended, and what follows the click still waits in a timer.
  ['observeFieldFocus', () => observeFieldFocus(element('field'), { release() {}, leave() {} }), () => { element('one').focus(); press('mousedown'); element('send').focus(); press('mouseup'); expect(timers.size).toBe(1); }],
  ['observeFieldFocus during a press', () => observeFieldFocus(element('field'), { release() {}, leave() {} }), () => { element('one').focus(); press('mousedown'); }],
])('[HELPER-END-01] %s leaves no listener, observer, timer or attribute, and can be ended twice', async (_name, begin, use) => {
  const authored = document.body.innerHTML, validity = () => [...document.querySelectorAll('input, select')].map(control => (control as HTMLInputElement).validity.customError);
  const helper = begin(); expect(listeners.size).toBeGreaterThan(0);
  use(); await Promise.resolve();
  helper.destroy(); helper.destroy();
  expect([...listeners]).toEqual([]); expect(watching.size).toBe(0); expect(timers.size).toBe(0);
  expect(document.body.innerHTML).toBe(authored); expect(validity()).toEqual([false, false]);
});
