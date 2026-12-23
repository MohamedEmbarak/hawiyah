import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../src/index.js';
import type { ToastMessage } from '../src/index.js';
import { createToastTimers, getToastDuration, lockPageScroll } from '../src/internal.js';

const saved: ToastMessage = { id: 'a', message: 'Saved' };
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { vi.useFakeTimers(); resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); document.body.replaceChildren(); });

describe('getToastDuration', () => {
  it('[TOAST-TIME-01] takes the time of the message before that of the region; without one, and with null, the message stays', () => {
    expect(getToastDuration(saved)).toBeNull(); expect(getToastDuration(saved, null)).toBeNull(); expect(getToastDuration(saved, 6000)).toBe(6000);
    expect(getToastDuration({ ...saved, duration: 9000 }, 6000)).toBe(9000); expect(getToastDuration({ ...saved, duration: 9000 })).toBe(9000); expect(getToastDuration({ ...saved, duration: null }, 6000)).toBeNull();
    // The browser ends a timer at once whose time it cannot hold.
    for (const never of [Infinity, NaN, 2 ** 31]) expect(getToastDuration({ ...saved, duration: never }, 6000)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
  it('[TOAST-TIME-02] an urgent message, one with the tone danger and one that cannot be dismissed stay', () => {
    for (const kept of [{ urgent: true }, { tone: 'danger' }, { dismissible: false }, { action: { label: 'Undo' } }] as const) { expect(getToastDuration({ ...saved, ...kept, duration: 9000 }, 6000)).toBeNull(); expect(getToastDuration({ ...saved, ...kept }, 6000)).toBeNull(); }
    for (const tone of ['neutral', 'info', 'success', 'warning'] as const) expect(getToastDuration({ ...saved, tone }, 6000)).toBe(6000);
  });
  it('[TOAST-TIME-03] less than five seconds count as five, with one warning in development', () => {
    expect(getToastDuration({ ...saved, duration: 1000 })).toBe(5000); expect(getToastDuration(saved, 0)).toBe(5000); expect(getToastDuration(saved, 5000)).toBe(5000);
    expect(warn.mock.calls.map(([message]: unknown[]) => message)).toEqual([expect.stringMatching(/^Hawiyah: ToastRegion shows a message for 5000 milliseconds or longer, so the "duration" 1000 counts as 5000\./)]);
  });
});

describe('createToastTimers', () => {
  const region = () => document.querySelector<HTMLElement>('.hw-toast-region')!;
  const toast = (id: string, content = 'Saved') => `<article class="hw-toast" data-hw-toast="${id}"><div class="hw-toast-content"><p>${content}</p></div><button data-hw-dismiss>Dismiss</button></article>`;
  function setup(times: Record<string, number | null> = { a: 6000 }) {
    document.body.innerHTML = `<button id="outside">Outside</button><section class="hw-toast-region" tabindex="-1">${Object.keys(times).map(id => toast(id)).join('')}</section>`;
    const onExpire = vi.fn<(id: string) => void>(); const timers = createToastTimers(region(), { getDuration: id => times[id] ?? null, onExpire: id => onExpire(id) });
    const render = () => timers.sync([...document.querySelectorAll<HTMLElement>('.hw-toast')]); render(); return { render, onExpire, times };
  }
  const passed = (milliseconds: number) => vi.advanceTimersByTime(milliseconds);
  /** The time has not gone on during the pause, and afterwards it starts again from the beginning. */
  function pauses(onExpire: ReturnType<typeof vi.fn>, begin: () => void, end: () => void) {
    passed(5999); begin(); passed(60_000); expect(onExpire).not.toHaveBeenCalled();
    end(); passed(5999); expect(onExpire).not.toHaveBeenCalled(); passed(1); expect(onExpire.mock.calls).toEqual([['a']]);
  }

  it('[TOAST-TIME-04] reports a message once when its time is over, and never one that stays', () => {
    const { onExpire, render } = setup({ a: 6000, b: null, c: 9000 });
    passed(5999); expect(onExpire).not.toHaveBeenCalled(); passed(1); expect(onExpire.mock.calls).toEqual([['a']]);
    // The application has not taken it away. Another render asks no second time.
    render(); passed(3000); expect(onExpire.mock.calls).toEqual([['a'], ['c']]); passed(600_000); expect(onExpire).toHaveBeenCalledTimes(2);
  });
  it('[TOAST-TIME-05] counts from the moment at which a message is shown, and another render does not begin anew', () => {
    const { onExpire, render, times } = setup(); passed(4000);
    region().insertAdjacentHTML('afterbegin', toast('b')); times.b = 6000; render();
    passed(2000); expect(onExpire.mock.calls).toEqual([['a']]); passed(3999); expect(onExpire).toHaveBeenCalledTimes(1); passed(1); expect(onExpire.mock.calls).toEqual([['a'], ['b']]);
  });
  it('[TOAST-TIME-06] says nothing about a message that the application takes away before its time', () => {
    const { onExpire, render } = setup(); passed(5000); document.querySelector('.hw-toast')!.remove(); render();
    expect(vi.getTimerCount()).toBe(0); passed(60_000); expect(onExpire).not.toHaveBeenCalled();
  });
  it('[TOAST-TIME-07] stops while the pointer is over the region', () => {
    const { onExpire } = setup(); const pointer = (type: string) => () => { region().dispatchEvent(new PointerEvent(type)); }; pauses(onExpire, pointer('pointerenter'), pointer('pointerleave'));
  });
  it('[TOAST-TIME-07] forgets the pointer when the last message has gone', () => {
    const { onExpire, render } = setup(); region().dispatchEvent(new PointerEvent('pointerenter')); document.querySelector('.hw-toast')!.remove(); render();
    region().insertAdjacentHTML('beforeend', toast('a')); render(); passed(6000); expect(onExpire.mock.calls).toEqual([['a']]);
  });
  it('[TOAST-TIME-08] stops while the focus is in the region', () => {
    const { onExpire } = setup(); pauses(onExpire, () => document.querySelector<HTMLElement>('[data-hw-dismiss]')!.focus(), () => document.querySelector<HTMLElement>('#outside')!.focus());
  });
  it('[TOAST-TIME-09] stops while the page is hidden', () => {
    const { onExpire } = setup(); const state = vi.spyOn(document, 'visibilityState', 'get');
    const show = (value: DocumentVisibilityState) => () => { state.mockReturnValue(value); document.dispatchEvent(new Event('visibilitychange')); }; pauses(onExpire, show('hidden'), show('visible'));
  });
  it('[TOAST-TIME-10] stops while another window is in use', () => {
    const { onExpire } = setup(); pauses(onExpire, () => window.dispatchEvent(new Event('blur')), () => window.dispatchEvent(new Event('focus')));
  });
  it('[TOAST-TIME-11] stops while a modal dialog is open, but not while the region is inside it', () => {
    const { onExpire } = setup(); const dialog = document.createElement('dialog'); dialog.open = true; document.body.append(dialog); let release = () => {};
    pauses(onExpire, () => { release = lockPageScroll(dialog); }, () => { dialog.open = false; release(); });
    const inside = setup(); const own = document.createElement('dialog'); own.open = true; document.body.append(own); own.append(region()); const free = lockPageScroll(own);
    passed(6000); expect(inside.onExpire.mock.calls).toEqual([['a']]); free();
  });
  it('[TOAST-TIME-11] finds a dialog that the application has opened with its own code when the time is over', () => {
    const { onExpire } = setup(); const dialog = document.createElement('dialog'); dialog.open = true; document.body.append(dialog); const query = document.querySelectorAll.bind(document);
    vi.spyOn(document, 'querySelectorAll').mockImplementation(((selector: string) => selector === 'dialog:modal' ? [dialog].filter(({ open }) => open) : query(selector)) as typeof document.querySelectorAll);
    passed(60_000); expect(onExpire).not.toHaveBeenCalled();
    dialog.open = false; dialog.dispatchEvent(new Event('close')); passed(5999); expect(onExpire).not.toHaveBeenCalled(); passed(1); expect(onExpire.mock.calls).toEqual([['a']]);
  });
  it('[TOAST-TIME-12] new words, and a time that begins later, take the whole time', () => {
    const { onExpire, render, times } = setup({ a: null }); passed(60_000); document.querySelector('p')!.textContent = 'Uploaded'; times.a = 6000; render();
    passed(5000); document.querySelector('p')!.textContent = 'Uploaded and checked'; render(); passed(5999); expect(onExpire).not.toHaveBeenCalled(); passed(1); expect(onExpire.mock.calls).toEqual([['a']]);
  });
  it('[TOAST-TIME-04] counts for messages of authored markup that have no id', () => {
    const { onExpire, render, times } = setup({}); times[''] = 6000; region().innerHTML = toast('') + toast(''); render(); passed(6000); expect(onExpire.mock.calls).toEqual([[''], ['']]);
  });
  it('[TOAST-TIME-13] a message with a link in its text stays, because the reader has to reach it', () => {
    const { onExpire, render } = setup(); document.querySelector('p')!.innerHTML = '<a href="/requests/5">Request 5</a> saved'; render(); passed(60_000); expect(onExpire).not.toHaveBeenCalled();
  });
});
