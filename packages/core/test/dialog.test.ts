import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../src/index.js';
import { openWithFocus } from '../src/internal.js';
import { focusPath, stubNativeDialog } from '../../../tests/helpers/native-dialog';

let dialog: HTMLDialogElement; const part = (id: string) => document.getElementById(id)!;
const autofocus = () => [...document.querySelectorAll('[autofocus]')].map(element => element.id);
beforeEach(() => {
  stubNativeDialog();
  document.body.innerHTML = '<button id="opener">Open</button><dialog aria-labelledby="title note"><h2 id="title">Delete</h2><button id="close">Close</button><p id="note">Note</p><input id="field"><button id="delete">Delete</button></dialog><button id="outside">Outside</button>';
  dialog = document.querySelector('dialog')!; part('opener').focus();
});
afterEach(() => { vi.restoreAllMocks(); resetTextWarnings(); document.body.replaceChildren(); });

describe('a dialog inside a dialog', () => {
  // The top layer with the last one in front, the events that the browser sends in a later task, and the element that gets the
  // focus back: not one that lies outside the dialog in front or in a closed one.
  let layer: HTMLDialogElement[]; let events: Array<() => void>; let heard: string[]; let inner: HTMLDialogElement; let innermost: HTMLDialogElement;
  const canTakeFocus = (element: Element) => (layer.at(-1)?.contains(element) ?? true) && !element.closest('dialog:not([open])');
  const send = () => { for (const event of events.splice(0)) event(); };
  beforeEach(() => {
    layer = []; events = []; heard = []; const before = new WeakMap<Element, HTMLElement>(); const { showModal } = HTMLDialogElement.prototype; const { matches } = Element.prototype;
    HTMLDialogElement.prototype.showModal = function () { before.set(this, document.activeElement as HTMLElement); showModal.call(this); layer.push(this); };
    HTMLDialogElement.prototype.close = function () {
      if (!this.open) return; this.open = false; layer.splice(layer.indexOf(this), 1); events.push(() => this.dispatchEvent(new Event('close')));
      const target = before.get(this)!; if (canTakeFocus(target)) target.focus(); else (document.activeElement as HTMLElement).blur();
    };
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) { return selector === ':modal' ? layer.includes(this as HTMLDialogElement) : matches.call(this, selector); });
    dialog.insertAdjacentHTML('beforeend', '<dialog id="inner" aria-labelledby="inner-title"><button id="inner-close">Close</button><h2 id="inner-title">Inner</h2><dialog id="innermost"><button id="ok">OK</button></dialog></dialog>'); inner = part('inner') as HTMLDialogElement; innermost = part('innermost') as HTMLDialogElement;
    for (const one of [dialog, inner, innermost]) one.addEventListener('close', () => heard.push(one.id || 'outer'));
  });
  it('[DIALOG-LAYER] comes back in front when the one around it opens after it, because the effects of a child run first', () => {
    openWithFocus(inner, 'title'); openWithFocus(dialog, part('field')); expect(layer).toEqual([dialog, inner]); expect(document.activeElement).toBe(part('inner-title')); expect(autofocus()).toEqual([]);
    // It has been open all the time, so nobody hears of a closing until there is one.
    send(); expect(heard).toEqual([]); inner.close(); send(); expect(heard).toEqual(['inner']); expect(document.activeElement).toBe(part('field')); dialog.close(); send(); expect(heard).toEqual(['inner', 'outer']); expect(document.activeElement).toBe(part('opener'));
  });
  it('[DIALOG-LAYER] keeps the order of several, and the closing of one of them is heard', () => {
    for (const one of [innermost, inner, dialog]) openWithFocus(one); expect(layer).toEqual([dialog, inner, innermost]); send(); expect(heard).toEqual([]);
    for (const [one, focused] of [[innermost, 'ok'], [inner, 'inner-close'], [dialog, 'close']] as const) { expect(document.activeElement).toBe(part(focused)); one.close(); } expect(document.activeElement).toBe(part('opener')); send(); heard = [];
    // The event of the innermost one passes the one around it, which waits for an event of its own.
    for (const one of [innermost, inner]) openWithFocus(one); innermost.close(); openWithFocus(dialog); expect(layer).toEqual([dialog, inner]); send(); expect(heard).toEqual(['innermost']);
  });
  it('[DIALOG-LAYER] touches no dialog that is closed or that the application has opened itself', () => {
    inner.showModal(); openWithFocus(dialog); expect(layer).toEqual([inner, dialog]); dialog.close(); inner.close(); openWithFocus(inner); inner.close(); openWithFocus(dialog); expect(layer).toEqual([dialog]); expect(inner.open).toBe(false);
  });
});

describe('openWithFocus', () => {
  it('[DIALOG-FOCUS] goes straight to the target, so the close button never has the focus', async () => {
    const seen: string[][] = []; vi.spyOn(dialog, 'showModal').mockImplementation(() => { seen.push(autofocus()); dialog.open = true; part('field').focus(); });
    expect(await focusPath(() => openWithFocus(dialog, part('field')))).toEqual([part('field')]); expect(seen).toEqual([['field']]); expect(autofocus()).toEqual([]);
  });
  it('[DIALOG-FOCUS] asks a function at the moment of the opening', () => {
    const target = vi.fn(() => part('delete')); expect(target).not.toHaveBeenCalled(); openWithFocus(dialog, target); expect(target).toHaveBeenCalledTimes(1); expect(document.activeElement).toBe(part('delete'));
  });
  it('[DIALOG-FOCUS] starts at the title, which can take the focus only until it has lost it', async () => {
    expect(await focusPath(() => openWithFocus(dialog, 'title'))).toEqual([part('title')]); expect(part('title').getAttribute('tabindex')).toBe('-1'); expect(part('note').hasAttribute('tabindex')).toBe(false);
    // The reader changes to another window and comes back: the title is still the active element.
    part('title').dispatchEvent(new FocusEvent('blur')); expect(part('title').getAttribute('tabindex')).toBe('-1');
    part('field').focus(); expect(part('title').hasAttribute('tabindex')).toBe(false);
  });
  it('[DIALOG-FOCUS] leaves a tabindex that the application wrote on the title', () => {
    part('title').setAttribute('tabindex', '0'); openWithFocus(dialog, 'title'); expect(document.activeElement).toBe(part('title')); part('field').focus(); expect(part('title').getAttribute('tabindex')).toBe('0');
  });
  it('[DIALOG-FOCUS] wins over an autofocus attribute of the content, and puts it back', () => {
    part('delete').setAttribute('autofocus', ''); part('close').setAttribute('autofocus', 'autofocus'); openWithFocus(dialog, part('field'));
    expect(document.activeElement).toBe(part('field')); expect(autofocus()).toEqual(['close', 'delete']); expect(part('close').getAttribute('autofocus')).toBe('autofocus');
  });
  it('[DIALOG-FOCUS] lets the browser decide without a target, which honors an autofocus attribute, and says nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); openWithFocus(dialog); expect(document.activeElement).toBe(part('close')); dialog.close();
    part('delete').setAttribute('autofocus', ''); openWithFocus(dialog, undefined); expect(document.activeElement).toBe(part('delete')); expect(warn).not.toHaveBeenCalled();
  });
  it('[DIALOG-FOCUS] lets the browser decide and warns once when the target is missing or outside the dialog', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const target of [null, () => null]) { openWithFocus(dialog, target); expect(document.activeElement).toBe(part('close')); dialog.close(); } expect(warn).toHaveBeenCalledTimes(1);
    for (const target of [part('outside'), () => part('outside')]) { openWithFocus(dialog, target); expect(document.activeElement).toBe(part('close')); dialog.close(); } expect(warn).toHaveBeenCalledTimes(2);
    dialog.setAttribute('aria-labelledby', 'opener'); openWithFocus(dialog, 'title'); expect(document.activeElement).toBe(part('close')); expect(warn).toHaveBeenCalledTimes(3);
    for (const [message] of warn.mock.calls) expect(message).toMatch(/^Hawiyah: the element that takes the focus when a dialog opens /);
  });
  it('[DIALOG-FOCUS] uses no timer and no animation frame', () => {
    // The focus of jsdom starts a timer of its own, so nothing takes the focus here.
    vi.useFakeTimers(); vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(() => {});
    try { openWithFocus(dialog, part('field')); dialog.close(); openWithFocus(dialog, 'title'); expect(dialog.open).toBe(true); expect(vi.getTimerCount()).toBe(0); } finally { vi.useRealTimers(); }
  });
  it('[DIALOG-FOCUS] hands on what showModal() throws, with every attribute back in its place', () => {
    part('delete').setAttribute('autofocus', ''); dialog.open = true;
    expect(() => openWithFocus(dialog, part('field'))).toThrow('already open'); expect(autofocus()).toEqual(['delete']);
    expect(() => openWithFocus(dialog, 'title')).toThrow('already open'); expect(part('title').hasAttribute('tabindex')).toBe(false);
  });
  it('[DIALOG-FOCUS] takes the tab index of a title back that could not take the focus', () => {
    dialog.showModal = () => { dialog.open = true; }; part('title').focus = () => {}; openWithFocus(dialog, 'title'); expect(part('title').hasAttribute('tabindex')).toBe(false);
  });
  it('[DIALOG-FOCUS] works inside a shadow tree', () => {
    const host = document.createElement('div'); document.body.append(host); const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<dialog aria-labelledby="inner"><button>Close</button><h2 id="inner">Title</h2><input></dialog>'; const inner = root.querySelector('dialog')!;
    openWithFocus(inner, 'title'); expect(root.activeElement).toBe(root.querySelector('h2')); root.querySelector('input')!.focus(); expect(root.querySelector('h2')!.hasAttribute('tabindex')).toBe(false);
  });
  it('[DIALOG-FOCUS] does nothing where a dialog cannot open', () => {
    Object.defineProperty(dialog, 'showModal', { value: undefined }); expect(() => openWithFocus(dialog, 'title')).not.toThrow(); expect(part('title').hasAttribute('tabindex')).toBe(false);
  });
});
