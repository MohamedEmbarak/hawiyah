import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getOpenModal, lockPageScroll, observeOpenModal } from '../src/internal.js';

const page = document.documentElement; const locked = () => page.getAttribute('data-hw-scroll-locked');
const covered = (...dialogs: HTMLDialogElement[]) => dialogs.map(dialog => dialog.hasAttribute('data-hw-covered'));
/** jsdom has no top layer: `application` holds the dialogs that the page opened with its own showModal(). */
let application: HTMLDialogElement[] = []; let ends: Array<() => void> = [];
const add = (parent: Element = document.body) => { const dialog = document.createElement('dialog'); dialog.open = true; parent.append(dialog); return dialog; };
const lock = (dialog: HTMLDialogElement) => { const release = lockPageScroll(dialog); ends.push(release); return release; };
const width = (value: number) => vi.spyOn(page, 'clientWidth', 'get').mockReturnValue(value);

beforeEach(() => {
  application = []; width(1024);
  const query = document.querySelectorAll.bind(document);
  vi.spyOn(document, 'querySelectorAll').mockImplementation(((selector: string) => selector === 'dialog:modal' ? application : query(selector)) as typeof document.querySelectorAll);
});
afterEach(() => { for (const end of ends.splice(0)) end(); vi.restoreAllMocks(); document.body.replaceChildren(); page.removeAttribute('data-hw-scroll-locked'); });

describe('lockPageScroll', () => {
  it('[MODAL-01] locks the page with the first modal and releases it with the last, however often a release is called', () => {
    const first = add(); const second = add();
    const releaseFirst = lock(first); expect(locked()).toBe(''); const releaseSecond = lock(second);
    releaseFirst(); releaseFirst(); expect(locked()).toBe('');
    releaseSecond(); expect(page.hasAttribute('data-hw-scroll-locked')).toBe(false); releaseSecond(); releaseFirst();
    const again = lock(first); expect(locked()).toBe(''); releaseFirst(); expect(locked()).toBe(''); again(); expect(locked()).toBeNull();
  });
  it('[MODAL-01] says whether the scroll bar of the page takes space at that moment', () => {
    width(1009); const release = lock(add()); expect(locked()).toBe('gutter');
    width(1024); lock(add()); expect(locked()).toBe('gutter'); release(); expect(locked()).toBe('gutter');
  });
  it('[MODAL-01] writes no inline style, leaves the body alone, does not scroll and gives an earlier value back', () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {}); page.setAttribute('data-hw-scroll-locked', 'own');
    const release = lock(add()); expect(page.hasAttribute('style')).toBe(false); expect(document.body.getAttributeNames()).toEqual([]);
    release(); expect(locked()).toBe('own'); expect(page.hasAttribute('style')).toBe(false); expect(scroll).not.toHaveBeenCalled();
  });
  it('[MODAL-02] marks every modal except the last one as covered', () => {
    const [first, second, third] = [add(), add(), add()] as const; const releases = [lock(first), lock(second), lock(third)];
    expect(covered(first, second, third)).toEqual([true, true, false]);
    releases[2]!(); expect(covered(first, second, third)).toEqual([true, false, false]);
    releases[0]!(); expect(covered(first, second)).toEqual([false, false]); releases[1]!(); expect(covered(second)).toEqual([false]);
  });
  it('[MODAL-02] a dialog that two parts have locked waits for both', () => {
    const lower = add(); const dialog = add(); lock(lower); const one = lock(dialog); const two = lock(dialog);
    one(); expect(getOpenModal(document)).toBe(dialog); expect(covered(lower, dialog)).toEqual([true, false]);
    two(); expect(getOpenModal(document)).toBe(lower); expect(covered(lower, dialog)).toEqual([false, false]);
  });
  it('[MODAL-01] keeps the modals of each document apart', () => {
    const other = document.implementation.createHTMLDocument(''); const dialog = add(); lock(dialog);
    expect(getOpenModal(other)).toBeNull(); const foreign = other.createElement('dialog'); other.body.append(foreign);
    // A document that no window shows cannot scroll.
    lockPageScroll(foreign)(); expect(other.documentElement.hasAttribute('data-hw-scroll-locked')).toBe(false); expect(getOpenModal(document)).toBe(dialog);
  });
});

describe('getOpenModal', () => {
  it('[MODAL-03] names the last modal that is still open and in the document', () => {
    expect(getOpenModal(document)).toBeNull(); const first = add(); const second = add(); lock(first); lock(second);
    expect(getOpenModal(document)).toBe(second);
    // The close event comes in a later task, and an adapter releases its lock then.
    second.open = false; expect(getOpenModal(document)).toBe(first);
    second.open = true; second.remove(); expect(getOpenModal(document)).toBe(first);
  });
  it('[MODAL-03] finds a dialog that the application opened with its own code, but none that the library has released', () => {
    const own = add(); application = [own]; expect(getOpenModal(document)).toBe(own);
    const dialog = add(); application = [own, dialog]; const release = lock(dialog); expect(getOpenModal(document)).toBe(dialog);
    // The component gives the page back and closes its dialog right after.
    release(); expect(getOpenModal(document)).toBe(own); application = [dialog]; expect(getOpenModal(document)).toBeNull();
    lock(dialog); expect(getOpenModal(document)).toBe(dialog);
  });
  it('[MODAL-03] names a dialog that the application opened above one of the library, wherever it stands in the page', () => {
    const above = add(); const below = add(); application = [below]; const dialog = add(); application = [below, dialog]; const release = lock(dialog); expect(getOpenModal(document)).toBe(dialog);
    application = [above, below, dialog]; expect(getOpenModal(document)).toBe(above); application = [below, dialog]; expect(getOpenModal(document)).toBe(dialog);
    // A dialog of the library above both, and what is left when it closes.
    application = [above, below, dialog]; const last = add(); application.push(last); const releaseLast = lock(last); expect(getOpenModal(document)).toBe(last); releaseLast(); expect(getOpenModal(document)).toBe(above); application = [below]; release(); expect(getOpenModal(document)).toBe(below);
  });
  it('[MODAL-03] puts a dialog behind the one inside it that was locked first, because the effects of a child run first', () => {
    const outer = add(); const inner = add(outer); const before = add(); lock(inner); lock(before); const release = lock(outer); expect(getOpenModal(document)).toBe(inner); expect(covered(before, outer, inner)).toEqual([true, true, false]);
    lock(outer)(); expect(getOpenModal(document)).toBe(inner); release(); expect(getOpenModal(document)).toBe(inner);
  });
  it('[MODAL-03] counts a dialog again that the library has released and the application opens itself', async () => {
    const dialog = add(); application = [dialog]; lock(dialog)(); expect(getOpenModal(document)).toBeNull(); dialog.open = false; application = []; await Promise.resolve(); dialog.open = true; application = [dialog]; expect(getOpenModal(document)).toBe(dialog);
  });
  it('[MODAL-03] says null in a browser without :modal', () => {
    vi.mocked(document.querySelectorAll).mockImplementation(() => { throw new SyntaxError(':modal'); }); expect(getOpenModal(document)).toBeNull();
  });
});

describe('observeOpenModal', () => {
  it('[MODAL-04] tells which modal is in front whenever the order changes', () => {
    const seen: Array<HTMLDialogElement | null> = []; const stop = observeOpenModal(document, modal => seen.push(modal)); const first = add(); const second = add();
    const releaseFirst = lock(first); const releaseSecond = lock(second); releaseFirst(); releaseSecond(); expect(seen).toEqual([first, second, second, null]);
    stop(); stop(); lock(first); expect(seen).toHaveLength(4);
  });
  it('[MODAL-04] tells when a dialog of the application closes, and does not tell twice about one of the library', () => {
    const own = add(); const dialog = add(); application = [own]; const listener = vi.fn(); ends.push(observeOpenModal(document, listener));
    application = []; own.open = false; own.dispatchEvent(new Event('close')); expect(listener.mock.calls).toEqual([[null]]);
    lock(dialog); listener.mockClear(); dialog.dispatchEvent(new Event('close')); expect(listener).not.toHaveBeenCalled();
    // An element of the application can send a close event of its own.
    const source = document.createElement('div'); document.body.append(source); source.dispatchEvent(new Event('close')); expect(listener).not.toHaveBeenCalled();
  });
  it('[MODAL-04] tells once about a closing, also when the component releases the dialog before the browser sends the event', async () => {
    const dialog = add(); const seen: Array<HTMLDialogElement | null> = []; ends.push(observeOpenModal(document, modal => seen.push(modal)));
    const close = async () => { dialog.open = false; application = []; await Promise.resolve(); dialog.dispatchEvent(new Event('close')); };
    application = [dialog]; lock(dialog)(); await close(); expect(seen).toEqual([dialog, null]);
    // The same dialog once more: closed by the browser, so that the component follows, and then opened by the application itself.
    dialog.open = true; application = [dialog]; dialog.addEventListener('close', lock(dialog), { once: true }); await close(); expect(seen).toEqual([dialog, null, dialog, null]);
    dialog.open = true; application = [dialog]; await close(); expect(seen).toEqual([dialog, null, dialog, null, null]);
  });
  it('[MODAL-04] keeps two observers with one function apart', () => {
    const listener = vi.fn(); const stop = observeOpenModal(document, listener); ends.push(observeOpenModal(document, listener)); stop();
    lock(add()); expect(listener).toHaveBeenCalledTimes(1);
  });
});
