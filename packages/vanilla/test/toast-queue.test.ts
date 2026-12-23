import { createToastQueue, resetTextWarnings } from '@hawiyah/core';
import type { ToastMessage } from '@hawiyah/core';
import { lockPageScroll } from '@hawiyah/core/internal';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createToastRegion } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); vi.restoreAllMocks(); });
const texts = { label: 'Notifications', getDismissLabel: 'Dismiss {title}' };
function setup(source = '<section class="hw-toast-region"></section>') { document.body.innerHTML = source; return document.querySelector<HTMLElement>('.hw-toast-region')!; }
const ids = (root: Element) => [...root.querySelectorAll<HTMLElement>('.hw-toast')].map(toast => toast.dataset.hwToast);

it('[TOAST-QUEUE-10] writes what the queue shows; a dismissed message leaves the queue, makes room for the next one, and the focus goes on; destroy gives the markup back', () => {
  const queue = createToastQueue({ limit: 2 }); queue.add({ id: 'a', message: 'a' }); const root = setup(); const before = root.outerHTML; const events: unknown[] = []; const onDismiss = vi.fn(() => { expect(queue.messages.map(({ id }) => id)).not.toContain('b'); });
  root.addEventListener('hw:change', event => events.push((event as CustomEvent).detail)); const region = createToastRegion(root, { ...texts, queue, onDismiss }); expect(ids(root)).toEqual(['a']);
  expect([...root.children].map(group => [group.getAttribute('role'), group.getAttribute('data-hw-live'), group.getAttribute('aria-atomic')])).toEqual([['alert', 'assertive', 'false'], ['status', 'polite', 'false']]);
  queue.add({ id: 'b', message: 'b' }); queue.add({ id: 'c', message: 'c' }); queue.add({ id: 'urgent', message: 'Failed', urgent: true }); expect(ids(root)).toEqual(['urgent', 'b', 'a']);
  const button = root.querySelector<HTMLButtonElement>('[data-hw-toast="b"] [data-hw-dismiss]')!; expect(button.getAttribute('aria-label')).toBe('Dismiss b'); button.focus(); button.click();
  expect(ids(root)).toEqual(['urgent', 'c', 'a']); expect(document.activeElement).toBe(root.querySelector('[data-hw-toast="a"] [data-hw-dismiss]')); expect(onDismiss.mock.calls).toEqual([['b']]); expect(events).toEqual([{ dismiss: 'b' }]);
  region.dismiss('a'); expect(ids(root)).toEqual(['urgent', 'c']); expect(queue.messages).toHaveLength(2);
  region.destroy(); expect(root.outerHTML).toBe(before); queue.add({ id: 'later', message: 'later' }); expect(root.outerHTML).toBe(before); expect(warn).not.toHaveBeenCalled();
});

it('[TOAST-QUEUE-11] a loading message has a ring in the place of its icon; its end is written where it stands and read once as a whole', async () => {
  const queue = createToastQueue(); const root = setup(); const region = createToastRegion(root, { ...texts, queue }); let finish!: () => void; const save = new Promise<void>(resolve => { finish = resolve; });
  queue.run(save, { pending: { title: 'Saving', message: 'One moment.' }, success: { title: 'Saved', message: 'Your draft was saved.', tone: 'success' }, error: { message: 'Failed' } });
  const toast = root.querySelector('.hw-toast')!, content = toast.querySelector('.hw-toast-content')!, button = toast.querySelector<HTMLElement>('[data-hw-dismiss]')!; button.focus();
  expect(toast.firstElementChild!.outerHTML).toBe('<span class="hw-spinner hw-toast-icon" role="status" aria-hidden="true"></span>'); expect(toast.querySelector('.hw-icon.hw-toast-icon')).toBeNull(); expect(root.querySelector('[aria-busy]')).toBeNull(); expect(content.getAttribute('aria-atomic')).toBe('true'); expect(button.getAttribute('aria-label')).toBe('Dismiss Saving');
  const changes: MutationRecord[] = []; const observer = new MutationObserver(records => changes.push(...records)); observer.observe(root, { childList: true, characterData: true, subtree: true });
  finish(); await save; changes.push(...observer.takeRecords()); observer.disconnect();
  expect(root.querySelector('.hw-toast')).toBe(toast); expect(toast.querySelector('.hw-toast-content')).toBe(content); expect(content.innerHTML).toBe('<strong>Saved</strong><p>Your draft was saved.</p>'); expect(toast.firstElementChild!.getAttribute('data-icon')).toBe('checkmark-circle-02'); expect(document.activeElement).toBe(button); expect(button.getAttribute('aria-label')).toBe('Dismiss Saved');
  // Beside the icon, which nobody hears, only the words have changed: no message was added.
  expect(changes.length).toBeGreaterThan(0); expect(changes.filter(({ target }) => target !== toast && !content.contains(target))).toEqual([]); region.destroy();
});

it('[TOAST-QUEUE-14] a text that looks like markup stays a text, in every place', () => {
  const text = '<img src="x" onerror="alert(1)"><b>bold</b>'; const queue = createToastQueue(); const root = setup();
  const region = createToastRegion(root, { ...texts, queue, getToneLabel: tone => `<i>${tone}</i>` }); queue.add({ id: '"><b>', title: text, message: text, action: { label: text } });
  expect(root.querySelector('img, b, i')).toBeNull(); expect([...root.querySelectorAll('strong, p, [data-hw-toast-action]')].map(node => node.textContent)).toEqual([text, text, text]); expect(root.querySelector('.hw-sr-only')!.textContent).toBe('<i>info</i> '); expect(root.querySelector('[data-hw-dismiss]')!.getAttribute('aria-label')).toBe(`Dismiss ${text}`); region.destroy();
});

it('[TOAST-QUEUE-15] every field of a message is written, changed and taken back in place', () => {
  const queue = createToastQueue(); const root = setup('<section class="hw-toast-region" id="news"></section>'); const onAction = vi.fn(); const region = createToastRegion(root, { ...texts, queue, onAction });
  const add = (message: Omit<ToastMessage, 'id'>) => { queue.add({ id: 'a', ...message }); return root.querySelector('.hw-toast')!; };
  const toast = add({ message: 'Text' }); expect(toast.outerHTML).toBe('<article class="hw-toast" data-hw-toast="a" data-tone="info"><span class="hw-icon hw-toast-icon" data-icon="information-circle" aria-hidden="true"></span><div class="hw-toast-content" aria-atomic="true"><p>Text</p></div><button class="hw-button hw-toast-dismiss" type="button" data-variant="ghost" data-size="md" data-hw-dismiss="" aria-label="Dismiss Text"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></article>');
  expect(add({ title: 'Title', message: 'Text', tone: 'warning', icon: 'lock-password', action: { label: 'Undo' } })).toBe(toast); const undo = toast.querySelector<HTMLButtonElement>('button[data-hw-toast-action]')!; expect(toast.querySelector('.hw-toast-actions')!.outerHTML).toBe('<div class="hw-toast-actions"><button class="hw-button" type="button" data-variant="outline" data-size="sm" data-hw-toast-action="" aria-describedby="news-a">Undo</button></div>');
  expect([toast.getAttribute('data-tone'), toast.firstElementChild!.getAttribute('data-icon'), [...toast.children].map(({ className }) => className)]).toEqual(['warning', 'lock-password', ['hw-icon hw-toast-icon', 'hw-toast-content', 'hw-toast-actions', 'hw-button hw-toast-dismiss']]); undo.click(); expect(onAction.mock.calls).toEqual([['a']]);
  add({ message: 'Text', action: { label: 'Undo it' } }); expect(toast.querySelector('[data-hw-toast-action]')).toBe(undo); expect(undo.textContent).toBe('Undo it');
  add({ message: 'Text', icon: false, dismissible: false, action: { label: 'Requests', href: '/requests' } }); expect(toast.querySelector('.hw-toast-actions')!.innerHTML).toBe('<a class="hw-link" data-hw-toast-action="" href="/requests" aria-describedby="news-a">Requests</a>'); expect(toast.querySelector('button, .hw-toast-icon, strong')).toBeNull(); region.dismiss('a'); expect(queue.messages).toHaveLength(1);
  add({ message: 'Text', urgent: true }); expect(toast.parentElement!.getAttribute('role')).toBe('alert'); expect([...toast.children].map(({ localName }) => localName)).toEqual(['span', 'div', 'button']); region.destroy();
});

it('[TOAST-QUEUE-16] the time of a message counts as in the other adapters, and at its end the message leaves the queue', () => {
  vi.useFakeTimers(); const queue = createToastQueue({ limit: 5 }); const onExpire = vi.fn(); const root = setup(); const region = createToastRegion(root, { ...texts, queue, duration: 6000, onExpire });
  queue.add({ id: 'one', message: 'one' }); queue.add({ id: 'longer', message: 'longer', duration: 9000 }); queue.add({ id: 'busy', message: 'busy', loading: true }); queue.add({ id: 'pinned', message: 'pinned', dismissible: false }); queue.add({ id: 'undo', message: 'undo', action: { label: 'Undo' } });
  vi.advanceTimersByTime(6000); expect(ids(root)).toEqual(['undo', 'pinned', 'busy', 'longer']); vi.advanceTimersByTime(60_000); expect(queue.messages.map(({ id }) => id)).toEqual(['undo', 'pinned', 'busy']); expect(onExpire.mock.calls).toEqual([['one'], ['longer']]); region.destroy(); expect(vi.getTimerCount()).toBe(0);
});

it('[TOAST-QUEUE-17] groups and messages of the application stay beside those of the queue', () => {
  const root = setup('<div class="hw-toast-region"><div data-hw-live="polite" data-own><article class="hw-toast" data-hw-toast="own" data-hw-dismissible="false"><div class="hw-toast-content"><p>Own</p></div></article></div></div>'); const before = root.outerHTML; const queue = createToastQueue(); const region = createToastRegion(root, { ...texts, queue });
  queue.add({ id: 'a', message: 'a' }); queue.add({ id: 'b', message: 'b' }); expect(ids(root)).toEqual(['b', 'a', 'own']); expect([...root.children].map(group => [group.getAttribute('role'), group.hasAttribute('data-own')])).toEqual([['alert', false], ['status', true]]); expect(root.getAttribute('role')).toBe('region');
  region.destroy(); expect(root.outerHTML).toBe(before);
});

/** A dialog of the library that opens as a modal. The result closes it. */
function openModal(content: Element | string = '') { const dialog = document.createElement('dialog'); dialog.append(content); document.body.append(dialog); dialog.open = true; const release = lockPageScroll(dialog); return () => { dialog.open = false; release(); }; }

it('[TOAST-MODAL-10] a message that arrives while a dialog is open is shown one frame after it has closed, in the order of the queue; the visible one stays as it was', () => {
  vi.useFakeTimers(); const queue = createToastQueue(); const root = setup(); const region = createToastRegion(root, { ...texts, queue }); queue.add({ id: 'saved', message: 'Saved' }); const shown = () => [...root.querySelectorAll('.hw-toast p')].map(text => text.textContent);
  const element = root.querySelector('.hw-toast'); const close = openModal(); queue.add({ id: 'later', message: 'Later' }); queue.add({ id: 'failed', message: 'Failed', urgent: true }); queue.update('saved', { message: 'Saved again' }); expect(shown()).toEqual(['Saved']);
  close(); expect(shown()).toEqual(['Saved']); vi.advanceTimersToNextFrame(); expect(shown()).toEqual(['Failed', 'Later', 'Saved again']); expect(root.querySelector('[data-hw-toast="saved"]')).toBe(element);
  const closeAgain = openModal(); queue.add({ id: 'never', message: 'Never' }); region.destroy(); expect(root.childElementCount).toBe(0); closeAgain(); vi.advanceTimersToNextFrame(); expect(root.childElementCount).toBe(0); expect(warn).not.toHaveBeenCalled();
});

it('[TOAST-MODAL-11] the time of a message that waited starts when it is shown; a region inside the dialog does not wait, and markup of the application cannot', async () => {
  vi.useFakeTimers(); const onExpire = vi.fn(); const queue = createToastQueue(); const root = setup(); const region = createToastRegion(root, { ...texts, queue, duration: 6000, onExpire });
  const close = openModal(); queue.add({ id: 'saved', message: 'Saved' }); vi.advanceTimersByTime(60_000); expect(root.querySelector('.hw-toast')).toBeNull(); close(); vi.advanceTimersToNextFrame(); vi.advanceTimersByTime(5999); expect(onExpire).not.toHaveBeenCalled(); vi.advanceTimersByTime(1); expect(onExpire.mock.calls).toEqual([['saved']]);
  const closeAgain = openModal(root); queue.add({ id: 'copied', message: 'Copied' }); expect(ids(root)).toEqual(['copied']); closeAgain(); region.destroy();
  const own = setup('<section class="hw-toast-region"><div data-hw-live="polite"></div></section>'); const authored = createToastRegion(own, texts); const closeOwn = openModal(); own.firstElementChild!.insertAdjacentHTML('beforeend', '<article class="hw-toast" data-hw-toast="a"></article>'); await Promise.resolve(); expect(ids(own)).toEqual(['a']); closeOwn(); authored.destroy();
});
