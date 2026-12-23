// Every helper for something that opens, moves or scrolls is started, brought into the middle of its work, and ended twice.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { observeOverflow, reserveBottomSpace } from '../src/index.js';
import { bindSwipeDismiss, bindToastSwipe, createHoverTimer, createModal, createSwipe, holdFields, lockPageScroll, observeItemOverflow, observeOpenModal, observeOutsidePress, observeScrollableBody, observeVisibleArea, openInTopLayer, placePanel, watchCloseRequest } from '../src/internal.js';
import { countListeners, giveBox, giveWindow, stubObservers, watched } from './fixtures/layout';

let dialog: HTMLDialogElement; let body: HTMLElement; let trigger: HTMLElement;
const pointer = (target: EventTarget, type: string, clientX = 0) => { target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: 1, clientX })); };
beforeEach(() => {
  vi.useFakeTimers(); stubObservers(); giveWindow(1000, 600); vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { width: 1000, height: 400, offsetTop: 0, scale: 1 })); vi.stubGlobal('CloseWatcher', class extends EventTarget { destroy() {} });
  Object.assign(HTMLElement.prototype, { showPopover() {}, hidePopover() {} });
  document.body.innerHTML = '<dialog open aria-labelledby="title"><h2 id="title">Title</h2><div class="body"><p>Text</p></div><button>Open</button></dialog>'; dialog = document.querySelector('dialog')!; body = document.querySelector('.body')!; trigger = document.querySelector('button')!;
  for (const element of [body, trigger]) giveBox(element, { left: 100, top: 100, width: 200, height: 40 }); for (const [name, value] of [['scrollHeight', 900], ['clientHeight', 200], ['scrollWidth', 900], ['clientWidth', 200], ['scrollTop', 10]] as const) Object.defineProperty(body, name, { configurable: true, writable: true, value });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); for (const name of ['showPopover', 'hidePopover']) delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name]; document.body.replaceChildren(); });

const helpers: Record<string, () => () => void> = {
  placePanel: () => placePanel(body, trigger, { placement: 'bottom', align: 'start' }),
  openInTopLayer: () => openInTopLayer(body),
  observeOutsidePress: () => observeOutsidePress(document, () => false, () => {}),
  watchCloseRequest: () => watchCloseRequest(body, () => {}),
  lockPageScroll: () => lockPageScroll(dialog),
  createModal: () => { let open = false; Object.defineProperty(dialog, 'open', { get: () => open }); dialog.showModal = () => { open = true; }; dialog.close = () => { open = false; }; body.className = 'hw-dialog-body'; const modal = createModal(dialog, () => ({ component: 'Dialog', onClose() {} })); modal.sync(true); trigger.click(); return () => { modal.destroy(); body.className = 'body'; }; },
  holdFields: () => { body.innerHTML = '<input value="a"><input type="checkbox"><select><option>A</option></select>'; const release = holdFields(body); return () => { release(); body.innerHTML = '<p>Text</p>'; }; },
  observeOpenModal: () => observeOpenModal(document, () => {}),
  createHoverTimer: () => { const timer = createHoverTimer(document, { openDelay: 300, closeDelay: 100, onChange: () => {} }); timer.bind(trigger, body); pointer(trigger, 'pointerdown'); vi.advanceTimersByTime(500); pointer(trigger, 'pointerup'); return timer.destroy; },
  createSwipe: () => { const { destroy } = createSwipe(body, { getIndex: () => 0, getCount: () => 2, canMove: () => true, onMove: () => {}, onEnd: () => {} }); pointer(body, 'pointerdown'); pointer(body, 'pointermove', 50); return destroy; },
  bindSwipeDismiss: () => { const stop = bindSwipeDismiss(body, { edge: () => 'end', onDismiss: () => true }); body.style.overflow = ''; pointer(body, 'pointerdown'); pointer(body, 'pointermove', 50); return stop; },
  bindToastSwipe: () => { body.innerHTML = '<p data-hw-toast="a" style="--_hw-swipe-edge: end;">Text<button data-hw-dismiss=""></button></p>'; const authored = body.innerHTML; const toast = body.querySelector('p')!; const stop = bindToastSwipe(body, () => {}); body.style.overflow = ''; pointer(toast, 'pointerdown'); pointer(toast, 'pointermove', 50); return () => { stop(); if (body.innerHTML === authored) body.innerHTML = '<p>Text</p>'; }; },
  observeVisibleArea: () => { const stop = observeVisibleArea(body); visualViewport!.dispatchEvent(new Event('resize')); return stop; },
  observeScrollableBody: () => { const stop = observeScrollableBody(body, 'title'); body.dispatchEvent(new Event('scroll')); return stop; },
  reserveBottomSpace: () => reserveBottomSpace(body),
  observeOverflow: () => { const { refresh, destroy } = observeOverflow(body); refresh(); return destroy; },
  observeItemOverflow: () => { const { refresh, destroy } = observeItemOverflow(dialog, () => [trigger], 0); refresh(); return destroy; },
};

describe('the end of a helper', () => {
  it.each(Object.keys(helpers))('[HELPER-02] %s leaves no listener, observer, timer, attribute or property', name => {
    const page = () => document.documentElement.outerHTML; const before = page(); const left = countListeners(); const stop = helpers[name]!(); expect(left().length + watched() + vi.getTimerCount() + Number(page() !== before)).toBeGreaterThan(0);
    stop(); expect(left()).toEqual([]); expect(watched()).toBe(0); expect(vi.getTimerCount()).toBe(0); expect(page()).toBe(before); stop(); expect(page()).toBe(before);
  });
});
