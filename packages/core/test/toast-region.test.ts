import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ToastMessage } from '../src/index.js';
import { lockPageScroll, observeToastRegion } from '../src/internal.js';

const ends: Array<() => void> = [];
beforeEach(() => { vi.useFakeTimers(); document.body.innerHTML = '<button id="outside">Outside</button><section class="hw-toast-region" tabindex="-1"></section><dialog id="first"></dialog><dialog id="second"></dialog>'; });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.replaceChildren(); });
const message = (id: string, more: Partial<ToastMessage> = {}): ToastMessage => ({ id, message: id, ...more });
/** A dialog of the library that opens as a modal. The result closes it. */
function open(id: string, into?: Element) { const dialog = document.querySelector<HTMLDialogElement>(`#${id}`)!; if (into) dialog.append(into); dialog.open = true; const release = lockPageScroll(dialog); return () => { dialog.open = false; release(); }; }
/** An application whose region renders what it is told, as an adapter does. */
function setup(first: ToastMessage[] = [], region = document.querySelector<HTMLElement>('.hw-toast-region')!) {
  let messages = first; let held: readonly ToastMessage[] | null = null; const holds: Array<string[] | null> = []; const onExpire = vi.fn<(id: string) => void>();
  const observer = observeToastRegion<ToastMessage>(region, { getDuration: () => 6000, onExpire: id => onExpire(id), onHold: list => { held = list; holds.push(list && list.map(({ id }) => id)); render(); } });
  ends.push(observer.destroy);
  function render() { region.innerHTML = (held ?? messages).map(item => `<article class="hw-toast" data-hw-toast="${item.id}"><div class="hw-toast-content"><p>${item.message}</p></div><button data-hw-dismiss>Dismiss</button></article>`).join(''); observer.sync(messages); }
  render();
  return { observer, holds, onExpire, give: (next: ToastMessage[]) => { messages = next; render(); }, words: () => [...region.querySelectorAll('p')].map(node => node.textContent) };
}
const frame = () => vi.advanceTimersToNextFrame();

it('[TOAST-MODAL-01] what arrives while a modal is open waits; what is visible stays as it was, unless the application takes it away', () => {
  const page = setup([message('a'), message('b')]); const close = open('first'); expect(page.words()).toEqual(['a', 'b']);
  page.give([message('urgent', { urgent: true }), message('c'), message('a', { message: 'changed' }), message('b')]); expect(page.words()).toEqual(['a', 'b']);
  page.give([message('urgent', { urgent: true }), message('c'), message('a', { message: 'changed' })]); expect(page.words()).toEqual(['a']);
  // One that comes back is a new one.
  page.give([message('b'), message('c'), message('a', { message: 'changed' })]); expect(page.words()).toEqual(['a']);
  close(); expect(page.words()).toEqual(['a']); frame(); expect(page.words()).toEqual(['b', 'c', 'changed']); expect(page.holds.at(-1)).toBeNull();
  page.give([message('d')]); expect(page.words()).toEqual(['d']);
});

it('[TOAST-MODAL-02] they wait for the last of two dialogs, also when another one opens in the same moment', () => {
  const page = setup([message('a')]); const closeFirst = open('first'); page.give([message('b'), message('a')]); const closeSecond = open('second');
  closeSecond(); frame(); expect(page.words()).toEqual(['a']); closeFirst(); const closeThird = open('second'); frame(); expect(page.words()).toEqual(['a']); closeThird(); frame(); expect(page.words()).toEqual(['b', 'a']);
  // A dialog that opens and closes without a new message changes nothing.
  const count = page.holds.length; open('first')(); frame(); expect(page.holds.slice(count)).toEqual([['b', 'a'], null]); expect(page.words()).toEqual(['b', 'a']);
});

it('[TOAST-MODAL-03] a region inside the dialog shows its messages at once, but not behind a second dialog', () => {
  const region = document.querySelector<HTMLElement>('.hw-toast-region')!; const close = open('first', region); const page = setup([], region); page.give([message('copied')]); expect(page.words()).toEqual(['copied']); expect(page.holds).toEqual([]);
  const closeSecond = open('second'); page.give([message('late'), message('copied')]); expect(page.words()).toEqual(['copied']); closeSecond(); frame(); expect(page.words()).toEqual(['late', 'copied']); close();
});

it('[TOAST-MODAL-04] a region that comes while a modal is open shows nothing yet, and the time of a message starts when it is shown', () => {
  const close = open('first'); const page = setup([message('a')]); expect(page.words()).toEqual([]); vi.advanceTimersByTime(60_000); expect(page.onExpire).not.toHaveBeenCalled();
  close(); frame(); expect(page.words()).toEqual(['a']); vi.advanceTimersByTime(5999); expect(page.onExpire).not.toHaveBeenCalled(); vi.advanceTimersByTime(1); expect(page.onExpire.mock.calls).toEqual([['a']]);
});

it('[TOAST-MODAL-05] a dialog that the application opens with its own code is found by the first message, and its removal without a closing too', async () => {
  const dialog = document.querySelector<HTMLDialogElement>('#first')!; const query = document.querySelectorAll.bind(document);
  // The environment of this test does not know the selector of a modal.
  vi.spyOn(document, 'querySelectorAll').mockImplementation(((selector: string) => query(selector === 'dialog:modal' ? 'dialog[open]' : selector)) as typeof document.querySelectorAll);
  const page = setup([message('a')]); dialog.open = true; page.give([message('b'), message('a')]); expect(page.words()).toEqual(['a']);
  dialog.remove(); await Promise.resolve(); frame(); expect(page.words()).toEqual(['b', 'a']);
});

it('[TOAST-MODAL-06] destroy ends the hold, and nothing is watched afterwards', () => {
  const page = setup([message('a')]); const close = open('first'); expect(page.holds).toEqual([['a']]); page.observer.destroy(); expect(page.holds).toEqual([['a'], null]); close(); frame(); expect(page.holds).toHaveLength(2); expect(vi.getTimerCount()).toBe(0);
});

it('[TOAST-MODAL-07] without a handler for it, as for authored markup, nothing is held back', () => {
  const region = document.querySelector<HTMLElement>('.hw-toast-region')!; const observer = observeToastRegion(region, { getDuration: () => null, onExpire: () => {} }); const close = open('first'); region.innerHTML = '<article class="hw-toast" data-hw-toast="a"></article>'; expect(() => observer.sync()).not.toThrow(); expect(region.childElementCount).toBe(1); close(); observer.destroy();
});
