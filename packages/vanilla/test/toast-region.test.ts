import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createToastRegion } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); vi.restoreAllMocks(); });
const texts = { label: 'Notifications', getDismissLabel: 'Dismiss {title}' };
const toast = (id: string, attributes = '', content = '') => `<article class="hw-toast" data-hw-toast="${id}" ${attributes}><div class="hw-toast-content" ${content}><strong>${id}</strong><p>Text</p></div><button type="button" class="hw-button hw-toast-dismiss" data-hw-dismiss></button></article>`;
function setup(source: string) { document.body.innerHTML = source; return document.querySelector<HTMLElement>('.hw-toast-region')!; }
const atomic = (root: Element, selector: string) => [...root.querySelectorAll(selector)].map(node => node.getAttribute('aria-atomic'));

it('[TOAST-NEW-01] both groups announce what is added and nothing else, and a message is read as a whole, also one that is added later; destroy gives the markup back', async () => {
  const root = setup(`<section class="hw-toast-region"><div data-hw-live="assertive"></div><div data-hw-live="polite">${toast('one')}${toast('own', '', 'aria-atomic="false"')}</div></section>`); const before = root.outerHTML;
  const region = createToastRegion(root, texts);
  expect(atomic(root, '[data-hw-live]')).toEqual(['false', 'false']); expect(root.hasAttribute('aria-atomic')).toBe(false);
  // What the author wrote stays.
  expect(atomic(root, '.hw-toast-content')).toEqual(['true', 'false']);
  root.querySelector('[data-hw-live="polite"]')!.insertAdjacentHTML('afterbegin', toast('two')); await Promise.resolve();
  expect(atomic(root, '.hw-toast-content')).toEqual(['true', 'true', 'false']);
  const gone = root.querySelector('[data-hw-toast="two"]')!; gone.remove(); await Promise.resolve();
  expect(atomic(gone, '.hw-toast-content')).toEqual([null]);
  region.destroy(); expect(root.outerHTML).toBe(before); expect(warn).not.toHaveBeenCalled();
});

it('[TOAST-NEW-02] without groups the region itself is the live region; an authored value stays, and a region inside it is not touched', () => {
  const inner = '<div class="hw-toast-region"><div class="hw-toast-content">Inner</div></div>';
  const root = setup(`<section class="hw-toast-region">${toast('one')}${inner}</section>`); const before = root.outerHTML;
  const region = createToastRegion(root, texts);
  expect([root.getAttribute('role'), root.getAttribute('aria-live'), root.getAttribute('aria-atomic')]).toEqual(['status', 'polite', 'false']);
  expect(atomic(root, '.hw-toast-content')).toEqual(['true', null]); region.destroy(); expect(root.outerHTML).toBe(before);
  const own = setup(`<section class="hw-toast-region" aria-atomic="true"><div data-hw-live="polite" aria-atomic="true"></div></section>`); const kept = own.outerHTML;
  const other = createToastRegion(own, texts); expect([own.getAttribute('aria-atomic'), ...atomic(own, '[data-hw-live]')]).toEqual(['true', 'true']); other.destroy(); expect(own.outerHTML).toBe(kept);
});

it('[TOAST-TIME-20] a message whose time is over goes as if it had been dismissed; its own time wins over that of the region, and one without a number stays', () => {
  vi.useFakeTimers(); const events: unknown[] = []; const onDismiss = vi.fn();
  const root = setup(`<section class="hw-toast-region" data-hw-duration="6000"><div data-hw-live="assertive">${toast('urgent')}</div><div data-hw-live="polite">${toast('saved')}${toast('longer', 'data-hw-duration="9000"')}${toast('kept', 'data-hw-duration=""')}${toast('danger', 'data-tone="danger"')}${toast('pinned', 'data-hw-dismissible="false"')}<article data-hw-toast="link"><a href="/requests">Requests</a></article></div></section>`);
  root.addEventListener('hw:change', event => events.push((event as CustomEvent).detail)); const region = createToastRegion(root, { ...texts, onDismiss });
  const hidden = () => [...root.querySelectorAll<HTMLElement>('[data-hw-toast]')].filter(node => node.hidden).map(node => node.dataset.hwToast);
  vi.advanceTimersByTime(5999); expect(hidden()).toEqual([]); vi.advanceTimersByTime(1); expect(hidden()).toEqual(['saved']); vi.advanceTimersByTime(600_000);
  expect(hidden()).toEqual(['saved', 'longer']); expect(onDismiss.mock.calls).toEqual([['saved'], ['longer']]); expect(events).toEqual([{ dismiss: 'saved' }, { dismiss: 'longer' }]);
  region.destroy(); expect(hidden()).toEqual([]);
});

it('[TOAST-TIME-21] with the option onExpire the end of the time is told apart from a dismissal, and the option duration wins over the attribute', async () => {
  vi.useFakeTimers(); const events: unknown[] = []; const onDismiss = vi.fn(); const onExpire = vi.fn();
  const root = setup(`<section class="hw-toast-region" data-hw-duration="60000"><div data-hw-live="polite">${toast('one')}${toast('two')}</div></section>`); root.addEventListener('hw:change', event => events.push((event as CustomEvent).detail));
  const region = createToastRegion(root, { ...texts, duration: 6000, onDismiss, onExpire }); root.querySelector<HTMLButtonElement>('[data-hw-toast="one"] button')!.click();
  vi.advanceTimersByTime(3000); root.querySelector('[data-hw-live]')!.insertAdjacentHTML('afterbegin', toast('later')); await Promise.resolve(); vi.advanceTimersByTime(3000);
  expect([onDismiss.mock.calls, onExpire.mock.calls]).toEqual([[['one']], [['two']]]); vi.advanceTimersByTime(3000); expect(onExpire.mock.calls).toEqual([['two'], ['later']]);
  expect(events).toEqual([{ dismiss: 'one' }, { expire: 'two' }, { expire: 'later' }]); region.destroy();
});

it('[TOAST-TIME-22] no time is left after destroy, and a message that the page shows later counts from then', async () => {
  vi.useFakeTimers(); const root = setup(`<section class="hw-toast-region"><div data-hw-live="polite">${toast('one', 'hidden')}</div></section>`); const region = createToastRegion(root, { ...texts, duration: 6000 });
  vi.advanceTimersByTime(60_000); const one = root.querySelector<HTMLElement>('[data-hw-toast]')!; one.hidden = false; await Promise.resolve(); vi.advanceTimersByTime(5999); expect(one.hidden).toBe(false); vi.advanceTimersByTime(1); expect(one.hidden).toBe(true);
  one.hidden = false; await Promise.resolve(); expect(vi.getTimerCount()).toBe(1); region.destroy(); expect(vi.getTimerCount()).toBe(0);
});

const withAction = (id: string, action: string, own = '') => `<article class="hw-toast" data-hw-toast="${id}"><div class="hw-toast-content" ${own}><p>Request ${id} archived</p></div><div class="hw-toast-actions">${action}</div><button type="button" class="hw-button hw-toast-dismiss" data-hw-dismiss></button></article>`;
const undo = '<button type="button" class="hw-button" data-variant="outline" data-size="sm" data-hw-toast-action>Undo</button>';

it('[TOAST-ACTION-01] a button with data-hw-toast-action reports its message, which describes it, also in a message that is added later; a link only leads somewhere; destroy gives the markup back', async () => {
  vi.useFakeTimers(); const events: unknown[] = []; const onAction = vi.fn();
  const root = setup(`<section class="hw-toast-region" id="messages"><div data-hw-live="polite">${withAction('1042', undo)}${withAction('sent', '<a class="hw-link" href="/requests/1042" data-hw-toast-action>View request</a>', 'id="own"')}</div></section>`); const before = root.outerHTML;
  root.addEventListener('hw:change', event => events.push((event as CustomEvent).detail)); const region = createToastRegion(root, { ...texts, duration: 6000, onAction });
  root.querySelector('[data-hw-live]')!.insertAdjacentHTML('afterbegin', withAction('later one', undo)); await Promise.resolve(); const actions = [...root.querySelectorAll<HTMLElement>('[data-hw-toast-action]')];
  expect(actions.map(action => action.getAttribute('aria-describedby'))).toEqual(['messages-later%20one', 'messages-1042', 'own']); expect(actions.map(action => document.getElementById(action.getAttribute('aria-describedby')!)?.textContent)).toEqual(['Request later one archived', 'Request 1042 archived', 'Request sent archived']);
  actions[1]!.click(); actions[2]!.addEventListener('click', event => event.preventDefault()); actions[2]!.click(); expect(onAction.mock.calls).toEqual([['1042']]); expect(events).toEqual([{ action: '1042' }]);
  // A message with an action stays, and the action alone does not take it away.
  vi.advanceTimersByTime(600_000); expect(root.querySelectorAll('[data-hw-toast][hidden]')).toHaveLength(0);
  actions[0]!.closest('[data-hw-toast]')!.remove(); await Promise.resolve(); expect(actions[0]!.hasAttribute('aria-describedby')).toBe(false); region.destroy(); expect(root.outerHTML).toBe(before);
});

it('[TOAST-ACTION-02] when the application takes the message away after its action, the focus goes on to the next message', async () => {
  const root = setup(`<section class="hw-toast-region"><div data-hw-live="polite">${withAction('one', undo)}${withAction('two', undo)}</div></section>`); const region = createToastRegion(root, { ...texts, onAction: id => root.querySelector(`[data-hw-toast="${id}"]`)!.remove() });
  const [first] = root.querySelectorAll<HTMLElement>('[data-hw-toast-action]'); first!.focus(); first!.click(); await Promise.resolve(); expect(document.activeElement).toBe(root.querySelector('[data-hw-toast="two"] [data-hw-dismiss]')); region.destroy();
});

/** A field of the page that has the focus, and a key pressed where the focus is. Returns whether the key was used. */
const field = () => { const input = document.body.appendChild(document.createElement('input')); input.focus(); return input; };
const key = (name: string) => !document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));

it('[TOAST-KEY-20] the shortcut, as an option or an attribute, is written on the region and leads to the messages and back; after the last one the focus is where it was', () => {
  const source = (attribute = '') => `<section class="hw-toast-region" ${attribute}><div data-hw-live="polite">${toast('one')}${toast('two')}</div></section>`; let root = setup(source('data-hw-shortcut="F9"')); const before = root.outerHTML;
  const region = createToastRegion(root, { ...texts, shortcut: 'F8' }); const input = field(); const button = (id: string) => root.querySelector<HTMLElement>(`[data-hw-toast="${id}"] button`)!;
  expect(root.getAttribute('aria-keyshortcuts')).toBe('F8'); expect(key('F8')).toBe(true); expect(document.activeElement).toBe(root); expect(key('Escape')).toBe(true); expect(document.activeElement).toBe(input); expect(button('one').closest<HTMLElement>('.hw-toast')!.hidden).toBe(false); key('F8');
  button('one').focus(); button('one').click(); expect(document.activeElement).toBe(button('two')); button('two').click(); expect(document.activeElement).toBe(input); expect(key('F8')).toBe(false); region.destroy(); expect(root.outerHTML).toBe(before); expect(key('F8')).toBe(false);
  root = setup(source('data-hw-shortcut="F9"')); const other = createToastRegion(root, texts); expect(root.getAttribute('aria-keyshortcuts')).toBe('F9'); expect(key('F9')).toBe(true); expect(document.activeElement).toBe(root); other.destroy();
  root = setup(source()); const without = createToastRegion(root, texts); expect(root.hasAttribute('aria-keyshortcuts')).toBe(false); expect(key('F8')).toBe(false); without.destroy();
});
