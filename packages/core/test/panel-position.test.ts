// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepPanelInView } from '../src/panel-position.js';

afterEach(() => { document.body.replaceChildren(); document.documentElement.removeAttribute('dir'); vi.restoreAllMocks(); });

/** A panel of the given width in a root that stands from `left` to `right`; jsdom has no layout and inherits no direction, so both are given. */
function panel(viewport: number | (() => number), box: () => { left: number; right: number; width: number }, attributes = '') {
  const root = document.createElement('div'); root.innerHTML = `<div class="root" ${attributes}><div class="panel"></div></div>`; document.body.append(root);
  const element = root.querySelector<HTMLElement>('.panel')!; if (document.documentElement.dir === 'rtl') element.style.direction = 'rtl';
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockImplementation(() => typeof viewport === 'number' ? viewport : viewport());
  element.parentElement!.getBoundingClientRect = () => box() as DOMRect;
  element.getBoundingClientRect = () => { positions.push(element.style.position); return { width: box().width } as DOMRect; };
  return element;
}
let positions: string[] = [];
const shift = (element: HTMLElement) => element.style.getPropertyValue('--hw-panel-shift');
const placed = (...args: Parameters<typeof panel>) => { positions = []; const element = panel(...args); keepPanelInView(element); return element; };

describe('keepPanelInView', () => {
  it('[PANEL-02] shifts a panel back inside either edge and leaves a panel that fits alone', () => {
    expect(shift(placed(320, () => ({ left: 100, right: 180, width: 288 })))).toBe('-76px');
    expect(shift(placed(320, () => ({ left: 16, right: 60, width: 200 }), 'data-align="end"'))).toBe('148px');
    const inside = placed(320, () => ({ left: 16, right: 60, width: 200 })); expect(shift(inside)).toBe(''); expect(inside.hasAttribute('style')).toBe(false);
    expect(shift(placed(320, () => ({ left: 240, right: 304, width: 200 }), 'data-align="end"'))).toBe('');
  });
  it('[PANEL-02] in RTL the panel starts at the right edge of its root, and ends at the left one', () => {
    document.documentElement.dir = 'rtl';
    expect(shift(placed(320, () => ({ left: 16, right: 60, width: 200 })))).toBe('148px');
    expect(shift(placed(320, () => ({ left: 100, right: 180, width: 288 }), 'data-align="end"'))).toBe('-76px');
    expect(shift(placed(320, () => ({ left: 240, right: 304, width: 200 })))).toBe('');
  });
  it('[PANEL-02] a panel wider than the viewport keeps its inline-start edge visible, in RTL the right one', () => {
    expect(shift(placed(320, () => ({ left: 0, right: 80, width: 400 })))).toBe('8px');
    document.documentElement.dir = 'rtl'; expect(shift(placed(320, () => ({ left: 240, right: 320, width: 400 })))).toBe('-8px');
  });
  it('[PANEL-05] is measured outside the line that holds it, so that the page never gains the space beyond the edge', () => {
    const element = placed(320, () => ({ left: 200, right: 280, width: 288 })); expect(positions).toEqual(['fixed']); expect(element.style.position).toBe('');
    const own = panel(320, () => ({ left: 200, right: 280, width: 288 })); own.style.position = 'sticky'; keepPanelInView(own); expect(own.style.position).toBe('sticky');
  });
  it('[PANEL-05] a scroll bar that the panel brings is taken into account', () => {
    let element: HTMLElement | undefined; const viewport = () => element && shift(element) ? 305 : 320;
    element = panel(viewport, () => ({ left: 100, right: 180, width: 288 })); const stop = keepPanelInView(element); expect(shift(element)).toBe('-91px'); stop(); expect(element.hasAttribute('style')).toBe(false);
  });
  it('[PANEL-03] measures again on resize and leaves nothing behind once stopped', () => {
    let left = 16; const element = panel(320, () => ({ left, right: left + 80, width: 200 })); const stop = keepPanelInView(element); expect(shift(element)).toBe('');
    left = 200; window.dispatchEvent(new Event('resize')); expect(shift(element)).toBe('-88px');
    stop(); expect(element.hasAttribute('style')).toBe(false); window.dispatchEvent(new Event('resize')); expect(shift(element)).toBe('');
  });
  it('[PANEL-03] a document without layout, and a panel without a root, get no shift', () => {
    const root = document.createElement('div'); root.append(document.createElement('div')); document.body.append(root); const element = root.firstElementChild as HTMLElement; keepPanelInView(element); expect(element.hasAttribute('style')).toBe(false);
    const loose = document.createElement('div'); keepPanelInView(loose)(); expect(loose.hasAttribute('style')).toBe(false);
  });
});
