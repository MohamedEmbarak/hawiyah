import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reserveBottomSpace } from '../src/index.js';
import { reserveConsentSpace } from '../src/internal.js';
import { countListeners, FakeObserver, FakeResizeObserver, giveBox, report, stubObservers, watched } from './fixtures/layout';

const root = document.documentElement; const space = () => root.style.getPropertyValue('--hw-floating-offset'); let ends: Array<() => void> = [];
const frame = () => vi.advanceTimersByTime(20);
beforeEach(() => { vi.useFakeTimers(); stubObservers(); });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.useRealTimers(); vi.unstubAllGlobals(); document.body.replaceChildren(); root.removeAttribute('style'); });
function bar(height: number) { const element = document.createElement('div'); document.body.append(element); const box = { left: 0, top: 0, width: 300, height }; giveBox(element, box); return { element, box }; }
const reserve = (element: HTMLElement) => { const release = reserveBottomSpace(element); ends.push(release); return release; };

describe('reserveBottomSpace', () => {
  it('[RESERVE-01] keeps the height of the highest bar free, for as long as it is registered', () => {
    const low = bar(56); const high = bar(80.5); const releaseLow = reserve(low.element); expect(space()).toBe('56px'); const releaseHigh = reserve(high.element); expect(space()).toBe('80.5px'); releaseHigh(); releaseHigh(); expect(space()).toBe('56px'); releaseLow(); expect(root.hasAttribute('style')).toBe(false); releaseLow(); expect(root.hasAttribute('style')).toBe(false);
  });
  it('[RESERVE-01] follows the height of a bar, with its padding', () => { const { element, box } = bar(56); reserve(element); box.height = 90; report(FakeResizeObserver, [element]); frame(); expect(space()).toBe('90px'); expect(FakeObserver.all[0]!.options.get(element)).toEqual({ box: 'border-box' }); box.height = 0; report(FakeResizeObserver, [element]); frame(); expect(space()).toBe('0px'); });
  it('[RESERVE-01] writes after the observers have been told, because the page changes its size with the value', () => { const { element, box } = bar(56); const release = reserve(element); box.height = 90; report(FakeResizeObserver, [element]); expect(space()).toBe('56px'); frame(); expect(space()).toBe('90px'); box.height = 70; report(FakeResizeObserver, [element]); release(); expect(vi.getTimerCount()).toBe(0); frame(); expect(root.hasAttribute('style')).toBe(false); });
  it('[RESERVE-01] a bar that has left the page keeps nothing free', () => { const gone = bar(90); const low = bar(56); reserve(gone.element); reserve(low.element); gone.element.remove(); report(FakeResizeObserver, [gone.element]); frame(); expect(space()).toBe('56px'); });
  it('[RESERVE-01] counts a bar that two parts have registered until both have released it', () => { const { element } = bar(56); const first = reserve(element); const second = reserve(element); first(); expect(space()).toBe('56px'); second(); expect(space()).toBe(''); });
  it('[RESERVE-01] gives an inline value of the application back and leaves its other styles alone', () => { root.style.setProperty('--hw-floating-offset', '4rem'); root.style.setProperty('color', 'red'); const release = reserve(bar(56).element); expect(space()).toBe('56px'); release(); expect(space()).toBe('4rem'); expect(root.style.color).toBe('red'); });
  it('[RESERVE-01] ends its observer and works without one', () => { const release = reserve(bar(56).element); expect(watched()).toBe(1); release(); expect(watched()).toBe(0); vi.stubGlobal('ResizeObserver', undefined); const plain = reserve(bar(40).element); expect(space()).toBe('40px'); plain(); expect(space()).toBe(''); });
});

describe('reserveConsentSpace', () => {
  const covered = () => root.style.getPropertyValue('--hw-cookie-consent-size');
  const banner = (height: number, bottom = 16) => { const { element, box } = bar(height); element.style.cssText = `position: fixed; bottom: ${bottom}px`; const release = reserveConsentSpace(element); ends.push(release); return { element, box, release, measure() { report(FakeResizeObserver, [element]); frame(); } }; };
  it('[RESERVE-02] says how far the question reaches up from the bottom of the window, and follows its size', () => {
    const { element, box, measure } = banner(200); expect(covered()).toBe('216px'); box.height = 240.5; measure(); expect(covered()).toBe('256.5px'); element.style.bottom = '50px'; measure(); expect(covered()).toBe('290.5px'); expect(space()).toBe('');
  });
  it('[RESERVE-02] takes the property back while the question is closed, stands in the flow of the page or has left it', () => {
    const { element, box, measure } = banner(200); box.height = 0; measure(); expect(root.hasAttribute('style')).toBe(false); box.height = 200; measure(); expect(covered()).toBe('216px');
    // A window that gets lower can put it into the flow without a change of its size.
    element.style.position = 'static'; window.dispatchEvent(new Event('resize')); expect(covered()).toBe('216px'); frame(); expect(root.hasAttribute('style')).toBe(false); element.style.position = 'fixed'; measure(); element.remove(); measure(); expect(root.hasAttribute('style')).toBe(false);
  });
  it('[RESERVE-02] a region in the flow, such as the settings on the page, does not disturb the banner; a value of the application comes back', () => {
    root.style.setProperty('--hw-cookie-consent-size', '1rem'); const first = banner(200), { element } = bar(300), settings = reserveConsentSpace(element); ends.push(settings); expect(covered()).toBe('216px');
    report(FakeResizeObserver, [element]); frame(); expect(covered()).toBe('216px'); first.box.height = 0; first.measure(); expect(covered()).toBe('1rem'); first.box.height = 80; first.measure(); expect(covered()).toBe('96px'); first.release(); expect(covered()).toBe('1rem'); settings(); expect(covered()).toBe('1rem');
  });
  it('[RESERVE-02] leaves neither an observer nor a listener behind, and works without an observer', () => {
    const left = countListeners(), { release, box } = banner(200); expect(left()).toEqual(['window:resize']); box.height = 90; window.dispatchEvent(new Event('resize')); release(); frame(); expect([watched(), left(), root.hasAttribute('style')]).toEqual([0, [], false]);
    vi.stubGlobal('ResizeObserver', undefined); const plain = banner(80); expect(covered()).toBe('96px'); plain.release(); expect(covered()).toBe('');
  });
});
