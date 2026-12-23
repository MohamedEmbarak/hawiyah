import { act, StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ToastRegion } from './src/index.js';
import type { ToastMessage } from './src/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); vi.useRealTimers(); document.body.replaceChildren(); vi.restoreAllMocks(); });
async function mount(node: ReactNode) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const render = (next: ReactNode) => act(() => root.render(next));
  await render(node); return { container, render };
}
const texts = { label: 'Notifications', getDismissLabel: 'Dismiss {title}' };
const saved: ToastMessage = { id: 'saved', title: 'Saved', message: 'Your draft was saved.', tone: 'success' };
const failed: ToastMessage = { id: 'failed', title: 'Payment failed', message: 'Try again.', tone: 'danger', urgent: true };

it('[TOAST-NEW-01] both groups announce what is added and nothing else, also while they are empty, and a message is read as a whole', async () => {
  const { container, render } = await mount(<ToastRegion {...texts} messages={[]} />);
  const groups = () => [...container.querySelectorAll('[data-hw-live]')].map(group => ['role', 'aria-live', 'aria-atomic', 'aria-relevant'].map(name => group.getAttribute(name)).join(' ')).sort();
  const expected = ['alert assertive false additions text', 'status polite false additions text'];
  expect(groups()).toEqual(expected); const before = [...container.querySelectorAll('[data-hw-live]')];
  await render(<ToastRegion {...texts} messages={[saved, failed]} />);
  expect(groups()).toEqual(expected); expect([...container.querySelectorAll('[data-hw-live]')]).toEqual(before);
  expect([...container.querySelectorAll('.hw-toast-content')].map(content => content.getAttribute('aria-atomic'))).toEqual(['true', 'true']);
  expect(warn).not.toHaveBeenCalled();
});

it('[TOAST-TIME-20] reports the message whose time is over, as the dismiss button does, and leaves its removal to the application', async () => {
  vi.useFakeTimers(); const onDismiss = vi.fn(); const messages = [saved, { ...saved, id: 'longer', duration: 9000 }, { ...saved, id: 'kept', duration: null }, failed];
  const { container, render } = await mount(<ToastRegion {...texts} messages={messages} duration={6000} onDismiss={onDismiss} />); const passed = (time: number) => act(() => vi.advanceTimersByTime(time));
  await passed(5999); expect(onDismiss).not.toHaveBeenCalled(); await passed(1); expect(onDismiss.mock.calls).toEqual([['saved']]); expect(container.querySelectorAll('.hw-toast')).toHaveLength(4);
  await render(<ToastRegion {...texts} messages={messages.slice(1)} duration={6000} onDismiss={onDismiss} />); await passed(600_000); expect(onDismiss.mock.calls).toEqual([['saved'], ['longer']]);
});

it('[TOAST-TIME-21] with a handler of its own the end of the time is told apart from a dismissal; without any handler nothing leaves', async () => {
  vi.useFakeTimers(); const onDismiss = vi.fn(); const onExpire = vi.fn(); const passed = (time: number) => act(() => vi.advanceTimersByTime(time));
  const { container, render } = await mount(<ToastRegion {...texts} messages={[saved]} duration={6000} onDismiss={onDismiss} onExpire={onExpire} />);
  await act(() => container.querySelector<HTMLButtonElement>('[data-hw-dismiss]')!.click()); expect([onDismiss.mock.calls, onExpire.mock.calls]).toEqual([[['saved']], []]);
  await passed(6000); expect([onDismiss.mock.calls, onExpire.mock.calls]).toEqual([[['saved']], [['saved']]]);
  await render(<ToastRegion {...texts} messages={[{ ...saved, id: 'other' }]} duration={6000} />); expect(vi.getTimerCount()).toBe(0);
  // Without the button a message can still leave by itself.
  await render(<ToastRegion {...texts} messages={[{ ...saved, id: 'other' }]} duration={6000} onExpire={onExpire} />); expect(container.querySelector('button')).toBeNull(); await passed(6000); expect(onExpire).toHaveBeenLastCalledWith('other');
});

it('[TOAST-TIME-22] no time runs on the server, and none is left when the region goes', async () => {
  vi.useFakeTimers(); const onDismiss = vi.fn(); const node = <ToastRegion {...texts} messages={[saved]} duration={6000} onDismiss={onDismiss} />;
  const html = renderToString(node); expect(vi.getTimerCount()).toBe(0);
  const container = document.createElement('div'); container.innerHTML = html; document.body.append(container); const root = await act(() => hydrateRoot(container, <StrictMode>{node}</StrictMode>));
  expect(container.innerHTML).toBe(html); await act(() => vi.advanceTimersByTime(6000)); expect(onDismiss.mock.calls).toEqual([['saved']]);
  await act(() => root.render(<ToastRegion {...texts} messages={[{ ...saved, message: 'Saved again.' }]} duration={6000} onDismiss={onDismiss} />)); await act(() => root.unmount()); vi.advanceTimersByTime(600_000); expect(onDismiss).toHaveBeenCalledTimes(1);
});
