import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reserveTopSpace } from '../src/internal.js';
import { countListeners, FakeObserver, FakeResizeObserver, giveBox, report, stubObservers, watched } from './fixtures/layout';

const root = document.documentElement; const space = () => root.style.getPropertyValue('--hw-sticky-offset'); let ends: Array<() => void> = [];
const frame = () => vi.advanceTimersByTime(20); const resize = () => { window.dispatchEvent(new Event('resize')); frame(); };
beforeEach(() => { vi.useFakeTimers(); stubObservers(); });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren(); document.head.replaceChildren(); root.removeAttribute('style'); });
/** A bar at the top. The stylesheet decides whether it stays in view, here the style of the element. */
function bar(height: number, position = 'sticky') { const element = document.createElement('div'); element.style.position = position; document.body.append(element); const box = { left: 0, top: 0, width: 300, height }; giveBox(element, box); return { element, box }; }
const reserve = (element: HTMLElement) => { const release = reserveTopSpace(element); ends.push(release); return release; };
const style = (css: string) => { const sheet = document.createElement('style'); sheet.textContent = css; document.head.append(sheet); return sheet; };

describe('reserveTopSpace', () => {
  it('[STICKY-01] keeps the height of the highest bar free, for as long as it is registered', () => {
    const low = bar(56); const high = bar(80.5); const releaseLow = reserve(low.element); expect(space()).toBe('56px'); const releaseHigh = reserve(high.element); expect(space()).toBe('80.5px');
    releaseHigh(); releaseHigh(); expect(space()).toBe('56px'); releaseLow(); expect(root.hasAttribute('style')).toBe(false);
  });
  it('[STICKY-01] follows the height of a bar, in the next frame', () => {
    const { element, box } = bar(56); reserve(element); box.height = 90; report(FakeResizeObserver, [element]); expect(space()).toBe('56px'); frame(); expect(space()).toBe('90px'); expect(FakeObserver.all[0]!.options.get(element)).toEqual({ box: 'border-box' });
  });
  it('[STICKY-02] counts only while the stylesheet keeps the bar in view', () => {
    const { element } = bar(56, 'static'); reserve(element); expect(root.hasAttribute('style')).toBe(false); element.style.position = 'sticky'; resize(); expect(space()).toBe('56px'); element.style.position = 'static'; resize(); expect(root.hasAttribute('style')).toBe(false);
    const other = bar(80); reserve(other.element); expect(space()).toBe('80px'); other.element.remove(); resize(); expect(space()).toBe('');
  });
  it('[STICKY-03] leaves a value of the application alone, in a stylesheet and on the element', () => {
    const sheet = style(':root { --hw-sticky-offset: 9rem; }'); const { element } = bar(56); const release = reserve(element); expect(space()).toBe(''); release(); sheet.remove();
    root.style.setProperty('--hw-sticky-offset', '4rem'); const again = reserve(element); resize(); expect(space()).toBe('4rem'); again(); expect(space()).toBe('4rem'); root.removeAttribute('style');
    const last = reserve(element); expect(space()).toBe('56px'); root.style.setProperty('--hw-sticky-offset', '7rem'); resize(); expect(space()).toBe('7rem'); last(); expect(space()).toBe('7rem');
  });
  it('[STICKY-03] takes the place of the height that a stylesheet assumes', () => { style(':root { --_hw-sticky-offset: 5rem; --hw-sticky-offset: 5rem; }'); reserve(bar(56).element); expect(space()).toBe('56px'); });
  it('[STICKY-04] ends its observer and its listener, also in the middle of a frame, and works without an observer', () => {
    const left = countListeners(); const { element, box } = bar(56); const release = reserve(element); expect(watched()).toBe(1); box.height = 70; report(FakeResizeObserver, [element]); release(); expect(left()).toEqual([]); expect(watched()).toBe(0); expect(vi.getTimerCount()).toBe(0); expect(root.hasAttribute('style')).toBe(false);
    vi.stubGlobal('ResizeObserver', undefined); const plain = reserve(element); expect(space()).toBe('70px'); plain(); expect(space()).toBe('');
  });
});
