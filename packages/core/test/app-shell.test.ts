import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppShellSticky } from '../src/index.js';
import { observeAppShell } from '../src/internal.js';
import { countListeners, giveBox, stubObservers, watched } from './fixtures/layout';

const root = document.documentElement; let end = () => {};
beforeEach(() => { vi.useFakeTimers(); stubObservers(); });
afterEach(() => { end(); end = () => {}; vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren(); root.removeAttribute('style'); });
/** A shell in which both side areas are longer than the window. */
function shell(first = '<p>Text</p>', second = '<p>Text</p>') {
  document.body.innerHTML = `<div style="position: sticky">Header</div><aside aria-label="Services">${first}</aside><aside aria-label="Help">${second}</aside>`; const [header, ...sides] = [...document.body.children] as HTMLElement[];
  giveBox(header!, { left: 0, top: 0, width: 900, height: 72 }); for (const side of sides) for (const [name, value] of Object.entries({ clientHeight: 400, scrollHeight: 900, clientWidth: 200, scrollWidth: 200 })) Object.defineProperty(side, name, { configurable: true, value });
  return { start: (sticky: AppShellSticky | undefined) => { end(); end = observeAppShell(sticky, header, sides); return [root.style.getPropertyValue('--hw-sticky-offset'), ...sides.map(side => side.getAttribute('tabindex'))]; }, sides };
}

describe('observeAppShell', () => {
  it('[SHELL-01] keeps the height of the header free and makes a stop of a side area that scrolls, each only while it stays in view', () => {
    const { start } = shell(); expect(start(undefined)).toEqual(['', null, null]); expect(start('none')).toEqual(['', null, null]); expect(start('header')).toEqual(['72px', null, null]); expect(start('sidebar')).toEqual(['', '0', '0']); expect(start('all')).toEqual(['72px', '0', '0']); expect(start('none')).toEqual(['', null, null]);
  });
  it('[SHELL-01] a side area with a link is no stop of its own, and a landmark keeps its role', () => { const { start, sides } = shell('<a href="#a">A</a>'); expect(start('sidebar')).toEqual(['', null, '0']); expect(sides.map(side => side.hasAttribute('role'))).toEqual([false, false]); });
  it('[SHELL-01] a side area shows the link of the current page, at the start and when it changes, and nothing else scrolls it', async () => {
    const { start, sides } = shell('<a href="#a" aria-current="page">A</a><a href="#b">B</a>'); const [side] = sides; const links = [...side!.querySelectorAll('a')]; giveBox(side!, { left: 0, top: 0, width: 200, height: 400 }); giveBox(links[0]!, { left: 0, top: 600, width: 100, height: 40 }); giveBox(links[1]!, { left: 0, top: 800, width: 100, height: 40 });
    const scrolled: unknown[] = []; side!.scrollTo = ((position: ScrollToOptions) => { scrolled.push(position.top); }) as typeof side.scrollTo; start('sidebar'); expect(scrolled).toEqual([420]);
    links[0]!.append('!'); await Promise.resolve(); expect(scrolled).toHaveLength(1); links[0]!.removeAttribute('aria-current'); links[1]!.setAttribute('aria-current', 'page'); await Promise.resolve(); expect(scrolled).toEqual([420, 500]);
    end(); links[0]!.setAttribute('aria-current', 'page'); await Promise.resolve(); expect(scrolled).toHaveLength(2);
  });
  it('[SHELL-01] takes regions that are not there, and leaves nothing behind', () => { const left = countListeners(); const { start } = shell(); start('all'); end(); end(); expect(left()).toEqual([]); expect(watched()).toBe(0); expect(vi.getTimerCount()).toBe(0); expect(() => observeAppShell('all', null, [undefined, null])()).not.toThrow(); });
});
