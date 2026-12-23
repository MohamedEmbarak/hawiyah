import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { HwToastMessage } from '@hawiyah/angular';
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
