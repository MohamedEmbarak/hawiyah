import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, reactive, shallowRef } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { lockPageScroll } from '@hawiyah/core/internal';
import { ToastRegion } from '../src/index.js';
import type { ToastMessage } from '../src/index.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); vi.useRealTimers(); document.body.replaceChildren(); vi.restoreAllMocks(); });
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

it('[TOAST-TIME-20] reports the message whose time is over, as the dismiss button does, and leaves its removal to the application', async () => {
  vi.useFakeTimers(); const onDismiss = vi.fn(); const messages = shallowRef<ToastMessage[]>([saved, { ...saved, id: 'longer', duration: 9000 }, { ...saved, id: 'kept', duration: null }, failed]);
  const container = mount(() => h(ToastRegion, { ...texts, messages: messages.value, duration: 6000, onDismiss })); const passed = async (time: number) => { vi.advanceTimersByTime(time); await nextTick(); };
  await passed(5999); expect(onDismiss).not.toHaveBeenCalled(); await passed(1); expect(onDismiss.mock.calls).toEqual([['saved']]); expect(container.querySelectorAll('.hw-toast')).toHaveLength(4);
  messages.value = messages.value.slice(1); await nextTick(); await passed(600_000); expect(onDismiss.mock.calls).toEqual([['saved'], ['longer']]);
});

it('[TOAST-TIME-21] with a listener of its own the end of the time is told apart from a dismissal; without any listener nothing leaves', async () => {
  vi.useFakeTimers(); const onDismiss = vi.fn(); const onExpire = vi.fn(); const passed = async (time: number) => { vi.advanceTimersByTime(time); await nextTick(); };
  const state = shallowRef({ messages: [saved], listeners: { onDismiss, onExpire } as object }); const container = mount(() => h(ToastRegion, { ...texts, messages: state.value.messages, duration: 6000, ...state.value.listeners }));
  container.querySelector<HTMLButtonElement>('[data-hw-dismiss]')!.click(); expect([onDismiss.mock.calls, onExpire.mock.calls]).toEqual([[['saved']], []]);
  await passed(6000); expect([onDismiss.mock.calls, onExpire.mock.calls]).toEqual([[['saved']], [['saved']]]);
  state.value = { messages: [{ ...saved, id: 'other' }], listeners: {} }; await nextTick(); expect(vi.getTimerCount()).toBe(0);
  // Without the button a message can still leave by itself.
  state.value = { messages: [{ ...saved, id: 'other' }], listeners: { onExpire } }; await nextTick(); expect(container.querySelector('button')).toBeNull(); await passed(6000); expect(onExpire).toHaveBeenLastCalledWith('other');
});

it('[TOAST-TIME-22] no time runs on the server, and none is left when the region goes', async () => {
  vi.useFakeTimers(); const onDismiss = vi.fn(); const messages = shallowRef([saved]); const render = () => h(ToastRegion, { ...texts, messages: messages.value, duration: 6000, onDismiss });
  const html = await renderToString(createSSRApp({ render })); expect(vi.getTimerCount()).toBe(0);
  const container = document.createElement('div'); container.innerHTML = html; document.body.append(container); const before = container.innerHTML; const app = createSSRApp({ render }); app.mount(container);
  expect(container.innerHTML).toBe(before); expect(warn).not.toHaveBeenCalled(); vi.advanceTimersByTime(6000); expect(onDismiss.mock.calls).toEqual([['saved']]);
  messages.value = [{ ...saved, message: 'Saved again.' }]; await nextTick(); expect(vi.getTimerCount()).toBe(1); app.unmount(); expect(vi.getTimerCount()).toBe(0);
});

const archived: ToastMessage = { id: 'archived', title: 'Request archived', message: 'Request 1042 is in the archive.', tone: 'success', action: { label: 'Undo' } };
const sent: ToastMessage = { id: 'sent', message: 'The request was sent.', action: { label: 'View request', href: '/requests/1042' } };
const describedBy = (action: Element) => document.getElementById(action.getAttribute('aria-describedby')!)?.textContent;

it('[TOAST-ACTION-01] an action is a button while it is handled and a link with href; its message describes it, and it reports the id', async () => {
  const onAction = vi.fn(); const both = [archived, { ...archived, id: 'other one', message: 'Request 1043 is in the archive.' }, sent]; const listeners = shallowRef<object>({});
  const container = mount(() => h(ToastRegion, { ...texts, id: 'messages', messages: both, ...listeners.value })); const actions = () => [...container.querySelectorAll<HTMLElement>('.hw-toast-actions > [data-hw-toast-action]')];
  expect(actions().map(action => action.outerHTML)).toEqual(['<a class="hw-link" href="/requests/1042" data-hw-toast-action="" aria-describedby="messages-sent">View request</a>']); expect(container.querySelectorAll('.hw-toast-actions')).toHaveLength(1); expect(container.querySelectorAll('.hw-toast-content[id]')).toHaveLength(1);
  listeners.value = { onAction }; await nextTick();
  expect(actions().map(action => [action.localName, action.getAttribute('type'), action.dataset.variant, action.dataset.size, action.textContent])).toEqual([['button', 'button', 'outline', 'sm', 'Undo'], ['button', 'button', 'outline', 'sm', 'Undo'], ['a', null, undefined, undefined, 'View request']]);
  expect(actions().map(describedBy)).toEqual(['Request archivedRequest 1042 is in the archive.', 'Request archivedRequest 1043 is in the archive.', 'The request was sent.']);
  actions()[1]!.click(); expect(onAction.mock.calls).toEqual([['other one']]);
  actions()[2]!.addEventListener('click', event => event.preventDefault()); actions()[2]!.click(); expect(onAction).toHaveBeenCalledTimes(1);
});

it('[TOAST-ACTION-02] when the application takes the message away after its action, the focus goes on to the next message', async () => {
  const messages = shallowRef([saved, archived, sent]); const container = mount(() => h(ToastRegion, { ...texts, messages: messages.value, onAction: () => {}, onDismiss: () => {} })); const undo = container.querySelector<HTMLElement>('[data-hw-toast="archived"] [data-hw-toast-action]')!;
  undo.focus(); undo.click(); await nextTick(); expect(document.activeElement).toBe(undo);
  messages.value = [saved, sent]; await nextTick(); expect(document.activeElement).toBe(container.querySelector('[data-hw-toast="sent"] [data-hw-dismiss]'));
});

const tones = ['info', 'success', 'warning', 'danger', 'neutral'] as const;
const icons = ['information-circle', 'checkmark-circle-02', 'alert-02', 'cancel-circle', 'minus-sign-circle'];

it('[TOAST-ICON-01] every variant shows the icon of the tone; a message names another one or none', () => {
  for (const variant of [undefined, 'inline', 'banner'] as const) {
    const container = mount(() => h(ToastRegion, { ...texts, variant, messages: [...tones.map(tone => ({ id: tone, message: tone, tone })), { id: 'plain', message: 'Without a tone' }, { id: 'own', message: 'Own icon', tone: 'success', icon: 'lock-password' }, { id: 'none', message: 'None', icon: false }] }));
    const toasts = [...container.querySelectorAll('.hw-toast')]; expect(toasts.map(toast => toast.firstElementChild!.getAttribute('data-icon'))).toEqual([...icons, 'information-circle', 'lock-password', null]);
    expect(toasts[0]!.firstElementChild!.outerHTML).toBe('<span class="hw-toast-icon hw-icon" data-icon="information-circle" aria-hidden="true"></span>'); expect(toasts.at(-1)!.querySelector('.hw-toast-icon')).toBeNull();
  }
  expect(warn).not.toHaveBeenCalled();
});

it('[TOAST-ICON-02] a word for the tone is heard before the message, and nothing asks for it', () => {
  const container = mount(() => h(ToastRegion, { ...texts, messages: [failed, { id: 'plain', message: 'Saved' }], getToneLabel: (tone: string) => `${tone}:` }));
  expect([...container.querySelectorAll('.hw-toast-content')].map(content => content.innerHTML.replaceAll('<!---->', ''))).toEqual(['<span class="hw-sr-only">danger: </span><strong>Payment failed</strong><p>Try again.</p>', '<span class="hw-sr-only">info: </span><p>Saved</p>']); expect(warn).not.toHaveBeenCalled();
});

/** A dialog of the library that opens as a modal. The result closes it. */
function openModal(content: Element | string = '') { const dialog = document.createElement('dialog'); dialog.append(content); document.body.append(dialog); dialog.open = true; const release = lockPageScroll(dialog); return () => { dialog.open = false; release(); }; }

it('[TOAST-MODAL-10] a message that arrives while a dialog is open is shown one frame after it has closed, in the order of the list; the visible one stays as it was', async () => {
  // The list and a message in it are changed in place, as Vue allows.
  vi.useFakeTimers(); const messages = reactive<ToastMessage[]>([{ ...saved }]); const container = mount(() => h(ToastRegion, { ...texts, messages: [...messages] })); const shown = () => [...container.querySelectorAll('.hw-toast strong')].map(title => title.textContent);
  const close = openModal(); messages.unshift(failed, { ...saved, id: 'later', title: 'Later' }); messages[2]!.title = 'Saved again'; await nextTick(); await nextTick(); expect(shown()).toEqual(['Saved']);
  close(); await nextTick(); expect(shown()).toEqual(['Saved']); vi.advanceTimersToNextFrame(); await nextTick(); expect(shown()).toEqual(['Payment failed', 'Later', 'Saved again']); expect(warn).not.toHaveBeenCalled();
});

it('[TOAST-MODAL-11] the time of a message that waited starts when it is shown, and a region inside the dialog does not wait', async () => {
  vi.useFakeTimers(); const onDismiss = vi.fn(); const messages = shallowRef<ToastMessage[]>([]); const container = mount(() => h(ToastRegion, { ...texts, messages: messages.value, duration: 6000, onDismiss }));
  const close = openModal(); messages.value = [saved]; await nextTick(); await nextTick(); vi.advanceTimersByTime(60_000); await nextTick(); expect(container.querySelector('.hw-toast')).toBeNull();
  close(); vi.advanceTimersToNextFrame(); await nextTick(); vi.advanceTimersByTime(5999); expect(onDismiss).not.toHaveBeenCalled(); vi.advanceTimersByTime(1); expect(onDismiss.mock.calls).toEqual([['saved']]);
  const others = shallowRef<ToastMessage[]>([]); const inside = mount(() => h(ToastRegion, { ...texts, messages: others.value, onDismiss })); const closeAgain = openModal(inside); others.value = [failed]; await nextTick(); await nextTick(); expect(inside.querySelectorAll('.hw-toast')).toHaveLength(1); closeAgain();
});

/** A field of the page that has the focus, and a key pressed where the focus is. Returns whether the key was used. */
const field = () => { const input = document.body.appendChild(document.createElement('input')); input.focus(); return input; };
const key = (name: string) => !document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));

it('[TOAST-KEY-20] the shortcut is written on the region and leads to the messages and back; after the last one the focus is where it was', async () => {
  const onDismiss = vi.fn(); const state = shallowRef<{ messages: ToastMessage[]; shortcut?: string }>({ messages: [saved, failed], shortcut: 'F8' }); const container = mount(() => h(ToastRegion, { ...texts, ...state.value, onDismiss })); const region = container.querySelector('.hw-toast-region')!; const input = field();
  expect(region.getAttribute('aria-keyshortcuts')).toBe('F8'); expect(key('F8')).toBe(true); expect(document.activeElement).toBe(region); expect(key('Escape')).toBe(true); expect(document.activeElement).toBe(input); expect(onDismiss).not.toHaveBeenCalled(); key('F8');
  const press = async (id: string, left: ToastMessage[]) => { const button = container.querySelector<HTMLElement>(`[data-hw-toast="${id}"] button`)!; button.focus(); button.click(); state.value = { messages: left, shortcut: 'F8' }; await nextTick(); };
  await press('failed', [saved]); expect(document.activeElement).toBe(container.querySelector('[data-hw-toast="saved"] button')); await press('saved', []); expect(document.activeElement).toBe(input); expect(key('F8')).toBe(false);
  state.value = { messages: [saved] }; await nextTick(); expect(region.hasAttribute('aria-keyshortcuts')).toBe(false); expect(key('F8')).toBe(false); expect(document.activeElement).toBe(input);
});
