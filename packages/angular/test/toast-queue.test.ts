import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import type { Signal } from '@angular/core';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { createToastQueue, toastMessages } from '@hawiyah/angular';
import type { HwToastMessage, HwToastQueue } from '@hawiyah/angular';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });
const template = '<hw-toast-region label="Notifications" getDismissLabel="Dismiss {title}" [messages]="messages()" (dismissed)="queue.dismiss($event)" />';
function mount(queue: HwToastQueue) { const messages: Signal<readonly HwToastMessage[]> = TestBed.runInInjectionContext(() => toastMessages(queue)); const first = messages(); return { first, ...page(template, { queue, messages }) }; }
const ids = (root: Element) => [...root.querySelectorAll<HTMLElement>('.hw-toast')].map(toast => toast.dataset.hwToast);

it('[TOAST-QUEUE-10] shows what the queue shows; a dismissed message makes room for the next one, and the focus goes on', () => {
  const queue = createToastQueue({ limit: 2 }); queue.add({ id: 'a', message: 'a' }); const { first, root, update } = mount(queue); expect(first).toEqual([]); update(); expect(ids(root)).toEqual(['a']);
  queue.add({ id: 'b', message: 'b' }); queue.add({ id: 'c', message: 'c' }); queue.add({ id: 'urgent', message: 'Failed', urgent: true }); update(); expect(ids(root)).toEqual(['urgent', 'b', 'a']);
  const button = root.querySelector<HTMLButtonElement>('[data-hw-toast="b"] [data-hw-dismiss]')!; button.focus(); button.click(); update(); expect(ids(root)).toEqual(['urgent', 'c', 'a']); expect(document.activeElement).toBe(root.querySelector('[data-hw-toast="a"] [data-hw-dismiss]')); expect(queue.waiting).toBe(0);
});

it('[TOAST-QUEUE-11] a loading message has a ring in the place of its icon; its end is written where it stands and read once as a whole', async () => {
  const queue = createToastQueue(); const { root, update } = mount(queue); let finish!: () => void; const save = new Promise<void>(resolve => { finish = resolve; });
  void queue.run(save, { pending: { title: 'Saving', message: 'One moment.' }, success: { title: 'Saved', message: 'Your draft was saved.', tone: 'success' }, error: { message: 'Failed' } }); update();
  const toast = root.querySelector('.hw-toast')!, content = toast.querySelector('.hw-toast-content')!, ring = toast.firstElementChild!;
  expect([...ring.classList].sort()).toEqual(['hw-spinner', 'hw-toast-icon']); expect([ring.getAttribute('aria-hidden'), ring.getAttribute('role'), ring.childElementCount]).toEqual(['true', 'status', 0]); expect(toast.querySelector('.hw-icon.hw-toast-icon')).toBeNull(); expect(root.querySelector('[aria-busy]')).toBeNull(); expect(content.getAttribute('aria-atomic')).toBe('true');
  const changes: MutationRecord[] = []; const observer = new MutationObserver(records => changes.push(...records)); observer.observe(root, { childList: true, characterData: true, subtree: true });
  finish(); await save; update(); changes.push(...observer.takeRecords()); observer.disconnect();
  expect(root.querySelector('.hw-toast')).toBe(toast); expect(toast.querySelector('.hw-toast-content')).toBe(content); expect(content.textContent).toBe('SavedYour draft was saved.'); expect(toast.firstElementChild!.getAttribute('data-icon')).toBe('checkmark-circle-02');
  // Beside the icon, which nobody hears, only the words have changed: no message was added.
  expect(changes.length).toBeGreaterThan(0); expect(changes.filter(({ target }) => target !== toast && !content.contains(target))).toEqual([]);
});

it('[TOAST-QUEUE-13] a component that goes leaves no listener at the queue', () => {
  const queue = createToastQueue(); let listeners = 0; const { subscribe } = queue; queue.subscribe = listener => { listeners += 1; const end = subscribe(listener); return () => { listeners -= 1; end(); }; };
  mount(queue); expect(listeners).toBe(1); TestBed.resetTestingModule(); expect(listeners).toBe(0);
});
