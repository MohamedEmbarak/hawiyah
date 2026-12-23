// @vitest-environment node
// The helpers for everything that opens, moves or scrolls, on a server: both entries load where no document exists, and with
// a document that has no layout, like the one of Angular's platform-server, nothing happens.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as core from '@hawiyah/core';
import * as internal from '@hawiyah/core/internal';

afterEach(() => { vi.useRealTimers(); });

describe('the helpers without a browser', () => {
  it('[HELPER-01] load without a document, and announce() says nothing', () => {
    expect(typeof document).toBe('undefined'); expect(typeof window).toBe('undefined'); vi.useFakeTimers();
    expect(() => { core.announce('Saved'); core.announce('Failed', { politeness: 'assertive' }); internal.prepareAnnouncer(); }).not.toThrow(); expect(vi.getTimerCount()).toBe(0);
  });
  it('[HELPER-01] do nothing with a document that has no layout, and still return what ends them', () => {
    vi.useFakeTimers(); const touched: string[] = [];
    // Whatever a helper would do with such an element is noted: read a size, write an attribute, or listen.
    const guard = <T extends object>(name: string, known: T): T => new Proxy(known, { get: (target, key) => { if (key in target) return Reflect.get(target, key); touched.push(`${name}.${String(key)}`); return undefined; } });
    const view = guard('window', { setTimeout, clearTimeout }); const documentElement = guard('root', { ownerDocument: null as unknown, getBoundingClientRect: undefined }); const page = guard('document', { defaultView: view, documentElement, nodeType: 9 }) as unknown as Document; documentElement.ownerDocument = page;
    const element = guard('element', { ownerDocument: page, nodeType: 1, getBoundingClientRect: undefined, showModal: undefined, showPopover: undefined }) as unknown as HTMLDialogElement; const listener = () => { touched.push('listener'); }; const timer = internal.createHoverTimer(page, { openDelay: 0, closeDelay: 0, onChange: listener }); timer.show();
    const ends: Array<() => void> = [
      internal.placePanel(element, element, { placement: 'bottom', align: 'start', onPlace: listener }), internal.openInTopLayer(element), internal.observeOutsidePress(page, () => false, listener), internal.watchCloseRequest(element, listener), internal.lockPageScroll(element), internal.observeOpenModal(page, listener),
      timer.bind(element), () => timer.close(), () => { timer.release(); }, () => timer.destroy(), internal.createSwipe(element, { getIndex: () => 0, getCount: () => 2, canMove: () => true, onMove: listener, onEnd: listener }).destroy, internal.bindSwipeDismiss(element, { edge: () => 'end', onDismiss: () => true }), internal.bindCarousel(element, { parentElement: element } as unknown as HTMLElement, { getState: () => internal.getCarouselState(0, 2, 1, false), canSwipe: () => true, onTurn: listener, onFit: listener }).destroy, internal.observeVisibleArea(element), internal.observeScrollableBody(element, 'title'),
      core.reserveBottomSpace(element), core.observeOverflow(element, { onChange: listener }).destroy, core.observeOverflow(element).refresh, internal.observeItemOverflow(element, () => [element], 0, listener).destroy,
    ];
    internal.revealInline(element, element); internal.openWithFocus(element, 'title'); for (const end of [...ends, ...ends]) end(); expect(touched).toEqual([]); expect(timer.open).toBe(false); expect(internal.observeItemOverflow(element, () => [], 0).hidden).toEqual([]); expect(vi.getTimerCount()).toBe(0);
  });
});
