import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createSecondaryNav, enhance } from '../src/index.js';

/* The authored markup of SecondaryNav: it works without a script, and the script adds two things. The cases have the names of
   those in tests/secondary-nav-parity.test.ts. jsdom has no layout: a row is 300px wide and its links 200px each. */

const scrolled = vi.fn(), style = document.createElement('style'); let restore: (() => void)[] = [];
beforeEach(() => {
  scrolled.mockClear(); const { prototype } = HTMLElement;
  const define = (name: string, descriptor: PropertyDescriptor) => { const before = Object.getOwnPropertyDescriptor(prototype, name); Object.defineProperty(prototype, name, { configurable: true, ...descriptor }); restore.push(() => { if (before) Object.defineProperty(prototype, name, before); else delete (prototype as never as Record<string, unknown>)[name]; }); };
  define('clientWidth', { get: () => 300 }); define('scrollWidth', { get: () => 600 }); define('scrollTo', { writable: true, value(options: ScrollToOptions) { scrolled(options.left); } });
  define('getBoundingClientRect', { writable: true, value(this: HTMLElement) { const index = [...this.closest('ul')?.querySelectorAll('a') ?? []].indexOf(this as HTMLAnchorElement), left = Math.max(0, index) * 200, width = index < 0 ? 300 : 200; return { left, right: left + width, width, top: 0, bottom: 64, height: 64, x: left, y: 0 }; } });
  style.textContent = '.hw-secondary-nav[data-placement="bottom"] { position: sticky; }'; document.head.append(style);
});
afterEach(() => { for (const end of restore.splice(0)) end(); restore = []; style.remove(); document.body.replaceChildren(); });
const row = (current: number, attributes = '') => {
  document.body.insertAdjacentHTML('beforeend', `<nav class="hw-secondary-nav" data-hw="secondary-nav" aria-label="Pages"${attributes}><ul>${['Home', 'Requests', 'Law'].map((label, index) => `<li><a href="#${index}"${index === current ? ' aria-current="page"' : ''}>${label}</a></li>`).join('')}</ul></nav>`);
  return document.body.lastElementChild as HTMLElement;
};
const space = () => document.documentElement.style.getPropertyValue('--hw-floating-offset');

it('[sc-reveal] the current link comes into view at the start and after refresh(), and the page stays where it is', () => {
  const navigation = row(2), page = vi.spyOn(window, 'scrollTo').mockImplementation(() => {}), controller = createSecondaryNav(navigation); expect(scrolled.mock.calls).toEqual([[332]]);
  navigation.querySelector('[aria-current]')!.removeAttribute('aria-current'); navigation.querySelectorAll('a')[1]!.setAttribute('aria-current', 'page'); expect(scrolled).toHaveBeenCalledTimes(1);
  controller.refresh(); expect(scrolled.mock.calls.slice(1)).toEqual([[132]]); controller.destroy(); controller.refresh(); expect(scrolled).toHaveBeenCalledTimes(2); expect(page).not.toHaveBeenCalled(); page.mockRestore();
});
it('[sc-placement] a bar at the bottom says how high it is until it is destroyed, and another one does not', () => {
  row(0, ' data-variant="mobile" data-placement="bottom"'); const dispose = enhance(document.body); expect(space()).toBe('64px'); dispose(); expect(space()).toBe('');
  createSecondaryNav(row(0, ' data-variant="mobile"')); expect(space()).toBe('');
});
it('[sc-markup] it writes nothing into the markup of the application', () => { const navigation = row(1, ' data-overflow="scroll"'), before = navigation.outerHTML; const controller = createSecondaryNav(navigation); expect(navigation.outerHTML).toBe(before); controller.destroy(); expect(navigation.outerHTML).toBe(before); });
