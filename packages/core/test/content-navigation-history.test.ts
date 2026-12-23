// The address and the folded list of ContentNavigation, where no adapter takes part: Back and Forward, a scroll area, a router
// that puts the page back itself, and a list that folds later than the press.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { observeContentNavigation, type ContentNavigationFold } from '../src/internal.js';
import { layPage, nextFrames, sectionItems } from './fixtures/content-navigation.js';

const ends: Array<() => void> = [];
afterEach(() => { for (const end of ends.splice(0)) end(); history.replaceState(null, '', location.pathname); document.body.replaceChildren(); delete (history as { scrollRestoration?: string }).scrollRestoration; vi.restoreAllMocks(); });

function observe({ scrollRoot = null, fold }: { scrollRoot?: HTMLElement | null; fold?: ContentNavigationFold } = {}) {
  const navigation = document.createElement('nav'), current: string[] = []; navigation.innerHTML = '<button>Contents</button><ul><li><a href="#use">Use</a></li></ul>'; document.body.prepend(navigation);
  const observer = observeContentNavigation({ navigation, getItems: () => sectionItems, getScrollRoot: () => scrollRoot, offset: () => 80, updateHash: () => true, fold, onCurrentChange: id => { current.push(id); } }); ends.push(observer.destroy);
  return { navigation, observer, current };
}
const go = async (way: 'back' | 'forward') => { const popped = new Promise(done => { addEventListener('popstate', done, { once: true }); }); history[way](); await popped; };

describe('the address of a list of sections', () => {
  it('Back keeps the place that the browser puts the page back to, and brings the section of the address where it does not', async () => {
    const { scroll, page } = layPage(), { observer, current } = observe(); await nextFrames(); observer.follow('use'); await nextFrames(); observer.follow('api'); await nextFrames(); expect([location.hash, page.y]).toEqual(['#api', 1420]);
    const state = async (way: 'back' | 'forward', top?: number) => { page.scrolls.length = 0; await go(way); if (top !== undefined) scroll(top); await nextFrames(); return [location.hash, current.at(-1), page.y, page.scrolls.length]; };
    // Firefox and Safari: the reader had read on in the section. Chrome: the section stands at the top, behind the header.
    expect(await state('back', 700)).toEqual(['#use', 'use', 700, 0]); expect(await state('forward', 1500)).toEqual(['#api', 'api', 1420, 1]);
    document.getElementById('use')!.style.scrollMarginTop = '30px'; expect(await state('back', 470)).toEqual(['#use', 'use', 420, 1]);
    // Nothing moved the page, or something moved it elsewhere.
    expect(await state('forward')).toEqual(['#api', 'api', 1420, 1]); expect(await state('back', 0)).toEqual(['#use', 'use', 420, 1]);
    // The first address of the page has no section, and gets none until the reader scrolls.
    expect(await state('back', 0)).toEqual(['', 'intro', 0, 0]); scroll(460); await nextFrames(); expect([location.hash, current.at(-1)]).toEqual(['#use', 'use']);
  });

  it('Back leads to a short section near the end that never reaches the top', async () => {
    const { scroll, page } = layPage(), { observer, current } = observe(); await nextFrames(); expect(location.hash).toBe('');
    // The page ends before the last sections do: the followed one is the current one, also after Back.
    const last = document.getElementById('more')!; last.getBoundingClientRect = () => ({ top: 2300 - page.y, bottom: 2500 - page.y, left: 0, right: 300, x: 0, y: 0, width: 300, height: 200, toJSON: () => ({}) }); document.getElementById('api')!.getBoundingClientRect = () => ({ top: 2100 - page.y, bottom: 2300 - page.y, left: 0, right: 300, x: 0, y: 0, width: 300, height: 200, toJSON: () => ({}) });
    observer.follow('api'); await nextFrames(); expect([page.y, current.at(-1)]).toEqual([1900, 'api']); observer.follow('intro'); await nextFrames(); await go('back'); scroll(1900); await nextFrames(); expect([location.hash, current.at(-1)]).toEqual(['#api', 'api']);
    // The reader scrolls on: the address follows what is in view again.
    scroll(1200); await nextFrames(); scroll(1900); await nextFrames(); expect([location.hash, current.at(-1)]).toEqual(['#more', 'more']);
  });

  it('puts a scroll area of the page back itself, and the window when a router has turned that off', async () => {
    const area = document.createElement('div'); document.body.append(area); const { sections } = layPage(); area.append(...sections); const tops: Array<number | undefined> = [];
    Object.defineProperties(area, { scrollHeight: { value: 2500 }, clientHeight: { value: 600 }, clientTop: { value: 0 } }); area.getBoundingClientRect = () => ({ top: 0, bottom: 600, left: 0, right: 300, x: 0, y: 0, width: 300, height: 600, toJSON: () => ({}) }); sections.forEach((section, index) => { section.getBoundingClientRect = () => ({ top: index * 500 - area.scrollTop, bottom: 0, left: 0, right: 300, x: 0, y: 0, width: 300, height: 500, toJSON: () => ({}) }); });
    area.scrollTo = ((options: ScrollToOptions) => { tops.push(options.top); area.scrollTop = options.top!; area.dispatchEvent(new Event('scroll')); }) as typeof area.scrollTo;
    const { observer, current } = observe({ scrollRoot: area }); await nextFrames(); observer.follow('use'); await nextFrames(); observer.follow('api'); await nextFrames(); expect(tops).toEqual([420, 1420]);
    await go('back'); await nextFrames(); expect([tops.at(-1), current.at(-1), location.hash]).toEqual([420, 'use', '#use']); await go('back'); await nextFrames(); expect([tops.at(-1), current.at(-1), location.hash]).toEqual([0, 'intro', '']); await go('forward'); await nextFrames(); expect([tops.at(-1), location.hash]).toEqual([420, '#use']); observer.destroy(); document.body.replaceChildren();
    const { page } = layPage(); Object.defineProperty(history, 'scrollRestoration', { configurable: true, value: 'manual' }); const window_ = observe(); await nextFrames(); window_.observer.follow('use'); await nextFrames(); window_.observer.follow('api'); await nextFrames(); await go('back'); await nextFrames(); expect(page.scrolls.at(-1)!.top).toBe(420); expect(window_.current.at(-1)).toBe('use');
  });

  it('leaves Back to another page and the address of a page without updateHash alone', async () => {
    const { page } = layPage(); history.replaceState(null, '', '/first'); history.pushState(null, '', '/second'); const { observer } = observe(); await nextFrames(); observer.follow('use'); await nextFrames(); const { length } = page.scrolls;
    Object.defineProperty(history, 'scrollRestoration', { configurable: true, value: 'manual' }); await go('back'); await go('back'); await nextFrames(); expect(location.pathname).toBe('/first'); expect(page.scrolls).toHaveLength(length);
  });
});

describe('a list of sections that folds', () => {
  it('[content-navigation-collapsed] scrolls once the page shows the folded list, and Escape leaves a prevented key alone', async () => {
    const { page } = layPage(); let folded!: () => void, open = true; const close = vi.fn(() => new Promise<void>(done => { folded = () => { open = false; done(); }; }));
    const { navigation, observer } = observe({ fold: { button: () => navigation.querySelector('button'), isOpen: () => open, close } }); await nextFrames();
    expect(observer.follow('use')).toBe(true); await nextFrames(); expect([close.mock.calls.length, page.scrolls.length, location.hash]).toEqual([1, 0, '#use']); folded(); await nextFrames(); expect(page.scrolls).toHaveLength(1); expect(document.activeElement!.id).toBe('use');
    open = true; const key = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }), link = navigation.querySelector('a')!; link.addEventListener('keydown', event => event.preventDefault(), { once: true }); link.dispatchEvent(key()); expect(close).toHaveBeenCalledTimes(1); link.dispatchEvent(key()); expect(close).toHaveBeenCalledTimes(2); expect(document.activeElement!.localName).toBe('button');
    expect(observer.follow('nowhere')).toBe(false); observer.destroy(); expect(observer.follow('use')).toBe(false); link.dispatchEvent(key()); expect(close).toHaveBeenCalledTimes(2);
  });
});
