import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { announce } from '../src/index.js';
import { lockPageScroll, prepareAnnouncer } from '../src/internal.js';

const region = (role: 'status' | 'alert') => document.querySelector<HTMLElement>(`[data-hw-announcer][role="${role}"]`); const polite = () => region('status')?.textContent; const urgent = () => region('alert')?.textContent; const wait = (time: number) => vi.advanceTimersByTime(time);
const assertive = { politeness: 'assertive' } as const; const open = () => { const dialog = document.createElement('dialog'); dialog.open = true; document.body.append(dialog); return dialog; };
beforeEach(() => { vi.useFakeTimers(); });
// Every message has been said before the clock goes away: the regions outlive a test, as they outlive a component.
afterEach(() => { wait(10_000); vi.useRealTimers(); document.body.replaceChildren(); });

describe('announce', () => {
  it('[ANNOUNCE-01] makes two hidden regions at the end of the page with the first message', () => {
    document.body.innerHTML = '<main></main>'; expect(region('status')).toBeNull(); announce('Saved'); expect(document.body.innerHTML).toBe('<main></main><div class="hw-sr-only" role="status" data-hw-announcer=""></div><div class="hw-sr-only" role="alert" data-hw-announcer=""></div>'); wait(150); expect(polite()).toBe('Saved'); expect(urgent()).toBe('');
    document.body.append(document.createElement('footer')); announce('Sent'); wait(200); expect(document.querySelectorAll('[data-hw-announcer]')).toHaveLength(2);
  });
  it('[ANNOUNCE-01] waits until the regions are known, also for an urgent message, unless a component made them before', () => {
    announce('Failed', assertive); expect(urgent()).toBe(''); wait(99); expect(urgent()).toBe(''); wait(1); expect(urgent()).toBe('Failed'); wait(10_000); document.body.replaceChildren();
    prepareAnnouncer(); prepareAnnouncer(); expect(document.querySelectorAll('[data-hw-announcer]')).toHaveLength(2); wait(100); announce('Failed', assertive); expect(urgent()).toBe('Failed');
  });
  it('[ANNOUNCE-02] says the same text again: the region is emptied and filled in the next task', () => {
    announce('Added'); wait(150); const seen: string[] = []; const observer = region('status')!; const { textContent } = Object.getOwnPropertyDescriptors(Node.prototype); Object.defineProperty(observer, 'textContent', { configurable: true, get() { return textContent.get!.call(this) as string; }, set(value: string) { seen.push(value); textContent.set!.call(this, value); } });
    wait(1000); announce('Added'); wait(150); expect(polite()).toBe(''); wait(1); expect(polite()).toBe('Added'); expect(seen).toEqual(['', 'Added']);
  });
  it('[ANNOUNCE-02] joins polite messages that come within 150 milliseconds', () => { announce('One file.'); wait(100); announce('Two files.'); announce('Two files.'); wait(49); expect(polite()).toBe(''); wait(1); expect(polite()).toBe('One file. Two files.'); announce('Three files.'); wait(151); expect(polite()).toBe('Three files.'); });
  it('[ANNOUNCE-02] an urgent message comes at once and drops the polite ones that wait', () => { prepareAnnouncer(); wait(100); announce('Loading'); wait(100); announce('Failed', assertive); expect(urgent()).toBe('Failed'); wait(1000); expect(polite()).toBe(''); announce('Loaded'); wait(150); expect(polite()).toBe('Loaded'); });
  it('[ANNOUNCE-02] says two urgent messages of one moment, and replaces an earlier one', () => {
    prepareAnnouncer(); wait(100); announce('First', assertive); announce('Second', assertive); wait(1); expect(urgent()).toBe('First Second'); wait(1000); announce('Third', assertive); wait(1); expect(urgent()).toBe('Third'); wait(10_000); document.body.replaceChildren(); announce('One', assertive); announce('Two', assertive); wait(100); expect(urgent()).toBe('One Two');
  });
  it('[ANNOUNCE-02] takes the text away after five seconds', () => { announce('Saved'); wait(150 + 4999); expect(polite()).toBe('Saved'); wait(1); expect(polite()).toBe(''); announce('Saved'); wait(4000); announce('Sent'); wait(4000); expect(polite()).toBe('Sent'); expect(vi.getTimerCount()).toBe(1); wait(2000); expect(polite()).toBe(''); expect(vi.getTimerCount()).toBe(0); });
  it('[ANNOUNCE-02] ignores an empty message', () => { announce('  '); announce(undefined as unknown as string); expect(region('status')).toBeNull(); expect(vi.getTimerCount()).toBe(0); });
  it('[ANNOUNCE-03] speaks inside the modal in front, and in the page again when it has closed', () => {
    prepareAnnouncer(); wait(1000); const first = open(); const releaseFirst = lockPageScroll(first); expect(region('status')!.parentNode).toBe(first); announce('Added'); wait(150); expect(polite()).toBe('Added'); wait(1000); const second = open(); const releaseSecond = lockPageScroll(second); expect(region('alert')!.parentNode).toBe(second);
    second.open = false; releaseSecond(); expect(region('status')!.parentNode).toBe(first); releaseFirst(); expect(region('status')!.parentNode).toBe(document.body); announce('Removed'); wait(150); expect(polite()).toBe('Removed');
  });
  it('[ANNOUNCE-03] says a message again that went away with its dialog in the same moment', () => {
    prepareAnnouncer(); wait(1000); const dialog = open(); const release = lockPageScroll(dialog); wait(1000); announce('Deleted', assertive); expect(urgent()).toBe('Deleted'); announce('Gone'); dialog.open = false; release(); dialog.remove(); expect(urgent()).toBe(''); wait(100); expect(urgent()).toBe('Deleted'); expect(polite()).toBe('Gone'); expect(region('alert')!.parentNode).toBe(document.body);
    // One that has been there for a while was heard.
    wait(10_000); const next = open(); const releaseNext = lockPageScroll(next); wait(1000); announce('Moved', assertive); wait(150); next.open = false; releaseNext(); wait(1000); expect(urgent()).toBe('');
  });
  it('[ANNOUNCE-03] finds a dialog that the application has opened itself while a message waits', () => {
    prepareAnnouncer(); wait(1000); announce('Saved'); const dialog = open(); const query = document.querySelectorAll.bind(document); const spy = vi.spyOn(document, 'querySelectorAll').mockImplementation(((selector: string) => selector === 'dialog:modal' ? (dialog.open ? [dialog] : []) : query(selector)) as typeof document.querySelectorAll);
    wait(150); expect(region('status')!.parentNode).toBe(dialog); expect(polite()).toBe(''); wait(100); expect(polite()).toBe('Saved'); dialog.open = false; dialog.dispatchEvent(new Event('close')); expect(region('status')!.parentNode).toBe(document.body); spy.mockRestore();
  });
  it('[ANNOUNCE-03] makes itself heard again after the application has replaced the page', () => { announce('Saved'); wait(1000); document.body.replaceChildren(); announce('Sent', assertive); expect(urgent()).toBe(''); wait(100); expect(urgent()).toBe('Sent'); });
  it('[ANNOUNCE-04] does nothing without a page', () => { const page = document; vi.stubGlobal('document', undefined); try { expect(() => { announce('Saved'); prepareAnnouncer(); }).not.toThrow(); } finally { vi.unstubAllGlobals(); } expect(page.querySelector('[data-hw-announcer]')).toBeNull(); expect(vi.getTimerCount()).toBe(0); });
});
