import '@angular/compiler';
import { createElement } from 'react';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HwSecondaryNavComponent } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { SecondaryNav as ReactNav } from '../packages/react/src/secondary-nav';
import { SecondaryNav as VueNav } from '../packages/vue/src/secondary-nav';
import { adapters, contentName, markup, show, warnings, type Adapter, type Inside, type Props } from './adapters';

/* SecondaryNav in React, Vue and Angular: what a link carries, the options of the row, and what a script adds to it. The
   authored markup of vanilla has the cases of the same names in packages/vanilla/test/secondary-nav.test.ts. */

const subject = { react: ReactNav, vue: VueNav, angular: HwSecondaryNavComponent, tag: 'hw-secondary-nav' };
const items = [
  { label: 'Home', href: '#home', icon: 'home-01', current: true, badge: 'New' },
  { label: 'Requests', href: '#requests', icon: 'file-01', badge: '3', badgeLabel: '3 open requests' },
  { label: 'Law', href: 'https://example.org/', icon: 'book-open-01', external: true },
];
const externalLabel = '(opens in a new tab)';
async function row(adapter: Adapter, props: Props = {}, inside?: Inside) {
  const view = await show(adapter, subject, { items, label: 'Pages', externalLabel, ...props }, inside), nav = view.host.querySelector<HTMLElement>('nav.hw-secondary-nav')!;
  return { ...view, nav, link: (index: number) => nav.querySelectorAll<HTMLAnchorElement>('li > a')[index]! };
}
const classes = (link: Element) => [...link.children].map(child => child.className);
const pages = (current: number) => items.map((item, index) => ({ ...item, external: false, current: index === current }));

it('[sc-markup] one array has one markup in every adapter, as a row and as the bar of a phone', async () => {
  for (const props of [{}, { variant: 'mobile', placement: 'bottom', overflow: 'scroll' }]) {
    const written: string[] = []; for (const adapter of adapters) written.push(markup((await row(adapter, props)).nav));
    expect(written[1]).toBe(written[0]); expect(written[2]).toBe(written[0]);
  }
  expect(warnings()).toEqual([]);
});

describe.each(adapters)('%s', adapter => {
  it('[sc-external] a link of another site opens a new tab, says so, and is never the current page', async () => {
    const { nav, link } = await row(adapter, { items: [{ ...items[2], current: true }, { label: 'Home', href: '#home' }] });
    expect(link(0).target).toBe('_blank'); expect(link(0).rel).toBe('noopener noreferrer'); expect(contentName(link(0))).toBe(`Law ${externalLabel}`); expect(nav.querySelector('[aria-current]')).toBeNull();
    expect(link(1).hasAttribute('target')).toBe(false); expect(link(1).hasAttribute('rel')).toBe(false); expect(contentName(link(1))).toBe('Home');
  });
  it('[sc-external] without the words for it the link stands and one warning names them', async () => {
    const { link } = await row(adapter, { externalLabel: undefined }); expect(link(2).textContent).toBe('Law');
    expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain(`${adapter === 'angular' ? 'hw-secondary-nav' : 'SecondaryNav'} requires "externalLabel" when a link is external`);
  });
  it('[sc-badge] a badge stands after the label, and its words are part of the name', async () => {
    const { link } = await row(adapter);
    expect(classes(link(1))).toEqual(['', 'hw-badge hw-navigation-badge', 'hw-sr-only']); expect(link(1).children[1]!.getAttribute('aria-hidden')).toBe('true'); expect(contentName(link(1))).toBe('Requests 3 open requests');
    expect(contentName(link(0))).toBe('HomeNew'); expect(link(0).querySelector('.hw-badge')!.hasAttribute('aria-hidden')).toBe(false); expect(link(0).querySelector('.hw-icon')).toBeNull();
  });
  it('[sc-badge] in the bar of a phone it stands on the corner of the icon, and after the label where there is no icon', async () => {
    const { link } = await row(adapter, { variant: 'mobile', items: [...items, { label: 'More', href: '#more', badge: '9', badgeLabel: '9 new' }] });
    expect(classes(link(1))).toEqual(['hw-navigation-icon', '', 'hw-sr-only']); expect(classes(link(1).firstElementChild!)).toEqual(['hw-icon', 'hw-indicator-mark']);
    const mark = (index: number) => link(index).querySelector<HTMLElement>('.hw-indicator-mark')!;
    expect([mark(1).textContent, mark(1).dataset.tone, mark(1).getAttribute('aria-hidden'), contentName(link(1))]).toEqual(['3', 'neutral', 'true', 'Requests 3 open requests']);
    expect([mark(0).textContent, mark(0).dataset.tone, mark(0).getAttribute('aria-hidden')]).toEqual(['New', 'primary', null]);
    expect(classes(link(3))).toEqual(['', 'hw-badge hw-navigation-badge', 'hw-sr-only']); expect(classes(link(2))).toEqual(['hw-icon', '', 'hw-sr-only']);
  });
  it('[sc-options] variant, overflow and placement are written when they are given, and otherwise not', async () => {
    const { nav, set } = await row(adapter, { variant: undefined, overflow: undefined, placement: undefined }); expect(Object.keys(nav.dataset)).toEqual([]);
    await set({ variant: 'mobile', overflow: 'wrap', placement: 'bottom' }); expect({ ...nav.dataset }).toEqual({ variant: 'mobile', overflow: 'wrap', placement: 'bottom' });
    // The host of Angular has it too: the stylesheet takes its box away there.
    if (adapter === 'angular') expect(nav.parentElement!.dataset.placement).toBe('bottom');
  });
  it('[sc-item] own content takes the place of the label', async () => {
    const own = ({ item, index, level, current }: { item: { label: string }; index: number; level: number; current: boolean }) => `${item.label} ${index} ${level} ${current}`;
    const drawn = adapter === 'react' ? items.map((item, index) => ({ ...item, label: createElement('b', null, own({ item, index, level: 1, current: index === 0 })) })) : items;
    const { link } = await row(adapter, { items: drawn }, {
      slots: { item: (scope: Parameters<typeof own>[0]) => h('b', own(scope)) } as never,
      beside: '<ng-template #entry let-item let-index="index" let-level="level" let-current="current"><b>{{ item.label }} {{ index }} {{ level }} {{ current }}</b></ng-template>', bindings: '[itemTemplate]="entry"',
    });
    expect([0, 1, 2].map(index => link(index).querySelector('span > b')!.textContent)).toEqual(['Home 0 1 true', 'Requests 1 1 false', 'Law 2 1 false']);
  });

  describe('with a layout', () => {
    // The row is 300px wide and its links 200px each; the sheet of the test keeps the bar at the bottom.
    const widths = { clientWidth: 300, scrollWidth: 600 }, scrolled = vi.fn(); let restore: (() => void)[] = [];
    beforeEach(() => {
      scrolled.mockClear(); const { prototype } = HTMLElement;
      const define = (name: string, descriptor: PropertyDescriptor) => { const before = Object.getOwnPropertyDescriptor(prototype, name); Object.defineProperty(prototype, name, { configurable: true, ...descriptor }); restore.push(() => { if (before) Object.defineProperty(prototype, name, before); else delete (prototype as never as Record<string, unknown>)[name]; }); };
      for (const [name, value] of Object.entries(widths)) define(name, { get(this: HTMLElement) { return this.matches('.hw-secondary-nav') ? value : 0; } });
      define('scrollTo', { writable: true, value(this: HTMLElement, options: ScrollToOptions) { scrolled(this.className, options.left); } });
      define('getBoundingClientRect', { writable: true, value(this: HTMLElement) { const index = [...this.closest('ul')?.querySelectorAll('a') ?? []].indexOf(this as HTMLAnchorElement), left = Math.max(0, index) * 200, width = index < 0 ? 300 : 200; return { left, right: left + width, width, top: 0, bottom: 64, height: 64, x: left, y: 0 }; } });
      const sheet = document.createElement('style'); sheet.textContent = '.hw-secondary-nav[data-placement="bottom"] { position: sticky; }'; document.head.append(sheet); restore.push(() => sheet.remove());
    });
    afterEach(() => { for (const end of restore.splice(0)) end(); restore = []; });
    const space = () => document.documentElement.style.getPropertyValue('--hw-floating-offset');

    it('[sc-reveal] the current link comes into view at the start and when another page is current, and only then', async () => {
      const { set } = await row(adapter, { items: pages(2) }); expect(scrolled.mock.calls).toEqual([['hw-secondary-nav', 332]]);
      await set({ items: pages(2) }); expect(scrolled).toHaveBeenCalledTimes(1);
      await set({ items: pages(1) }); expect(scrolled.mock.calls.slice(1)).toEqual([['hw-secondary-nav', 132]]);
    });
    it('[sc-placement] a bar at the bottom says how high it is, for as long as it stands there', async () => {
      const { set } = await row(adapter, { variant: 'mobile', placement: 'static' }); expect(space()).toBe('');
      await set({ placement: 'bottom' }); expect(space()).toBe('64px'); await set({ placement: 'static' }); expect(space()).toBe('');
    });
  });
});
