// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepPanelInView } from '../src/panel-position.js';

afterEach(() => { document.body.replaceChildren(); document.documentElement.removeAttribute('dir'); vi.restoreAllMocks(); });

/** A panel laid out at `left` with `width`; jsdom has no layout, so the measurements are given. */
function panel(viewport: number, box: () => { left: number; width: number }) {
  const element = document.createElement('div'); document.body.append(element);
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockImplementation(() => viewport);
  element.getBoundingClientRect = () => { const { left, width } = box(); return { left, right: left + width, width } as DOMRect; };
  return element;
}
const shift = (element: HTMLElement) => element.style.getPropertyValue('--hw-panel-shift');

describe('keepPanelInView', () => {
  it('[PANEL-02] shifts a panel back inside either edge and leaves a panel that fits alone', () => {
    const right = panel(320, () => ({ left: 100, width: 288 })); keepPanelInView(right); expect(shift(right)).toBe('-76px');
    const left = panel(320, () => ({ left: -40, width: 200 })); keepPanelInView(left); expect(shift(left)).toBe('48px');
    const inside = panel(320, () => ({ left: 16, width: 200 })); keepPanelInView(inside); expect(shift(inside)).toBe(''); expect(inside.hasAttribute('style')).toBe(false);
  });
  it('[PANEL-02] a panel wider than the viewport keeps its inline-start edge visible, in RTL the right one', () => {
    const wide = panel(320, () => ({ left: 0, width: 400 })); keepPanelInView(wide); expect(shift(wide)).toBe('8px');
    document.documentElement.dir = 'rtl'; const rtl = panel(320, () => ({ left: 0, width: 400 })); rtl.style.direction = 'rtl'; keepPanelInView(rtl); expect(shift(rtl)).toBe('-88px');
  });
  it('[PANEL-03] measures again on resize and leaves nothing behind once stopped', () => {
    let left = 16; const element = panel(320, () => ({ left, width: 200 })); const stop = keepPanelInView(element); expect(shift(element)).toBe('');
    left = 200; window.dispatchEvent(new Event('resize')); expect(shift(element)).toBe('-88px');
    stop(); expect(element.hasAttribute('style')).toBe(false); window.dispatchEvent(new Event('resize')); expect(shift(element)).toBe('');
  });
  it('[PANEL-03] a document without layout gets no shift', () => {
    const element = document.createElement('div'); document.body.append(element); keepPanelInView(element); expect(element.hasAttribute('style')).toBe(false);
  });
});
