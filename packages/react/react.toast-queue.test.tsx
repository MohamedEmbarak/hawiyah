import { act, StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createToastQueue, ToastRegion, useToastQueue } from './src/index.js';
import type { ToastQueue } from './src/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let problems: ReturnType<typeof vi.spyOn>[];
beforeEach(() => { resetTextWarnings(); problems = [vi.spyOn(console, 'warn').mockImplementation(() => {}), vi.spyOn(console, 'error').mockImplementation(() => {})]; });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function Messages({ queue }: { queue: ToastQueue<ReactNode> }) { return <ToastRegion label="Notifications" getDismissLabel="Dismiss {title}" messages={useToastQueue(queue)} onDismiss={queue.dismiss} />; }
async function mount(queue: ToastQueue<ReactNode>) {
  const container = document.createElement('div'); document.body.append(container); const root = createRoot(container); roots.push(root); await act(() => root.render(<StrictMode><Messages queue={queue} /></StrictMode>)); return { container, root };
}
const ids = (container: Element) => [...container.querySelectorAll<HTMLElement>('.hw-toast')].map(toast => toast.dataset.hwToast);

it('[TOAST-QUEUE-10] shows what the queue shows; a dismissed message makes room for the next one, and the focus goes on', async () => {
  const queue = createToastQueue<ReactNode>({ limit: 2 }); queue.add({ id: 'a', message: 'a' }); const { container } = await mount(queue); expect(ids(container)).toEqual(['a']);
  await act(() => { queue.add({ id: 'b', message: 'b' }); queue.add({ id: 'c', message: 'c' }); queue.add({ id: 'urgent', message: 'Failed', urgent: true }); }); expect(ids(container)).toEqual(['urgent', 'b', 'a']);
  const button = container.querySelector<HTMLButtonElement>('[data-hw-toast="b"] [data-hw-dismiss]')!; button.focus(); await act(() => button.click()); expect(ids(container)).toEqual(['urgent', 'c', 'a']); expect(document.activeElement).toBe(container.querySelector('[data-hw-toast="a"] [data-hw-dismiss]')); expect(queue.waiting).toBe(0);
});

it('[TOAST-QUEUE-11] a loading message has a ring in the place of its icon; its end is written where it stands and read once as a whole', async () => {
  const queue = createToastQueue<ReactNode>(); const { container } = await mount(queue); let finish!: () => void; const save = new Promise<void>(resolve => { finish = resolve; });
  await act(() => { queue.run(save, { pending: { title: 'Saving', message: 'One moment.' }, success: { title: 'Saved', message: 'Your draft was saved.', tone: 'success' }, error: { message: 'Failed' } }); });
  const toast = container.querySelector('.hw-toast')!, content = toast.querySelector('.hw-toast-content')!;
  expect(toast.firstElementChild!.outerHTML).toBe('<span aria-hidden="true" role="status" class="hw-spinner hw-toast-icon"></span>'); expect(toast.querySelector('.hw-icon.hw-toast-icon')).toBeNull(); expect(container.querySelector('[aria-busy]')).toBeNull(); expect(content.getAttribute('aria-atomic')).toBe('true');
  const changes: MutationRecord[] = []; const observer = new MutationObserver(records => changes.push(...records)); observer.observe(container, { childList: true, characterData: true, subtree: true });
  await act(async () => { finish(); await save; }); changes.push(...observer.takeRecords()); observer.disconnect();
  expect(container.querySelector('.hw-toast')).toBe(toast); expect(toast.querySelector('.hw-toast-content')).toBe(content); expect(content.innerHTML).toBe('<strong>Saved</strong><p>Your draft was saved.</p>'); expect(toast.firstElementChild!.getAttribute('data-icon')).toBe('checkmark-circle-02');
  // Beside the icon, which nobody hears, only the words have changed: no message was added.
  expect(changes.length).toBeGreaterThan(0); expect(changes.filter(({ target }) => target !== toast && !content.contains(target))).toEqual([]);
});

it('[TOAST-QUEUE-12] the server and the first render show no message, so the page of one visitor holds nothing of another', async () => {
  const queue = createToastQueue<ReactNode>(); queue.add({ id: 'a', message: 'For one visitor' }); const node = <Messages queue={queue} />; const html = renderToString(node); expect(html).not.toContain('visitor');
  const container = document.createElement('div'); container.innerHTML = html; document.body.append(container); const root = await act(() => hydrateRoot(container, node)); roots.push(root);
  expect(ids(container)).toEqual(['a']); for (const problem of problems) expect(problem).not.toHaveBeenCalled();
});

it('[TOAST-QUEUE-13] a region that goes leaves no listener at the queue', async () => {
  const queue = createToastQueue<ReactNode>(); let listeners = 0; const { subscribe } = queue; queue.subscribe = listener => { listeners += 1; const end = subscribe(listener); return () => { listeners -= 1; end(); }; };
  const { root } = await mount(queue); expect(listeners).toBe(1); await act(() => root.render(null)); expect(listeners).toBe(0); expect(() => queue.add({ message: 'later' })).not.toThrow();
});
