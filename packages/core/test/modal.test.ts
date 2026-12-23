import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../src/index.js';
import { createModal, type Modal, type ModalSettings } from '../src/internal.js';
import { stubLateNativeDialog, stubNativeDialog } from '../../../tests/helpers/native-dialog';
import { giveSize, swipe, touch } from '../../../tests/helpers/swipe';
import { FakeResizeObserver, giveBox, report, stubObservers } from './fixtures/layout';

const part = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const modals: Modal[] = [];
let log: string[];
/** The smallest adapter: it keeps the state and hands the events on, as the four adapters do. */
function make(id: string, settings: Partial<ModalSettings> = {}) {
  const dialog = part<HTMLDialogElement>(id); let open = false;
  const set = (next: boolean) => { if (next === open) return; open = next; log.push(`${id}:${next ? 'open' : 'closed'}`); modal.sync(next); };
  const all: ModalSettings = { component: 'Dialog', onClose: () => set(false), onOpenChangeComplete: value => log.push(`${id}:${value ? 'arrived' : 'left'}`), ...settings };
  const modal = createModal(dialog, () => all); modals.push(modal);
  dialog.addEventListener('cancel', event => { if (modal.cancel(event)) log.push(`${id}:cancel`); });
  dialog.addEventListener('close', event => { if (modal.closed(event)) set(false); });
  dialog.addEventListener('pointerdown', event => modal.pointerDown(event as PointerEvent)); dialog.addEventListener('pointercancel', () => modal.pointerCancel()); dialog.addEventListener('click', event => modal.click(event));
  giveBox(dialog, { left: 100, top: 100, width: 200, height: 200 });
  return { dialog, modal, settings: all, set, get open() { return open; } };
}
const press = (target: EventTarget, init: KeyboardEventInit = {}) => { const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true, ...init }); target.dispatchEvent(event); return event; };
const pointer = (type: string, target: EventTarget, clientX: number, clientY = 110) => target.dispatchEvent(type === 'click' ? new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY }) : new PointerEvent(type, { bubbles: true, cancelable: true, clientX, clientY, button: 0 }));
const settled = () => new Promise(resolve => setTimeout(resolve));

beforeEach(() => {
  stubNativeDialog(); log = [];
  document.body.innerHTML = `<button id="opener">Open</button><button id="other">Other</button>
    <dialog id="outer" aria-labelledby="outer-title"><h2 id="outer-title">Outer</h2><button id="outer-button">Ask</button><input id="file" type="file"></dialog>
    <dialog id="inner" aria-label="Inner"><button id="inner-button">Yes</button></dialog>`;
  part('opener').focus();
});
afterEach(() => { for (const modal of modals.splice(0)) modal.destroy(); vi.restoreAllMocks(); vi.unstubAllGlobals(); resetTextWarnings(); document.body.replaceChildren(); document.documentElement.removeAttribute('data-hw-scroll-locked'); });

describe('createModal', () => {
  it('[MODAL-FOCUS-01] what the component focuses comes after what the application and its markup name', () => {
    const outer = make('outer', { defaultFocus: dialog => dialog.querySelector('input') }); outer.set(true); expect(document.activeElement).toBe(part('file')); outer.set(false);
    outer.settings.initialFocus = 'title'; outer.set(true); expect(document.activeElement).toBe(part('outer-title')); outer.set(false); outer.settings.initialFocus = undefined;
    part('outer-button').setAttribute('autofocus', ''); outer.set(true); expect(document.activeElement).toBe(part('outer-button')); outer.set(false);
    part('outer-button').removeAttribute('autofocus'); outer.settings.defaultFocus = () => null; outer.set(true); expect(document.activeElement).toBe(part('outer-button'));
  });
  it('[MODAL-01] reports the state, then moves the focus, then reports the end of the movement', async () => {
    const outer = make('outer'); part('opener').addEventListener('focus', () => log.push('focus:opener')); outer.set(true); expect(document.activeElement).toBe(part('outer-button')); await settled();
    outer.modal.requestClose('close-button', new Event('click')); expect(outer.dialog.open).toBe(false); expect(log.slice(0, 4)).toEqual(['outer:open', 'outer:arrived', 'outer:closed', 'focus:opener']); await settled(); expect(log.slice(4)).toEqual(['outer:left']);
  });
  it('[MODAL-02] ignores cancel and close events of a descendant', () => {
    const outer = make('outer'); outer.set(true); part('file').focus();
    for (const type of ['cancel', 'close']) part('file').dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
    expect(outer.open).toBe(true); expect(outer.dialog.open).toBe(true); expect(log).toEqual(['outer:open']); expect(document.activeElement).toBe(part('file'));
  });
  it('[MODAL-03] asks once for every way out, and a refused request changes nothing', async () => {
    const reasons: string[] = []; let refuse = true;
    const outer = make('outer', { onCloseRequest: request => { reasons.push(request.reason); if (refuse) { request.preventDefault(); expect(request.defaultPrevented).toBe(true); } } }); outer.set(true); await settled(); log = [];
    const ways: Array<[string, () => unknown]> = [
      ['escape', () => press(part('outer-button'))],
      ['escape', () => outer.dialog.dispatchEvent(new Event('cancel', { cancelable: true }))],
      ['backdrop', () => { pointer('pointerdown', outer.dialog, 50); pointer('click', outer.dialog, 50); }],
      ['close-button', () => outer.modal.requestClose('close-button', new Event('click'))],
      ['swipe', () => outer.modal.requestClose('swipe', new Event('pointerup'))],
    ];
    for (const [reason, use] of ways) { use(); expect(reasons.splice(0)).toEqual([reason]); expect(outer.dialog.open).toBe(true); expect(log).toEqual([]); expect(document.activeElement).toBe(part('outer-button')); }
    refuse = false;
    for (const [reason, use] of ways) {
      outer.set(true); await settled(); log = []; use();
      // The dialog of this test leaves a cancel event to the browser, which closes it.
      if (outer.dialog.open) outer.dialog.close();
      expect(reasons.splice(0)).toEqual([reason]); expect(outer.open).toBe(false); expect(document.activeElement).toBe(part('opener')); await settled(); expect(log.filter(entry => entry !== 'outer:cancel')).toEqual(['outer:closed', 'outer:left']);
    }
  });
  it('[MODAL-04] asks again for a second Escape after a refused one, and prevents the key both times', () => {
    const onCloseRequest = vi.fn(request => request.preventDefault()); const outer = make('outer', { onCloseRequest }); outer.set(true);
    for (const count of [1, 2]) { expect(press(part('outer-button')).defaultPrevented).toBe(true); expect(onCloseRequest).toHaveBeenCalledTimes(count); }
    // A key that is held down is one question.
    press(part('outer-button'), { repeat: true }); expect(onCloseRequest).toHaveBeenCalledTimes(2); expect(outer.dialog.open).toBe(true);
  });
  it('[MODAL-05] leaves a key that something in front has used, a text composition, and every other key', () => {
    const onCloseRequest = vi.fn(); const outer = make('outer', { onCloseRequest }); outer.set(true);
    const use = (event: Event) => event.preventDefault(); part('outer-button').addEventListener('keydown', use); press(part('outer-button')); part('outer-button').removeEventListener('keydown', use);
    press(part('outer-button'), { isComposing: true }); press(part('outer-button'), { keyCode: 229 }); press(part('outer-button'), { key: 'a' });
    expect(onCloseRequest).not.toHaveBeenCalled(); expect(outer.dialog.open).toBe(true);
    // A popover of the application is open: the browser closes it with this key, so the key stays its own.
    vi.spyOn(document, 'querySelector').mockImplementation(selector => selector.includes(':popover-open') ? part('other') : null); expect(press(part('outer-button')).defaultPrevented).toBe(false); expect(onCloseRequest).not.toHaveBeenCalled();
  });
  it('[MODAL-06] gives the key to the closest open dialog, and to the one in front while nothing has the focus', () => {
    const outer = make('outer'), inner = make('inner'); outer.set(true); inner.set(true);
    press(part('inner-button')); expect([outer.dialog.open, inner.dialog.open]).toEqual([true, false]); expect(document.activeElement).toBe(part('outer-button'));
    inner.set(true); (document.activeElement as HTMLElement).blur(); press(document.body); expect([outer.dialog.open, inner.dialog.open]).toEqual([true, false]);
    press(document.body); expect(outer.dialog.open).toBe(false);
  });
  it('[MODAL-07] sends the native events for an accepted key, which a listener can still refuse', () => {
    const outer = make('outer'); const cancel = vi.fn((event: Event) => event.preventDefault()); outer.set(true); outer.dialog.addEventListener('cancel', cancel);
    press(part('outer-button')); expect(cancel).toHaveBeenCalledTimes(1); expect(outer.dialog.open).toBe(true); expect(outer.open).toBe(true);
    outer.dialog.removeEventListener('cancel', cancel); const requestClose = vi.fn(function (this: HTMLDialogElement) { if (this.dispatchEvent(new Event('cancel', { cancelable: true }))) this.close(); }); outer.dialog.requestClose = requestClose;
    press(part('outer-button')); expect(requestClose).toHaveBeenCalledExactlyOnceWith(); expect(outer.open).toBe(false);
  });
  it('[MODAL-08] does nothing for a way out that is off, and does not ask', () => {
    const onCloseRequest = vi.fn(); const outer = make('outer', { onCloseRequest, closeOnEscape: false, closeOnBackdrop: false }); outer.set(true);
    expect(press(part('outer-button')).defaultPrevented).toBe(true); const cancel = new Event('cancel', { cancelable: true }); outer.dialog.dispatchEvent(cancel); expect(cancel.defaultPrevented).toBe(true);
    pointer('pointerdown', outer.dialog, 50); pointer('click', outer.dialog, 50); expect(onCloseRequest).not.toHaveBeenCalled(); expect(outer.open).toBe(true);
  });
  it('[MODAL-09] closes when the browser no longer lets the request be refused, and reports it', () => {
    const onCloseRequest = vi.fn(request => request.preventDefault()); const outer = make('outer', { onCloseRequest }); outer.set(true);
    outer.dialog.dispatchEvent(new Event('cancel')); outer.dialog.close(); expect(onCloseRequest).not.toHaveBeenCalled(); expect(outer.open).toBe(false);
  });
  it('[MODAL-10] closes for a press that begins and ends beside the dialog only', () => {
    const outer = make('outer'); outer.set(true);
    for (const [down, up] of [[150, 50], [50, 150]] as const) { pointer('pointerdown', outer.dialog, down); pointer('click', outer.dialog, up); expect(outer.open).toBe(true); }
    pointer('pointerdown', part('outer-button'), 50); pointer('click', outer.dialog, 50); pointer('pointerdown', outer.dialog, 50); outer.dialog.dispatchEvent(new Event('pointercancel')); pointer('click', outer.dialog, 50); expect(outer.open).toBe(true);
    pointer('pointerdown', outer.dialog, 50); pointer('click', outer.dialog, 50); expect(outer.open).toBe(false);
  });
  it('[MODAL-11] locks the page while it is open, and until the last of two dialogs has closed', () => {
    const outer = make('outer'), inner = make('inner'); const root = document.documentElement; const locked = () => root.hasAttribute('data-hw-scroll-locked');
    expect(locked()).toBe(false); outer.set(true); inner.set(true); expect(locked()).toBe(true); expect(outer.dialog.hasAttribute('data-hw-covered')).toBe(true); expect(inner.dialog.hasAttribute('data-hw-covered')).toBe(false);
    inner.set(false); expect(locked()).toBe(true); expect(outer.dialog.hasAttribute('data-hw-covered')).toBe(false); outer.dialog.close(); expect(locked()).toBe(false);
    outer.set(true); outer.modal.destroy(); expect(locked()).toBe(false); expect(outer.dialog.open).toBe(false);
  });
  it('[MODAL-12] frees the page when the dialog leaves the document while it is open, and reports the closing', () => {
    stubObservers(); const outer = make('outer'); outer.set(true); outer.dialog.remove(); report(FakeResizeObserver, [outer.dialog]);
    expect(outer.open).toBe(false); expect(document.documentElement.hasAttribute('data-hw-scroll-locked')).toBe(false); expect(document.activeElement).toBe(part('opener'));
  });
  it('[MODAL-13] opens again when the state stays open after the browser has closed the dialog, for the same opener', () => {
    const dialog = part<HTMLDialogElement>('outer'); const modal = createModal(dialog, () => ({ component: 'Dialog', onClose() {} })); modals.push(modal);
    modal.sync(true); dialog.close(); part('other').focus(); modal.sync(true); expect(dialog.open).toBe(true); modal.sync(false); expect(dialog.open).toBe(false); expect(document.activeElement).toBe(part('opener'));
  });
  it('[MODAL-14] takes the control that was pressed when the browser has not focused it, and forgets it with the last modal', () => {
    const outer = make('outer'); part('opener').blur(); part('other').click(); expect(document.activeElement).toBe(document.body);
    outer.set(true); outer.set(false); expect(document.activeElement).toBe(part('other'));
    // The control that a component names comes first.
    part('opener').focus(); outer.modal.opener = part('other'); outer.set(true); outer.set(false); expect(document.activeElement).toBe(part('other')); part('opener').focus(); outer.set(true); outer.set(false); expect(document.activeElement).toBe(part('opener'));
    const remove = vi.spyOn(document, 'removeEventListener'); outer.modal.destroy(); expect(remove).toHaveBeenCalledWith('click', expect.any(Function), true);
  });
  it('[MODAL-23] a control that was named for an opening that never came gives way to the one that is pressed later', () => {
    const outer = make('outer'); outer.modal.opener = part('opener'); part('other').focus(); part('other').click(); outer.set(true); outer.set(false); expect(document.activeElement).toBe(part('other'));
    // It still counts when the opening comes late, also after a press beside every control.
    part('other').focus(); outer.modal.opener = part('opener'); document.body.click(); outer.set(true); outer.set(false); expect(document.activeElement).toBe(part('opener'));
  });
  it('[MODAL-15] gives the focus to finalFocus, else to the opener, and warns once when neither is left', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); const outer = make('outer');
    outer.settings.finalFocus = () => { log.push(`asked:${outer.open}`); return part('other'); }; outer.set(true); outer.set(false); expect(document.activeElement).toBe(part('other')); expect(log).toContain('asked:false');
    part('opener').focus(); outer.settings.finalFocus = null; outer.set(true); outer.set(false); expect(document.activeElement).toBe(part('opener')); expect(warn).not.toHaveBeenCalled();
    delete outer.settings.finalFocus;
    for (let count = 0; count < 2; count += 1) { const opener = document.createElement('button'); document.body.append(opener); opener.focus(); outer.set(true); opener.remove(); outer.set(false); }
    expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]![0]).toMatch(/^Hawiyah: Dialog closed, .*"finalFocus"/);
  });
  it('[MODAL-16] warns once when nothing names the dialog', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); const outer = make('outer'), inner = make('inner'); outer.set(true); outer.set(false); inner.set(true); inner.set(false); expect(warn).not.toHaveBeenCalled();
    part('outer-title').textContent = ' '; for (let count = 0; count < 2; count += 1) { outer.set(true); outer.set(false); } expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]![0]).toMatch(/^Hawiyah: Dialog opened a dialog that nothing names/);
  });
  it('[MODAL-17] reports only the state that was reached when a change is reversed, and nothing after the end', async () => {
    const outer = make('outer'); outer.set(true); outer.set(false); outer.set(true); await settled(); expect(log.filter(entry => /arrived|left/.test(entry))).toEqual(['outer:arrived']);
    log = []; outer.set(false); outer.modal.destroy(); await settled(); expect(log).toEqual(['outer:closed']); outer.modal.sync(true); expect(outer.dialog.open).toBe(false);
  });
  describe('[MODAL-19] a finger that pushes it over the edge', () => {
    function drawer(edge: string, settings: Partial<ModalSettings> = {}) {
      const outer = make('outer', settings); outer.dialog.style.setProperty('--_hw-swipe-edge', edge); giveSize(outer.dialog, 200);
      outer.dialog.insertAdjacentHTML('afterbegin', '<header><span id="bar"></span></header><p id="text">Text</p>'); outer.set(true); return outer;
    }
    it('asks with the reason swipe and closes; what the application refuses comes back', () => {
      const asked: string[] = []; let refuse = true; const outer = drawer('end', { onCloseRequest: request => { asked.push(request.reason, request.event.type); if (refuse) request.preventDefault(); } });
      swipe(part('text'), 120, 0); expect(asked).toEqual(['swipe', 'pointerup']); expect(outer.open).toBe(true); expect(outer.dialog.style.getPropertyValue('--hw-swipe-offset')).toBe(''); expect(document.activeElement).toBe(part('outer-button'));
      swipe(part('text'), -120, 0); swipe(part('text'), 60, 0); swipe(part('text'), 120, 0, { pointerType: 'mouse' }); expect(asked).toHaveLength(2);
      refuse = false; swipe(part('text'), 120, 0); expect(outer.open).toBe(false); expect(outer.dialog.open).toBe(false); expect(document.activeElement).toBe(part('opener'));
      expect(outer.dialog.hasAttribute('data-hw-swiping')).toBe(false); expect(outer.dialog.style.getPropertyValue('--hw-swipe-offset')).toBe('');
    });
    it('is off with closeOnBackdrop, for a dialog in the middle, on a field, beside the panel and in a dialog inside', () => {
      const onCloseRequest = vi.fn(); const outer = drawer('end', { onCloseRequest, closeOnBackdrop: false }); swipe(part('text'), 120, 0); outer.settings.closeOnBackdrop = true;
      swipe(part('file'), 120, 0); touch(outer.dialog, 'pointerdown', [50, 150, 0]); touch(outer.dialog, 'pointermove', [250, 150, 500]); touch(outer.dialog, 'pointerup', [250, 150, 1000]);
      outer.dialog.append(part('inner')); const inner = make('inner'); inner.set(true); swipe(part('inner-button'), 120, 0); inner.set(false);
      outer.dialog.style.setProperty('--_hw-swipe-edge', 'none'); swipe(part('text'), 120, 0); expect(onCloseRequest).not.toHaveBeenCalled(); expect(outer.open).toBe(true);
      outer.dialog.style.setProperty('--_hw-swipe-edge', 'end'); swipe(part('text'), 120, 0); expect(onCloseRequest).toHaveBeenCalledTimes(1);
    });
    it('begins on the header at the lower edge, because the body scrolls that way', () => {
      const outer = drawer('bottom'); swipe(part('text'), 0, 120); expect(outer.open).toBe(true); swipe(part('bar'), 0, 120); expect(outer.open).toBe(false);
    });
    it('ends with the dialog: nothing listens to a closed one, and a finger that is still down moves nothing', () => {
      const outer = drawer('end'); touch(part('text'), 'pointerdown', [150, 150, 0]); touch(part('text'), 'pointermove', [200, 150, 500]); expect(outer.dialog.style.getPropertyValue('--hw-swipe-offset')).toBe('50px');
      outer.set(false); expect(outer.dialog.getAttribute('style')).not.toContain('--hw-swipe-offset'); touch(part('text'), 'pointermove', [220, 150, 600]); touch(part('text'), 'pointerup', [300, 150, 700]); expect(outer.dialog.hasAttribute('data-hw-swiping')).toBe(false); expect(log.filter(entry => entry === 'outer:closed')).toHaveLength(1);
    });
  });
  it('[MODAL-20] keeps no value of an earlier closing', () => {
    const outer = make('outer'), values: string[] = []; outer.dialog.addEventListener('close', () => values.push(outer.dialog.returnValue));
    outer.set(true); outer.dialog.close('saved'); outer.set(true); press(part('outer-button')); outer.set(true); outer.set(false); expect(values).toEqual(['saved', '', '']);
  });
  it('[MODAL-21] is not closed by the report of a closing that comes after it has opened again', async () => {
    stubLateNativeDialog(); const outer = make('outer'); outer.set(true); outer.set(false); outer.set(true); await settled(); await settled();
    expect([outer.open, outer.dialog.open]).toEqual([true, true]); expect(log).toEqual(['outer:open', 'outer:closed', 'outer:open', 'outer:arrived']);
  });
  it('[MODAL-22] follows the visible part of the window and the body that scrolls while it is open, and leaves nothing on a closed dialog', () => {
    vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { height: 500, offsetTop: 0, scale: 1 })); const outer = make('outer'); part('outer-button').remove(); part('file').remove();
    const addBody = () => { const body = document.createElement('div'); body.className = 'hw-dialog-body'; body.textContent = 'Text'; for (const [name, value] of [['scrollHeight', 900], ['clientHeight', 300]] as const) Object.defineProperty(body, name, { value }); outer.dialog.append(body); return body; };
    let body = addBody(); outer.set(true); expect(outer.dialog.style.getPropertyValue('--hw-visible-block-size')).toBe('500px'); expect(body.getAttribute('tabindex')).toBe('0'); expect(body.getAttribute('aria-labelledby')).toBe('outer-title');
    // The application has rendered another body.
    body.remove(); body = addBody(); expect(body.hasAttribute('tabindex')).toBe(false); outer.modal.refresh(); expect(body.getAttribute('tabindex')).toBe('0');
    outer.set(false); expect(outer.dialog.getAttribute('style') || null).toBeNull(); expect(body.hasAttribute('tabindex')).toBe(false);
  });
  describe('a dialog inside another one', () => {
    const locked = () => document.documentElement.hasAttribute('data-hw-scroll-locked'); let warn: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      // As in a browser: the close event comes in a later task, and the dialog says that it is a modal one.
      stubLateNativeDialog(); part('outer').append(part('inner')); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); const { matches } = Element.prototype;
      vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) { return selector === ':modal' ? (this as HTMLDialogElement).open : matches.call(this, selector); });
    });
    it('[MODAL-24] waits for the one around it and opens after it, so the focus goes back step by step', async () => {
      const inner = make('inner'), outer = make('outer');
      // The effects of a component run after those of its children.
      inner.set(true); expect([inner.dialog.open, locked()]).toEqual([false, false]); outer.set(true); await settled();
      expect([outer.dialog.open, inner.dialog.open]).toEqual([true, true]); expect(outer.dialog.hasAttribute('data-hw-covered')).toBe(true); expect(document.activeElement).toBe(part('inner-button'));
      inner.set(false); expect(document.activeElement).toBe(part('outer-button')); outer.set(false); expect(document.activeElement).toBe(part('opener')); expect(warn).not.toHaveBeenCalled();
      // One that is not wanted any more by then stays closed.
      inner.set(true); inner.set(false); outer.set(true); await settled(); expect(inner.dialog.open).toBe(false); outer.set(false); await settled();
      inner.set(true); inner.modal.destroy(); outer.set(true); await settled(); expect(inner.dialog.open).toBe(false);
    });
    it('[MODAL-25] closes with the one around it and says so, and the page is free', async () => {
      const inner = make('inner'), outer = make('outer'); outer.set(true); inner.set(true); await settled(); log = [];
      outer.set(false); expect([outer.dialog.open, inner.dialog.open]).toEqual([false, false]); expect(document.activeElement).toBe(part('opener'));
      await settled(); await settled(); expect(log.filter(entry => entry.endsWith('closed'))).toEqual(['outer:closed', 'inner:closed']); expect(log.filter(entry => entry.endsWith('left')).sort()).toEqual(['inner:left', 'outer:left']);
      expect([inner.open, locked()]).toEqual([false, false]); expect(document.activeElement).toBe(part('opener')); outer.set(true); await settled(); expect(inner.dialog.open).toBe(false);
      // The browser closes the one around, for example through a call of the application.
      inner.set(true); outer.dialog.close(); await settled(); await settled(); expect([outer.open, inner.open, locked()]).toEqual([false, false, false]);
    });
    it('[MODAL-26] keeps nobody from the page while the application holds it open in one that is closed, and says why it is not seen', async () => {
      const outer = make('outer'), dialog = part<HTMLDialogElement>('inner'), modal = createModal(dialog, () => ({ component: 'ConfirmDialog', onClose() {} })); modals.push(modal);
      outer.set(true); modal.sync(true); expect(dialog.open).toBe(true); outer.set(false); await settled(); modal.sync(true); expect([dialog.open, locked()]).toEqual([false, false]);
      await settled(); expect(warn.mock.calls).toEqual([[expect.stringMatching(/^Hawiyah: ConfirmDialog is open inside a dialog that is closed, /)]]);
      outer.set(true); await settled(); expect(dialog.open).toBe(true); expect(document.activeElement).toBe(part('inner-button')); modal.sync(false); expect(document.activeElement).toBe(part('outer-button'));
    });
  });
  it('[MODAL-18] leaves a dialog alone that the application opened with its own call', () => {
    const outer = make('outer', { onCloseRequest: vi.fn() }); outer.dialog.showModal(); expect(outer.modal.cancel(Object.assign(new Event('cancel', { cancelable: true })))).toBe(false);
    const cancel = new Event('cancel', { cancelable: true }); outer.dialog.dispatchEvent(cancel); expect(cancel.defaultPrevented).toBe(false); outer.dialog.close(); expect(log).toEqual([]);
  });
});
