import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lockPageScroll, observeOutsidePress, openInTopLayer, openWithFocus, placePanel, watchCloseRequest, type PanelOptions } from '../src/internal.js';
import { requestSearchDialogClose } from '../src/search-suggestions.js';
import { countListeners, FakeIntersectionObserver, FakeResizeObserver, giveBox, giveWindow, rect, report, stubObservers, watched, type Box } from './fixtures/layout';

const page = document.documentElement; let ends: Array<() => void> = [];
const variable = (element: HTMLElement, name: string) => element.style.getPropertyValue(`--hw-panel-${name}`);
const at = (element: HTMLElement) => [element.dataset.side, variable(element, 'x'), variable(element, 'y')];
beforeEach(() => { vi.useFakeTimers(); stubObservers(); });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren(); page.removeAttribute('dir'); });

/** A trigger and a panel of `size`, in a window of 1000 by 600. As in a browser, the panel is never higher than its limit. */
function scene(anchor: Box, size: { width: number; height: number }, { rtl = false, position = 'fixed', root = false } = {}) {
  const view = giveWindow(1000, 600); const holder = document.createElement('div'); holder.innerHTML = '<div class="outer"><div class="root"><button>Open</button><div class="panel"></div></div></div>'; document.body.append(holder);
  const [outer, frame, trigger, panel] = ['.outer', '.root', 'button', '.panel'].map(selector => holder.querySelector<HTMLElement>(selector)!) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  if (position === 'absolute') frame.style.position = 'relative';
  panel.style.position = position; if (rtl) panel.style.direction = 'rtl';
  giveBox(trigger, () => anchor); giveBox(frame, () => root ? { ...anchor, left: anchor.left - 20, width: anchor.width + 40 } : anchor);
  const positions: string[] = [];
  giveBox(panel, () => { positions.push(panel.style.position); const limit = Number.parseFloat(variable(panel, 'available-block-size')); return { left: 0, top: 0, width: size.width, height: Number.isNaN(limit) ? size.height : Math.min(size.height, limit) }; });
  const place = (options: Partial<PanelOptions> = {}) => { const stop = placePanel(panel, trigger, { placement: 'bottom', align: 'start', ...options }); ends.push(stop); return stop; };
  return { view, anchor, size, outer, frame, trigger, panel, positions, place };
}
const frame = () => vi.advanceTimersByTime(20);
const scroll = (target: EventTarget) => { target.dispatchEvent(new Event('scroll', { bubbles: target === document })); };

describe('placePanel', () => {
  it('[PANEL-10] puts the panel on the side that was asked for, 8 pixels from its trigger', () => {
    for (const [placement, expected] of [['bottom', ['bottom', '400px', '348px']], ['top', ['top', '400px', '192px']], ['start', ['start', '192px', '300px']], ['end', ['end', '508px', '300px']]] as const) {
      const { panel, place } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 100 }); const stop = place({ placement }); expect(at(panel)).toEqual(expected); stop();
    }
    const { panel, place } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 100 }); place({ gap: 2 }); expect(at(panel)).toEqual(['bottom', '400px', '342px']);
  });
  it('[PANEL-10] lines up in the direction of the text', () => {
    const anchor = { left: 400, top: 300, width: 100, height: 40 }; const size = { width: 60, height: 20 };
    const place = (options: Partial<PanelOptions>, rtl = false) => { const built = scene(anchor, size, { rtl }); built.place(options); return at(built.panel); };
    expect(place({ align: 'start' })).toEqual(['bottom', '400px', '348px']); expect(place({ align: 'center' })).toEqual(['bottom', '420px', '348px']); expect(place({ align: 'end' })).toEqual(['bottom', '440px', '348px']);
    expect(place({ align: 'start' }, true)).toEqual(['bottom', '440px', '348px']); expect(place({ align: 'center' }, true)).toEqual(['bottom', '420px', '348px']); expect(place({ align: 'end' }, true)).toEqual(['bottom', '400px', '348px']);
    expect(place({ placement: 'start', align: 'start' })).toEqual(['start', '332px', '300px']); expect(place({ placement: 'start', align: 'center' })).toEqual(['start', '332px', '310px']); expect(place({ placement: 'start', align: 'end' })).toEqual(['start', '332px', '320px']);
    expect(place({ placement: 'start' }, true)).toEqual(['start', '508px', '300px']); expect(place({ placement: 'end' }, true)).toEqual(['end', '332px', '300px']);
  });
  it('[PANEL-10] keeps the side while the panel fits or the other side has no more room, and else takes the opposite one', () => {
    const place = (top: number, height: number, placement: PanelOptions['placement'] = 'bottom') => { const built = scene({ left: 400, top, width: 100, height: 40 }, { width: 200, height }); built.place({ placement }); return built.panel.dataset.side; };
    // Below 400 there are 144 pixels, and 384 above it.
    expect(place(400, 144)).toBe('bottom'); expect(place(400, 145)).toBe('top'); expect(place(400, 500)).toBe('top'); expect(place(400, 500, 'top')).toBe('top'); expect(place(400, 300, 'top')).toBe('top');
    // In the middle both sides have the same room, and the panel fits on neither.
    expect(place(280, 400)).toBe('bottom'); expect(place(280, 400, 'top')).toBe('top');
  });
  it('[PANEL-10] beside the trigger it takes the other side, and with no room on either goes below or above it', () => {
    const place = (left: number, width: number, placement: PanelOptions['placement'], top = 100, rtl = false) => { const built = scene({ left, top, width: 100, height: 40 }, { width, height: 200 }, { rtl }); built.place({ placement }); return at(built.panel); };
    expect(place(100, 300, 'start')).toEqual(['end', '208px', '100px']); expect(place(700, 300, 'end')).toEqual(['start', '392px', '100px']); expect(place(100, 300, 'end', 100, true)).toEqual(['start', '208px', '100px']);
    expect(place(400, 600, 'end')).toEqual(['bottom', '392px', '148px']); expect(place(400, 600, 'start', 500)).toEqual(['top', '392px', '292px']);
  });
  it('[PANEL-10] moves along the edge until the gutter is free, and a panel that is too wide shows where its text starts', () => {
    const place = (left: number, width: number, options: Partial<PanelOptions> = {}, rtl = false) => { const built = scene({ left, top: 100, width: 40, height: 40 }, { width, height: 50 }, { rtl }); built.place(options); return variable(built.panel, 'x'); };
    expect(place(900, 200)).toBe('792px'); expect(place(20, 200, { align: 'end' })).toBe('8px'); expect(place(900, 200, { gutter: 20 })).toBe('780px');
    expect(place(500, 1200)).toBe('8px'); expect(place(500, 1200, {}, true)).toBe('-208px');
  });
  it('[PANEL-10] beside the trigger it moves up and down until the gutter is free', () => {
    const place = (top: number, height: number, align: PanelOptions['align'] = 'start') => { const built = scene({ left: 400, top, width: 40, height: 40 }, { width: 100, height }); built.place({ placement: 'end', align }); return variable(built.panel, 'y'); };
    expect(place(500, 200)).toBe('392px'); expect(place(20, 200, 'end')).toBe('8px'); expect(place(300, 200)).toBe('300px');
  });
  it('[PANEL-11] says how much room there is, with 8rem at the least, and how wide the trigger is', () => {
    const { panel, place } = scene({ left: 400, top: 100, width: 123.456, height: 40 }, { width: 200, height: 900 }); place();
    expect(variable(panel, 'available-block-size')).toBe('444px'); expect(variable(panel, 'anchor-inline-size')).toBe('123.46px');
    page.style.fontSize = '20px'; const low = scene({ left: 400, top: 60, width: 100, height: 480 }, { width: 200, height: 900 }); low.place(); page.removeAttribute('style');
    // 44 pixels on either side: the panel covers its trigger and stays in the window.
    expect(variable(low.panel, 'available-block-size')).toBe('160px'); expect(at(low.panel)).toEqual(['bottom', '400px', '432px']);
    const beside = scene({ left: 400, top: 100, width: 100, height: 40 }, { width: 200, height: 900 }); beside.place({ placement: 'end' }); expect(variable(beside.panel, 'available-block-size')).toBe('584px'); expect(variable(beside.panel, 'y')).toBe('8px');
  });
  it('[PANEL-11] says where the middle of the trigger is, away from the corners of the panel', () => {
    const beak = (anchor: Partial<Box>, size: { width: number; height: number }, options: Partial<PanelOptions> = {}, rtl = false) => { const built = scene({ left: 400, top: 300, width: 100, height: 40, ...anchor }, size, { rtl }); built.place(options); return variable(built.panel, 'beak-offset'); };
    const panel = { width: 300, height: 100 };
    expect(beak({}, panel)).toBe('50px'); expect(beak({}, panel, {}, true)).toBe('50px'); expect(beak({}, panel, { align: 'end' })).toBe('250px'); expect(beak({}, panel, { align: 'center' })).toBe('150px');
    expect(beak({ width: 10 }, panel)).toBe('16px'); expect(beak({ width: 10 }, panel, { align: 'end' })).toBe('284px'); expect(beak({ left: 980, width: 10 }, panel)).toBe('284px');
    expect(beak({}, panel, { placement: 'end' })).toBe('20px'); expect(beak({ height: 10 }, { width: 100, height: 24 }, { placement: 'end' })).toBe('12px');
  });
  it('[PANEL-12] without the top layer it writes only the shift, and is measured outside the line that holds it', () => {
    const { panel, positions, place } = scene({ left: 900, top: 100, width: 60, height: 40 }, { width: 200, height: 50 }, { position: 'absolute' }); place();
    expect(variable(panel, 'shift')).toBe('-108px'); expect(at(panel)).toEqual(['bottom', '', '']); expect(new Set(positions)).toEqual(new Set(['fixed'])); expect(panel.style.position).toBe('absolute');
  });
  it('[PANEL-12] without the top layer it counts from the element that the stylesheet places it in', () => {
    // The panel starts at the edge of its root, 20 pixels before the trigger. The width and the beak belong to the trigger.
    const { panel, place } = scene({ left: 860, top: 100, width: 60, height: 40 }, { width: 200, height: 50 }, { position: 'absolute', root: true }); place();
    expect(variable(panel, 'shift')).toBe('-48px'); expect(variable(panel, 'anchor-inline-size')).toBe('60px'); expect(variable(panel, 'beak-offset')).toBe('98px');
    const beside = scene({ left: 400, top: 540, width: 60, height: 40 }, { width: 200, height: 100 }, { position: 'absolute' }); beside.place({ placement: 'end' }); expect(variable(beside.panel, 'shift')).toBe('-48px'); expect(beside.panel.dataset.side).toBe('end');
  });
  it('[PANEL-12] measures again when an absolute panel brings a scroll bar', () => {
    const built = scene({ left: 900, top: 100, width: 60, height: 40 }, { width: 200, height: 50 }, { position: 'absolute' });
    vi.mocked(Object.getOwnPropertyDescriptor(page, 'clientWidth')!.get!).mockImplementation(() => variable(built.panel, 'shift') ? 985 : 1000);
    built.place(); expect(variable(built.panel, 'shift')).toBe('-123px');
  });
  it('[PANEL-12] carries its side before it is measured, because the stylesheet can depend on it', () => {
    const { panel, place } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 100 }); panel.removeAttribute('style'); panel.setAttribute('popover', 'manual');
    const sheet = document.createElement('style'); sheet.textContent = '.panel { position: absolute; } .panel[popover][data-side] { position: fixed; }'; document.body.append(sheet);
    place({ placement: 'top' }); expect(at(panel)).toEqual(['top', '400px', '192px']); expect(variable(panel, 'shift')).toBe('');
  });
  it('[PANEL-13] keeps its side when only its own size changes', () => {
    const { panel, size, place } = scene({ left: 400, top: 400, width: 100, height: 40 }, { width: 200, height: 300 }); place(); expect(at(panel)).toEqual(['top', '400px', '92px']);
    // The list becomes shorter while the reader types. It would fit below now, but stays and follows its trigger.
    size.height = 100; report(FakeResizeObserver, [panel]); expect(at(panel)).toEqual(['top', '400px', '292px']);
    size.height = 380; report(FakeResizeObserver, [panel]); expect(at(panel)).toEqual(['top', '400px', '12px']); expect(vi.getTimerCount()).toBe(0);
  });
  it('[PANEL-13] chooses the side again when a scroll or a resize leaves too little room on it', () => {
    const { panel, anchor, size, view, outer, place } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 200 }); place(); expect(panel.dataset.side).toBe('bottom');
    anchor.top = 340; scroll(outer); frame(); expect(at(panel)).toEqual(['bottom', '400px', '388px']);
    anchor.top = 400; scroll(outer); frame(); expect(at(panel)).toEqual(['top', '400px', '192px']);
    // There is room below again, but the panel fits where it is.
    anchor.top = 300; scroll(outer); frame(); expect(panel.dataset.side).toBe('top'); anchor.top = 150; scroll(outer); frame(); expect(panel.dataset.side).toBe('bottom');
    // The window becomes lower: 94 pixels are left below, 134 above.
    view.height = 300; window.dispatchEvent(new Event('resize')); frame(); expect(at(panel)).toEqual(['top', '400px', '8px']); expect(variable(panel, 'available-block-size')).toBe('134px');
    // The panel is held back by its limit, so the full height is measured again before the side changes.
    size.height = 250; view.height = 500; window.dispatchEvent(new Event('resize')); frame(); expect(at(panel)).toEqual(['bottom', '400px', '198px']); expect(variable(panel, 'available-block-size')).toBe('294px');
  });
  it('[PANEL-13] listens to every scroll that moves the trigger, and works once per frame', () => {
    const { panel, anchor, outer, trigger, positions, place } = scene({ left: 400, top: 100, width: 100, height: 40 }, { width: 200, height: 50 }); place(); const other = document.createElement('div'); document.body.append(other);
    anchor.top = 120; scroll(other); scroll(panel); frame(); expect(variable(panel, 'y')).toBe('148px');
    positions.length = 0; scroll(outer); scroll(document); window.dispatchEvent(new Event('resize')); expect(positions).toEqual([]); frame(); expect(variable(panel, 'y')).toBe('168px'); const once = positions.length;
    positions.length = 0; scroll(outer); frame(); expect(positions).toHaveLength(once);
    // What appears above the trigger makes an element around it larger; an opening dialog moves it with an animation.
    anchor.top = 200; report(FakeResizeObserver, [outer]); frame(); expect(variable(panel, 'y')).toBe('248px'); anchor.top = 220; outer.dispatchEvent(new Event('animationend', { bubbles: true })); frame(); expect(variable(panel, 'y')).toBe('268px');
    anchor.height = 60; report(FakeResizeObserver, [trigger]); frame(); expect(variable(panel, 'y')).toBe('288px');
  });
  it('[PANEL-13] follows the part of the window above the on-screen keyboard, and ignores a pinch zoom', () => {
    const visual = Object.assign(new EventTarget(), { width: 1000, height: 600, offsetTop: 0, scale: 1 }); vi.stubGlobal('visualViewport', visual);
    const { panel, place } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 200 }); place(); expect(panel.dataset.side).toBe('bottom');
    visual.height = 360; visual.dispatchEvent(new Event('resize')); frame(); expect(at(panel)).toEqual(['top', '400px', '92px']); expect(variable(panel, 'available-block-size')).toBe('284px');
    visual.scale = 2; visual.height = 150; visual.dispatchEvent(new Event('resize')); frame(); expect(at(panel)).toEqual(['top', '400px', '92px']);
  });
  it('[PANEL-14] says whether a side had room, after it has returned and then when the answer changes', async () => {
    const { anchor, outer, panel, size, place } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 300 }); const onPlace = vi.fn(); place({ onPlace }); expect(onPlace).not.toHaveBeenCalled();
    await Promise.resolve(); expect(onPlace.mock.calls).toEqual([[false]]); scroll(outer); frame(); expect(onPlace).toHaveBeenCalledTimes(1);
    anchor.top = 100; scroll(outer); frame(); expect(onPlace.mock.calls).toEqual([[false], [true]]);
    // A panel that grows keeps its place, and what does not fit scrolls inside it.
    size.height = 900; report(FakeResizeObserver, [panel]); frame(); expect(variable(panel, 'available-block-size')).toBe('444px'); expect(onPlace).toHaveBeenCalledTimes(2);
  });
  it('[PANEL-14] can be stopped by the function that hears the answer', async () => {
    const { panel, trigger } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 300 }); const calls: boolean[] = [];
    const stop = placePanel(panel, trigger, { placement: 'bottom', align: 'start', onPlace: fits => { calls.push(fits); stop(); } }); await Promise.resolve(); expect(calls).toEqual([false]); expect(panel.dataset.side).toBeUndefined();
    const silent = vi.fn(); placePanel(panel, trigger, { placement: 'bottom', align: 'start', onPlace: silent })(); await Promise.resolve(); expect(silent).not.toHaveBeenCalled();
  });
  it('[PANEL-15] follows a point that is no element', () => {
    const { panel, outer } = scene({ left: 0, top: 0, width: 0, height: 0 }, { width: 200, height: 100 }); const point = { left: 300, top: 200, width: 0, height: 0 }; const stop = placePanel(panel, { getBoundingClientRect: () => rect(point) }, { placement: 'bottom', align: 'start', gap: 0 }); ends.push(stop);
    expect(at(panel)).toEqual(['bottom', '300px', '200px']); point.top = 100; scroll(outer); frame(); expect(at(panel)).toEqual(['bottom', '300px', '100px']); scroll(panel); expect(vi.getTimerCount()).toBe(0);
  });
  it('[PANEL-15] takes the content of an anchor that has no box of its own', () => {
    const { panel, trigger } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 100 }); const host = document.createElement('hw-button'); host.style.display = 'contents'; trigger.before(host); host.append(trigger); giveBox(host, { left: 0, top: 0, width: 0, height: 0 });
    ends.push(placePanel(panel, host, { placement: 'bottom', align: 'start' })); expect(at(panel)).toEqual(['bottom', '400px', '348px']);
  });
  it('[PANEL-15] marks a panel in the top layer while its trigger is scrolled out of view', () => {
    const { panel, trigger, place } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 100 }); const stop = place(); const hidden = () => panel.hasAttribute('data-hw-anchor-hidden');
    report(FakeIntersectionObserver, [trigger], { isIntersecting: false }); expect(hidden()).toBe(true); report(FakeIntersectionObserver, [trigger], { isIntersecting: true }); expect(hidden()).toBe(false);
    report(FakeIntersectionObserver, [trigger], { isIntersecting: false }); stop(); expect(hidden()).toBe(false);
    const inline = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 100 }, { position: 'absolute' }); inline.place(); report(FakeIntersectionObserver, [inline.trigger], { isIntersecting: false }); expect(inline.panel.hasAttribute('data-hw-anchor-hidden')).toBe(false);
  });
  it('[PANEL-15] measures the size of the layout while the panel opens with a scale', () => {
    const { panel, place } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 100 }); panel.getBoundingClientRect = () => rect({ left: 0, top: 0, width: 190, height: 95 }); place({ placement: 'top', align: 'end' }); expect(at(panel)).toEqual(['top', '300px', '192px']);
  });
  it('[PANEL-16] leaves nothing behind, also when it is stopped twice', () => {
    const left = countListeners(); const { panel, outer, place } = scene({ left: 400, top: 300, width: 100, height: 40 }, { width: 200, height: 500 }); panel.setAttribute('data-side', 'own'); const before = panel.cloneNode(true) as HTMLElement;
    const stop = place(); scroll(outer); expect(watched()).toBeGreaterThan(0); expect(vi.getTimerCount()).toBe(1); stop(); stop();
    expect(panel.isEqualNode(before)).toBe(true); expect(left()).toEqual([]); expect(watched()).toBe(0); expect(vi.getTimerCount()).toBe(0);
  });
  it('[PANEL-16] where nothing has a size it writes only the side, and measures once there is one', () => {
    const { panel, view, size, place } = scene({ left: 400, top: 500, width: 100, height: 40 }, { width: 200, height: 200 }); view.width = 0; const onPlace = vi.fn(); const stop = place({ onPlace }); expect(panel.dataset.side).toBe('bottom'); expect(panel.getAttribute('style')).toBe('position: fixed;');
    view.width = 1000; size.width = 0; window.dispatchEvent(new Event('resize')); frame(); expect(panel.dataset.side).toBe('bottom'); size.width = 200; report(FakeResizeObserver, [panel]); expect(at(panel)).toEqual(['top', '400px', '292px']); stop(); expect(panel.getAttribute('style')).toBe('position: fixed;');
  });
});

describe('openInTopLayer', () => {
  const open = new Set<Element>(); let shown: string[] = [];
  beforeEach(() => {
    open.clear(); shown = [];
    Object.assign(HTMLElement.prototype, {
      showPopover(this: HTMLElement) { if (!this.isConnected) throw new DOMException('Not connected', 'InvalidStateError'); shown.push(this.getAttribute('popover')!); open.add(this); },
      hidePopover(this: HTMLElement) { shown.push('hidden'); open.delete(this); },
    });
    const { matches } = Element.prototype; vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) { return selector === ':popover-open' || selector === ':modal' ? open.has(this) : matches.call(this, selector); });
  });
  afterEach(() => { for (const name of ['showPopover', 'hidePopover']) delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name]; });
  const panel = () => { const element = document.createElement('div'); document.body.append(element); return element; };
  it('[PANEL-20] opens as a manual popover and takes the attribute away at the end', () => {
    const element = panel(); const close = openInTopLayer(element); expect(shown).toEqual(['manual']); expect(element.getAttribute('popover')).toBe('manual');
    close(); close(); expect(shown).toEqual(['manual', 'hidden']); expect(element.getAttributeNames()).toEqual([]);
  });
  it('[PANEL-20] gives a value of the application back, and leaves a panel alone that is open already', () => {
    const element = panel(); element.setAttribute('popover', 'auto'); openInTopLayer(element)(); expect(element.getAttribute('popover')).toBe('auto');
    open.add(element); shown = []; openInTopLayer(element)(); expect(shown).toEqual([]); expect(open.has(element)).toBe(true);
  });
  it('[PANEL-20] stays behind a panel inside it that is open already, because the effects of a child run first', () => {
    const outer = panel(); const inner = document.createElement('div'); outer.append(inner); const beside = panel(); const ends = [inner, beside, outer].map(openInTopLayer); expect([...open]).toEqual([beside, outer, inner]);
    // A popover that the application has opened itself, and one that it has closed, stay as they are.
    const own = document.createElement('div'); own.setAttribute('popover', 'manual'); outer.append(own); ends.pop()!(); own.showPopover(); inner.hidePopover(); shown = []; ends.push(openInTopLayer(outer)); expect(shown).toEqual(['manual']); expect([...open]).toEqual([beside, own, outer]); own.remove(); open.delete(own);
    for (const end of ends) end(); expect(open.size).toBe(0); for (const element of [outer, inner, beside]) expect(element.getAttributeNames()).toEqual([]);
  });
  it('[PANEL-20] a panel stays in front of the dialog around it that opens after it', () => {
    const dialog = document.createElement('dialog'); const title = document.createElement('h2'); title.id = 'title'; dialog.setAttribute('aria-labelledby', 'title'); const inner = document.createElement('div'); dialog.append(title, inner); document.body.append(dialog); dialog.showModal = () => { dialog.open = true; shown.push('dialog'); };
    for (const target of [undefined, 'title'] as const) { const close = openInTopLayer(inner); shown = []; openWithFocus(dialog, target); expect(shown).toEqual(['dialog', 'hidden', 'manual']); expect(open.has(inner)).toBe(true); close(); }
  });
  it('[PANEL-20] a dialog stays in front of the panel around it that opens after it or once more, with the focus where the reader has it', () => {
    const outer = panel(); outer.innerHTML = '<dialog aria-labelledby="title"><button>Close</button><h2 id="title">Title</h2><input></dialog>'; const dialog = outer.querySelector('dialog')!; const heard = vi.fn(); dialog.addEventListener('close', heard); const sent: Array<() => void> = [];
    dialog.showModal = () => { dialog.open = true; open.add(dialog); (dialog.querySelector<HTMLElement>('[autofocus]') ?? dialog.querySelector('button')!).focus(); };
    // The browser sends the event later, when the dialog is open again.
    dialog.close = () => { dialog.open = false; open.delete(dialog); (document.activeElement as HTMLElement).blur(); sent.push(() => dialog.dispatchEvent(new Event('close'))); };
    openWithFocus(dialog, 'title'); const close = openInTopLayer(outer); expect([...open]).toEqual([outer, dialog]); expect(document.activeElement).toBe(dialog.querySelector('h2'));
    const field = dialog.querySelector('input')!; field.value = 'abcdef'; field.focus(); field.setSelectionRange(2, 4); close(); field.addEventListener('focus', () => field.setSelectionRange(0, 0), { once: true }); const again = openInTopLayer(outer); expect([field.selectionStart, field.selectionEnd]).toEqual([2, 4]); expect([...open]).toEqual([outer, dialog]); expect(document.activeElement).toBe(dialog.querySelector('input')); expect(dialog.querySelector('[autofocus]')).toBeNull();
    expect(sent).toHaveLength(2); for (const send of sent.splice(0)) send(); expect(heard).not.toHaveBeenCalled(); dialog.close(); sent.pop()!(); expect(heard).toHaveBeenCalledTimes(1); again();
  });
  it('[PANEL-20] tolerates a panel that the browser or the framework has taken away', () => {
    const element = panel(); const close = openInTopLayer(element); open.delete(element); element.remove(); close(); expect(shown).toEqual(['manual']); expect(element.hasAttribute('popover')).toBe(false);
    const loose = document.createElement('div'); openInTopLayer(loose)(); expect(loose.hasAttribute('popover')).toBe(false);
  });
  it('[PANEL-20] does nothing in a browser without popovers', () => {
    Object.assign(HTMLElement.prototype, { showPopover: undefined }); const element = panel(); openInTopLayer(element)(); expect(element.getAttributeNames()).toEqual([]);
  });
});

describe('observeOutsidePress', () => {
  let inside: HTMLElement; let outside: HTMLElement; let onPress: ReturnType<typeof vi.fn<(event: PointerEvent) => void>>;
  const send = (target: EventTarget, type: string, options: PointerEventInit = {}) => { const event = new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerType: 'mouse', ...options }); target.dispatchEvent(event); return event; };
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel"><p>Text</p></div><button id="other">Other</button>'; inside = document.querySelector('p')!; outside = document.querySelector('#other')!; onPress = vi.fn();
    ends.push(observeOutsidePress(document, target => document.querySelector('#panel')!.contains(target), onPress));
  });
  it('[PANEL-21] reports a press that starts and ends outside, with every button', () => {
    for (const button of [0, 1, 2]) { send(outside, 'pointerdown', { button }); expect(onPress).toHaveBeenCalledTimes(button); const up = send(outside, 'pointerup', { button }); expect(onPress).toHaveBeenLastCalledWith(up); expect(up.defaultPrevented).toBe(false); }
  });
  it('[PANEL-21] is silent when either half of the press is inside, and when the touch became a scroll', () => {
    send(inside, 'pointerdown'); send(outside, 'pointerup'); send(outside, 'pointerdown'); send(inside, 'pointerup'); send(outside, 'pointerup'); send(outside, 'pointerdown', { pointerType: 'touch' }); send(outside, 'pointercancel', { pointerType: 'touch' }); send(outside, 'pointerup', { pointerType: 'touch' }); expect(onPress).not.toHaveBeenCalled();
  });
  it('[PANEL-21] sees the press before the application stops it, and holds nothing back', () => {
    const heard: string[] = []; for (const type of ['pointerdown', 'pointerup']) outside.addEventListener(type, event => { heard.push(event.type); event.stopPropagation(); }); expect(send(outside, 'pointerdown').defaultPrevented).toBe(false); send(outside, 'pointerup'); expect(heard).toEqual(['pointerdown', 'pointerup']); expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('[PANEL-21] finds the panel around a control in a shadow tree', () => {
    const control = document.createElement('button'); inside.attachShadow({ mode: 'closed' }).append(control); send(control, 'pointerdown'); send(control, 'pointerup'); expect(onPress).not.toHaveBeenCalled();
  });
  it('[PANEL-21] ends', () => { const left = countListeners(); const stop = observeOutsidePress(document, () => false, onPress); expect(left()).toHaveLength(3); stop(); stop(); expect(left()).toEqual([]); });
});

describe('watchCloseRequest', () => {
  const add = (parent: Element = document.body) => { const panel = document.createElement('div'); parent.append(panel); return panel; };
  const watch = (panel: HTMLElement, onClose: () => void, options?: { gesture?: boolean }) => { const stop = watchCloseRequest(panel, onClose, options); ends.push(stop); return stop; };
  const press = (target: EventTarget = document.body, options: KeyboardEventInit = {}) => { const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...options }); target.dispatchEvent(event); return event; };
  it('[PANEL-22] closes the panel that opened last, wherever the focus is, and uses the key up', () => {
    const closed: string[] = []; const page = vi.fn(); window.addEventListener('keydown', page); ends.push(() => window.removeEventListener('keydown', page));
    const stops = ['menu', 'submenu'].map(name => watch(add(), () => { closed.push(name); stops.pop()!(); })); const event = press(); expect(closed).toEqual(['submenu']); expect(event.defaultPrevented).toBe(true); expect(page).not.toHaveBeenCalled();
    press(add()); expect(closed).toEqual(['submenu', 'menu']); expect(press().defaultPrevented).toBe(false); expect(page).toHaveBeenCalledTimes(1);
  });
  it('[PANEL-22] closes what is open inside a panel first, also when the watch of the panel around it began later', () => {
    const closed: string[] = []; const stops: Record<string, () => void> = {}; const open = (name: string, panel: HTMLElement) => { stops[name] = watch(panel, () => { closed.push(name); stops[name]!(); }); }; const outer = add();
    // The effects of a component run after those of its children, and once more when one of their inputs changes.
    open('inner', add(outer)); open('beside', add()); open('outer', outer); press(); press(); press(); expect(closed).toEqual(['beside', 'inner', 'outer']);
  });
  it('[PANEL-22] asks again as long as the application keeps the panel open', () => { const onClose = vi.fn(); watch(add(), onClose); press(); press(); expect(onClose).toHaveBeenCalledTimes(2); });
  it('[PANEL-22] leaves a key alone that a control inside has used or that belongs to a text composition', () => {
    const panel = add(); const input = document.createElement('input'); panel.append(input); const onClose = vi.fn(); watch(panel, onClose); const use = (event: Event) => event.preventDefault(); input.addEventListener('keydown', use); press(input); input.removeEventListener('keydown', use);
    press(input, { isComposing: true }); press(input, { keyCode: 229 }); press(input, { key: 'Enter' }); expect(onClose).not.toHaveBeenCalled(); press(input); expect(onClose).toHaveBeenCalledTimes(1);
  });
  it('[PANEL-22] leaves the key to an open modal that covers the panel', () => {
    const behind = add(); const dialog = document.createElement('dialog'); dialog.open = true; document.body.append(dialog); const onClose = vi.fn(); const inside = vi.fn(); watch(behind, onClose); const release = lockPageScroll(dialog); ends.push(release);
    expect(press().defaultPrevented).toBe(false); const stop = watch(add(dialog), inside); press(); expect(inside).toHaveBeenCalledTimes(1); stop(); press(); release(); press(); expect([inside, onClose].map(({ mock }) => mock.calls.length)).toEqual([1, 1]);
  });
  it('[PANEL-22] skips a panel that has left the document', () => { const first = vi.fn(); const second = vi.fn(); const panel = add(); watch(add(), first); watch(panel, second); panel.remove(); press(); expect(first).toHaveBeenCalledTimes(1); expect(second).not.toHaveBeenCalled(); });
  it('[PANEL-22] has one listener for all panels and none without a panel', () => {
    const left = countListeners(); const [first, second] = [watch(add(), () => {}), watch(add(), () => {})]; expect(left()).toEqual(['document:keydown']); first!(); first!(); expect(left()).toEqual(['document:keydown']); second!(); expect(left()).toEqual([]);
  });
  it('[PANEL-22] a search field leaves Escape to a panel that is open in its dialog', () => {
    document.body.innerHTML = '<dialog><div><input type="search"></div></dialog>'; const dialog = document.querySelector('dialog')!; const input = document.querySelector('input')!; dialog.open = true; dialog.close = vi.fn(() => { dialog.open = false; });
    const matches = dialog.matches.bind(dialog); dialog.matches = ((selector: string) => selector === ':modal' ? dialog.open : matches(selector)) as typeof dialog.matches; ends.push(lockPageScroll(dialog)); const onClose = vi.fn(); const stop = watch(document.querySelector('div')!, onClose);
    expect(requestSearchDialogClose(input)).toBe(false); press(input); expect(onClose).toHaveBeenCalledTimes(1); expect(dialog.open).toBe(true); stop(); expect(requestSearchDialogClose(input)).toBe(true); expect(dialog.open).toBe(false);
  });

  describe('with CloseWatcher', () => {
    let watchers: Array<EventTarget & { destroyed: boolean }>;
    beforeEach(() => { watchers = []; vi.stubGlobal('CloseWatcher', class extends EventTarget { destroyed = false; constructor() { super(); watchers.push(this); } destroy() { this.destroyed = true; } }); });
    const gesture = () => { const watcher = watchers.filter(({ destroyed }) => !destroyed).at(-1)!; watcher.destroyed = true; watcher.dispatchEvent(new Event('close')); };
    it('[PANEL-23] closes with the Back gesture, one level at a time', () => {
      const closed: string[] = []; const stops = ['menu', 'submenu'].map(name => watch(add(), () => { closed.push(name); stops.pop()!(); })); gesture(); expect(closed).toEqual(['submenu']); gesture(); expect(closed).toEqual(['submenu', 'menu']); expect(watchers).toHaveLength(2);
    });
    it('[PANEL-23] destroys its watcher when the panel closes in another way', () => { const stop = watch(add(), () => {}); expect(watchers[0]!.destroyed).toBe(false); stop(); expect(watchers[0]!.destroyed).toBe(true); });
    it('[PANEL-23] listens again after a gesture that the application did not follow', () => { const onClose = vi.fn(); const stop = watch(add(), onClose); gesture(); gesture(); expect(onClose).toHaveBeenCalledTimes(2); expect(watchers).toHaveLength(3); stop(); expect(watchers.every(({ destroyed }) => destroyed)).toBe(true); });
    it('[PANEL-23] makes none for a panel that opened without a press, and tolerates a browser that refuses', () => {
      const onClose = vi.fn(); watch(add(), onClose, { gesture: false }); expect(watchers).toHaveLength(0); press(); expect(onClose).toHaveBeenCalledTimes(1);
      vi.stubGlobal('CloseWatcher', class { constructor() { throw new DOMException('Not fully active', 'InvalidStateError'); } }); const stop = watch(add(), onClose); press(); expect(onClose).toHaveBeenCalledTimes(2); stop();
    });
  });
});
