import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { HwToastMessage } from '@hawiyah/angular';
import { lockPageScroll } from '@hawiyah/core/internal';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); vi.useRealTimers(); document.body.replaceChildren(); vi.restoreAllMocks(); });

const texts = 'label="Notifications" getDismissLabel="Dismiss {title}"';
const saved: HwToastMessage = { id: 'saved', title: 'Saved', message: 'Your draft was saved.', tone: 'success' };
const failed: HwToastMessage = { id: 'failed', title: 'Payment failed', message: 'Try again.', tone: 'danger', urgent: true };

it('[TOAST-NEW-01] both groups announce what is added and nothing else, also while they are empty, and a message is read as a whole', () => {
  const { root, update } = page(`<hw-toast-region ${texts} [messages]="messages" />`, { messages: [] as HwToastMessage[] });
  const groups = () => [...root.querySelectorAll('[data-hw-live]')].map(group => ['role', 'aria-live', 'aria-atomic', 'aria-relevant'].map(name => group.getAttribute(name)).join(' ')).sort();
  const expected = ['alert assertive false additions text', 'status polite false additions text'];
  expect(groups()).toEqual(expected); const before = [...root.querySelectorAll('[data-hw-live]')];
  update({ messages: [saved, failed] });
  expect(groups()).toEqual(expected); expect([...root.querySelectorAll('[data-hw-live]')]).toEqual(before);
  expect([...root.querySelectorAll('.hw-toast-content')].map(content => content.getAttribute('aria-atomic'))).toEqual(['true', 'true']);
});

it('[TOAST-TIME-20] reports the message whose time is over, as the dismiss button does, and leaves its removal to the application', () => {
  vi.useFakeTimers(); const dismissed: string[] = []; const messages: HwToastMessage[] = [saved, { ...saved, id: 'longer', duration: 9000 }, { ...saved, id: 'kept', duration: null }, failed];
  const { root, update } = page(`<hw-toast-region ${texts} [messages]="messages" [duration]="6000" (dismissed)="dismissed.push($event)" />`, { messages, dismissed });
  vi.advanceTimersByTime(5999); expect(dismissed).toEqual([]); vi.advanceTimersByTime(1); expect(dismissed).toEqual(['saved']); expect(root.querySelectorAll('.hw-toast')).toHaveLength(4);
  update({ messages: messages.slice(1) }); vi.advanceTimersByTime(600_000); expect(dismissed).toEqual(['saved', 'longer']);
});

it('[TOAST-TIME-21] with a listener of its own the end of the time is told apart from a dismissal; without any listener nothing leaves', () => {
  vi.useFakeTimers(); const events: string[] = [];
  const { root } = page(`<hw-toast-region ${texts} [messages]="messages" [duration]="6000" (dismissed)="events.push('dismissed ' + $event)" (expired)="events.push('expired ' + $event)" />`, { messages: [saved], events });
  root.querySelector<HTMLButtonElement>('[data-hw-dismiss]')!.click(); expect(events).toEqual(['dismissed saved']); vi.advanceTimersByTime(6000); expect(events).toEqual(['dismissed saved', 'expired saved']);
  const quiet = page(`<hw-toast-region ${texts} [messages]="messages" [duration]="6000" />`, { messages: [saved] }); expect(vi.getTimerCount()).toBe(0); expect(quiet.root.querySelector('button')).toBeNull();
  // Without the button a message can still leave by itself.
  const { root: timed } = page(`<hw-toast-region ${texts} [messages]="messages" [duration]="6000" (expired)="events.push($event)" />`, { messages: [saved], events }); expect(timed.querySelector('button')).toBeNull(); vi.advanceTimersByTime(6000); expect(events.at(-1)).toBe('saved');
});

it('[TOAST-TIME-22] no time is left when the region goes', () => {
  vi.useFakeTimers(); const { fixture } = page(`<hw-toast-region ${texts} [messages]="messages" [duration]="6000" (dismissed)="0" />`, { messages: [saved] }); expect(vi.getTimerCount()).toBeGreaterThan(0); fixture.destroy(); expect(vi.getTimerCount()).toBe(0);
});

const archived: HwToastMessage = { id: 'archived', title: 'Request archived', message: 'Request 1042 is in the archive.', tone: 'success', action: { label: 'Undo' } };
const sent: HwToastMessage = { id: 'sent', message: 'The request was sent.', action: { label: 'View request', href: '/requests/1042' } };
const describedBy = (action: Element) => document.getElementById(action.getAttribute('aria-describedby')!)?.textContent;

it('[TOAST-ACTION-01] an action is a button while it is handled and a link with href; its message describes it, and it reports the id', () => {
  const events: string[] = []; const both = [archived, { ...archived, id: 'other one', message: 'Request 1043 is in the archive.' }, sent]; const actions = (root: Element) => [...root.querySelectorAll<HTMLElement>('.hw-toast-actions > [data-hw-toast-action]')];
  const quiet = page(`<hw-toast-region ${texts} [messages]="messages" />`, { messages: both }).root;
  expect(actions(quiet).map(action => [action.localName, action.className, action.getAttribute('href'), action.textContent])).toEqual([['a', 'hw-link', '/requests/1042', 'View request']]); expect(quiet.querySelectorAll('.hw-toast-actions')).toHaveLength(1); expect(quiet.querySelectorAll('.hw-toast-content[id]')).toHaveLength(1);
  const { root } = page(`<hw-toast-region ${texts} [messages]="messages" (action)="events.push($event)" />`, { messages: both, events });
  expect(actions(root).map(action => [action.localName, action.getAttribute('type'), action.dataset.variant, action.dataset.size, action.textContent])).toEqual([['button', 'button', 'outline', 'sm', 'Undo'], ['button', 'button', 'outline', 'sm', 'Undo'], ['a', null, undefined, undefined, 'View request']]);
  expect(actions(root).map(describedBy)).toEqual(['Request archivedRequest 1042 is in the archive.', 'Request archivedRequest 1043 is in the archive.', 'The request was sent.']);
  actions(root)[1]!.click(); expect(events).toEqual(['other one']);
  actions(root)[2]!.addEventListener('click', event => event.preventDefault()); actions(root)[2]!.click(); expect(events).toHaveLength(1);
});

it('[TOAST-ACTION-02] when the application takes the message away after its action, the focus goes on to the next message', () => {
  const { root, update } = page(`<hw-toast-region ${texts} [messages]="messages" (action)="0" (dismissed)="0" />`, { messages: [saved, archived, sent] }); const undo = root.querySelector<HTMLElement>('[data-hw-toast="archived"] [data-hw-toast-action]')!;
  undo.focus(); undo.click(); update({}); expect(document.activeElement).toBe(undo);
  update({ messages: [saved, sent] }); expect(document.activeElement).toBe(root.querySelector('[data-hw-toast="sent"] [data-hw-dismiss]'));
});

const tones = ['info', 'success', 'warning', 'danger', 'neutral'] as const;
const icons = ['information-circle', 'checkmark-circle-02', 'alert-02', 'cancel-circle', 'minus-sign-circle'];

it('[TOAST-ICON-01] every variant shows the icon of the tone; a message names another one or none', () => {
  const messages: HwToastMessage[] = [...tones.map(tone => ({ id: tone, message: tone, tone })), { id: 'plain', message: 'Without a tone' }, { id: 'own', message: 'Own icon', tone: 'success', icon: 'lock-password' }, { id: 'none', message: 'None', icon: false }];
  for (const variant of [undefined, 'inline', 'banner']) {
    const { root } = page(`<hw-toast-region ${texts} [variant]="variant" [messages]="messages" />`, { variant, messages });
    const toasts = [...root.querySelectorAll('.hw-toast')]; expect(toasts.map(toast => toast.firstElementChild!.getAttribute('data-icon'))).toEqual([...icons, 'information-circle', 'lock-password', null]);
    const first = toasts[0]!.firstElementChild!; expect([...first.classList].sort()).toEqual(['hw-icon', 'hw-toast-icon']); expect(first.getAttribute('aria-hidden')).toBe('true'); expect(toasts.at(-1)!.querySelector('.hw-toast-icon')).toBeNull();
    // What is not given is not written.
    expect(root.querySelector('.hw-toast-region')!.getAttribute('data-variant')).toBe(variant ?? null);
  }
});

it('[TOAST-ICON-02] a word for the tone is heard before the message, and nothing asks for it', () => {
  const { root } = page(`<hw-toast-region ${texts} [messages]="messages" [getToneLabel]="word" />`, { messages: [failed, { id: 'plain', message: 'Saved' }] as HwToastMessage[], word: (tone: string) => `${tone}:` });
  expect([...root.querySelectorAll('.hw-toast-content')].map(content => content.innerHTML.replace(/<!--.*?-->/g, ''))).toEqual(['<span class="hw-sr-only">danger: </span><strong>Payment failed</strong><p>Try again.</p>', '<span class="hw-sr-only">info: </span><p>Saved</p>']);
});

/** A dialog of the library that opens as a modal. The result closes it. */
function openModal(content: Element | string = '') { const dialog = document.createElement('dialog'); dialog.append(content); document.body.append(dialog); dialog.open = true; const release = lockPageScroll(dialog); return () => { dialog.open = false; release(); }; }

it('[TOAST-MODAL-10] a message that arrives while a dialog is open is shown one frame after it has closed, in the order of the list; the visible one stays as it was', () => {
  vi.useFakeTimers(); const { root, update } = page(`<hw-toast-region ${texts} [messages]="messages" />`, { messages: [saved] }); const shown = () => [...root.querySelectorAll('.hw-toast strong')].map(title => title.textContent);
  const close = openModal(); update({ messages: [failed, { ...saved, id: 'later', title: 'Later' }, { ...saved, title: 'Saved again' }] }); update(); expect(shown()).toEqual(['Saved']);
  close(); update(); expect(shown()).toEqual(['Saved']); vi.advanceTimersToNextFrame(); update(); expect(shown()).toEqual(['Payment failed', 'Later', 'Saved again']);
});

it('[TOAST-MODAL-11] the time of a message that waited starts when it is shown, and a region inside the dialog does not wait', () => {
  vi.useFakeTimers(); const dismissed: string[] = []; const template = `<hw-toast-region ${texts} [messages]="messages" [duration]="6000" (dismissed)="dismissed.push($event)" />`; const { root, update } = page(template, { messages: [] as HwToastMessage[], dismissed });
  const close = openModal(); update({ messages: [saved] }); update(); vi.advanceTimersByTime(60_000); update(); expect(root.querySelector('.hw-toast')).toBeNull();
  close(); vi.advanceTimersToNextFrame(); update(); vi.advanceTimersByTime(5999); expect(dismissed).toEqual([]); vi.advanceTimersByTime(1); expect(dismissed).toEqual(['saved']);
  const inside = page(template, { messages: [] as HwToastMessage[], dismissed }); const closeAgain = openModal(inside.root); inside.update({ messages: [failed] }); inside.update(); expect(inside.root.querySelectorAll('.hw-toast')).toHaveLength(1); closeAgain();
});

/** A field of the page that has the focus, and a key pressed where the focus is. Returns whether the key was used. */
const field = () => { const input = document.body.appendChild(document.createElement('input')); input.focus(); return input; };
const key = (name: string) => !document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));

it('[TOAST-KEY-20] the shortcut is written on the region and leads to the messages and back; after the last one the focus is where it was', () => {
  const dismissed: string[] = []; const { root, update } = page(`<hw-toast-region ${texts} [messages]="messages" [shortcut]="shortcut" (dismissed)="dismissed.push($event)" />`, { messages: [saved, failed] as HwToastMessage[], shortcut: 'F8' as string | undefined, dismissed }); const region = root.querySelector('.hw-toast-region')!; const input = field();
  expect(region.getAttribute('aria-keyshortcuts')).toBe('F8'); expect(key('F8')).toBe(true); expect(document.activeElement).toBe(region); expect(key('Escape')).toBe(true); expect(document.activeElement).toBe(input); expect(dismissed).toEqual([]); key('F8');
  const press = (id: string, left: HwToastMessage[]) => { const button = root.querySelector<HTMLElement>(`[data-hw-toast="${id}"] button`)!; button.focus(); button.click(); update({ messages: left }); };
  press('failed', [saved]); expect(document.activeElement).toBe(root.querySelector('[data-hw-toast="saved"] button')); press('saved', []); expect(document.activeElement).toBe(input); expect(key('F8')).toBe(false);
  update({ messages: [saved], shortcut: undefined }); expect(region.hasAttribute('aria-keyshortcuts')).toBe(false); expect(key('F8')).toBe(false); expect(document.activeElement).toBe(input);
});
