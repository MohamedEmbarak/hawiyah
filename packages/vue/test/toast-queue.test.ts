import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, defineComponent, effectScope, h, nextTick } from 'vue';
import type { App } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { createToastQueue, ToastRegion, useToastQueue } from '../src/index.js';
import type { ToastQueue } from '../src/index.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
const messagesOf = (queue: ToastQueue) => defineComponent({ setup() { const messages = useToastQueue(queue); return () => h(ToastRegion, { label: 'Notifications', getDismissLabel: 'Dismiss {title}', messages: messages.value, onDismiss: queue.dismiss }); } });
async function mount(queue: ToastQueue) {
  const container = document.createElement('div'); document.body.append(container); const app = createApp(messagesOf(queue)); apps.push(app); app.mount(container); await nextTick(); return { container, app };
}
const ids = (container: Element) => [...container.querySelectorAll<HTMLElement>('.hw-toast')].map(toast => toast.dataset.hwToast);

it('[TOAST-QUEUE-10] shows what the queue shows; a dismissed message makes room for the next one, and the focus goes on', async () => {
  const queue = createToastQueue({ limit: 2 }); queue.add({ id: 'a', message: 'a' }); const { container } = await mount(queue); expect(ids(container)).toEqual(['a']);
  queue.add({ id: 'b', message: 'b' }); queue.add({ id: 'c', message: 'c' }); queue.add({ id: 'urgent', message: 'Failed', urgent: true }); await nextTick(); expect(ids(container)).toEqual(['urgent', 'b', 'a']);
  const button = container.querySelector<HTMLButtonElement>('[data-hw-toast="b"] [data-hw-dismiss]')!; button.focus(); button.click(); await nextTick(); expect(ids(container)).toEqual(['urgent', 'c', 'a']); expect(document.activeElement).toBe(container.querySelector('[data-hw-toast="a"] [data-hw-dismiss]')); expect(queue.waiting).toBe(0);
});

it('[TOAST-QUEUE-11] a loading message has a ring in the place of its icon; its end is written where it stands and read once as a whole', async () => {
  const queue = createToastQueue(); const { container } = await mount(queue); let finish!: () => void; const save = new Promise<void>(resolve => { finish = resolve; });
  queue.run(save, { pending: { title: 'Saving', message: 'One moment.' }, success: { title: 'Saved', message: 'Your draft was saved.', tone: 'success' }, error: { message: 'Failed' } }); await nextTick();
  const toast = container.querySelector('.hw-toast')!, content = toast.querySelector('.hw-toast-content')!, ring = toast.firstElementChild!;
  expect([...ring.classList].sort()).toEqual(['hw-spinner', 'hw-toast-icon']); expect([ring.getAttribute('aria-hidden'), ring.getAttribute('role'), ring.childElementCount]).toEqual(['true', 'status', 0]); expect(toast.querySelector('.hw-icon.hw-toast-icon')).toBeNull(); expect(container.querySelector('[aria-busy]')).toBeNull(); expect(content.getAttribute('aria-atomic')).toBe('true');
  const changes: MutationRecord[] = []; const observer = new MutationObserver(records => changes.push(...records)); observer.observe(container, { childList: true, characterData: true, subtree: true });
  finish(); await save; await nextTick(); changes.push(...observer.takeRecords()); observer.disconnect();
  expect(container.querySelector('.hw-toast')).toBe(toast); expect(toast.querySelector('.hw-toast-content')).toBe(content); expect(content.textContent).toBe('SavedYour draft was saved.'); expect(toast.firstElementChild!.getAttribute('data-icon')).toBe('checkmark-circle-02');
  // Beside the icon, which nobody hears, only the words have changed: no message was added.
  expect(changes.length).toBeGreaterThan(0); expect(changes.filter(({ target }) => target !== toast && !content.contains(target))).toEqual([]);
});

it('[TOAST-QUEUE-12] the server and the first render show no message, so the page of one visitor holds nothing of another', async () => {
  const queue = createToastQueue(); queue.add({ id: 'a', message: 'For one visitor' }); const component = messagesOf(queue); const html = await renderToString(createSSRApp(component)); expect(html).not.toContain('visitor');
  const container = document.createElement('div'); container.innerHTML = html; document.body.append(container); const app = createSSRApp(component); apps.push(app); app.mount(container); await nextTick(); expect(ids(container)).toEqual(['a']); expect(warn).not.toHaveBeenCalled();
});

it('[TOAST-QUEUE-13] a component or a scope that ends leaves no listener at the queue', async () => {
  const queue = createToastQueue(); let listeners = 0; const { subscribe } = queue; queue.subscribe = listener => { listeners += 1; const end = subscribe(listener); return () => { listeners -= 1; end(); }; };
  const { app } = await mount(queue); expect(listeners).toBe(1); app.unmount(); apps.length = 0; expect(listeners).toBe(0);
  // Outside of a component the messages are there at once.
  queue.add({ id: 'a', message: 'a' }); const scope = effectScope(); const messages = scope.run(() => useToastQueue(queue))!; expect(messages.value).toBe(queue.messages); queue.clear(); expect(messages.value).toEqual([]); scope.stop(); expect(listeners).toBe(0);
});
