import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, shallowRef } from 'vue';
import type { App, VNodeChild } from 'vue';
import { resetTextWarnings } from '@hawiyah/core';
import { ToastRegion } from '../src/index.js';
import type { ToastMessage } from '../src/index.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); apps.push(app); app.mount(container); return container;
}
const texts = { label: 'Notifications', getDismissLabel: 'Dismiss {title}' };
const saved: ToastMessage = { id: 'saved', title: 'Saved', message: 'Your draft was saved.', tone: 'success' };
const failed: ToastMessage = { id: 'failed', title: 'Payment failed', message: 'Try again.', tone: 'danger', urgent: true };

it('[TOAST-NEW-01] both groups announce what is added and nothing else, also while they are empty, and a message is read as a whole', async () => {
  const messages = shallowRef<ToastMessage[]>([]); const container = mount(() => h(ToastRegion, { ...texts, messages: messages.value }));
  const groups = () => [...container.querySelectorAll('[data-hw-live]')].map(group => ['role', 'aria-live', 'aria-atomic', 'aria-relevant'].map(name => group.getAttribute(name)).join(' ')).sort();
  const expected = ['alert assertive false additions text', 'status polite false additions text'];
  expect(groups()).toEqual(expected); const before = [...container.querySelectorAll('[data-hw-live]')];
  messages.value = [saved, failed]; await nextTick();
  expect(groups()).toEqual(expected); expect([...container.querySelectorAll('[data-hw-live]')]).toEqual(before);
  expect([...container.querySelectorAll('.hw-toast-content')].map(content => content.getAttribute('aria-atomic'))).toEqual(['true', 'true']);
  expect(warn).not.toHaveBeenCalled();
});
