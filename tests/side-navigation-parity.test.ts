import '@angular/compiler';
import { describe, expect, it, vi } from 'vitest';
import { HwSideNavigationComponent } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import type { NavigationItem } from '../packages/core/dist/index.js';
import { SideNavigation as ReactSide } from '../packages/react/src/side-navigation';
import { SideNavigation as VueSide } from '../packages/vue/src/side-navigation';
import { adapters, show, warnings, type Adapter, type Inside, type Props } from './adapters';

/* What SideNavigation has around its list, in React, Vue and Angular: the button that folds it on a small screen, header and
   footer. The list itself is in navigation-list-parity.test.ts. */

const subject = { react: ReactSide, vue: VueSide, angular: HwSideNavigationComponent, tag: 'hw-side-navigation', events: { open: ['onOpenChange', 'onUpdate:open', 'openChange'], expanded: ['onExpandedChange', 'onUpdate:expanded', 'expandedChange'] } } as const;
const items: readonly NavigationItem[] = [{ id: 'home', label: 'Home', href: '#home', current: true }, { id: 'group', label: 'Group', children: [{ id: 'page', label: 'Page', href: '#page' }] }, { id: 'law', label: 'Law', href: 'https://example.org/', external: true }];
async function side(adapter: Adapter, props: Props = {}, inside?: Inside) {
  const view = await show(adapter, subject, { items, label: 'Pages', externalLabel: '(opens in a new tab)', ...props }, inside), nav = view.host.querySelector<HTMLElement>('.hw-side-navigation')!;
  return { ...view, nav, toggle: nav.querySelector<HTMLButtonElement>('.hw-side-navigation-toggle')!, link: (href: string) => nav.querySelector<HTMLAnchorElement>(`a[href="${href}"]`)! };
}
const regions = (adapter: Adapter, parts: readonly ('header' | 'footer')[]): [Props, Inside] => {
  const words = { header: 'Service', footer: 'Settings' };
  return [adapter === 'react' ? Object.fromEntries(parts.map(part => [part, words[part]])) : {}, {
    slots: Object.fromEntries(parts.map(part => [part, () => words[part]])),
    content: parts.map(part => `<div ${part === 'header' ? 'hwSideNavigationHeader' : 'hwSideNavigationFooter'}>${words[part]}</div>`).join(''),
  }];
};
const keydown = (target: Element, key: string) => { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); target.dispatchEvent(event); return event; };

describe.each(adapters)('%s', adapter => {
  it('[sn-fold] a collapsible navigation starts closed behind a button that shows its label', async () => {
    const { nav, toggle, reports, run } = await side(adapter, { collapsible: true });
    expect(nav.firstElementChild).toBe(toggle); expect(nav.dataset.collapsible).toBe('true'); expect(nav.dataset.open).toBe('false'); expect(nav.getAttribute('aria-label')).toBe('Pages');
    expect([toggle.type, toggle.className, toggle.dataset.variant, toggle.getAttribute('aria-expanded'), toggle.textContent]).toEqual(['button', 'hw-button hw-side-navigation-toggle', 'secondary', 'false', 'Pages']);
    expect(toggle.firstElementChild!.getAttribute('data-icon')).toBe('menu-01'); expect(toggle.firstElementChild!.getAttribute('aria-hidden')).toBe('true');
    const controlled = toggle.getAttribute('aria-controls')!.split(' ').map(id => document.getElementById(id)!);
    expect(controlled.every(part => part && nav.contains(part))).toBe(true); expect(controlled.some(part => part.contains(nav.querySelector('a')!))).toBe(true);
    await run(() => toggle.click());
    expect(nav.dataset.open).toBe('true'); expect(toggle.getAttribute('aria-expanded')).toBe('true'); expect(reports).toEqual([['open', true]]);
    await run(() => toggle.click()); expect(nav.dataset.open).toBe('false'); expect(reports).toEqual([['open', true], ['open', false]]);
  });
  it('[sn-fold] without collapsible there is no button and no state', async () => {
    const { nav, toggle, run } = await side(adapter);
    expect(toggle).toBeNull(); expect(nav.hasAttribute('data-collapsible')).toBe(false); expect(nav.hasAttribute('data-open')).toBe(false);
    let prevented = true; await run(() => { prevented = keydown(nav.querySelector('a')!, 'Escape').defaultPrevented; }); expect(prevented).toBe(false);
  });
  it('[sn-fold-escape] Escape inside closes and gives the focus to the button; a closed one leaves the key alone', async () => {
    const { nav, toggle, link, reports, run } = await side(adapter, { collapsible: true, ...(adapter === 'angular' ? { open: true } : { defaultOpen: true }) });
    expect(nav.dataset.open).toBe('true'); link('#home').focus();
    const surrounding = vi.fn(); document.body.addEventListener('keydown', surrounding);
    let prevented = false; await run(() => { prevented = keydown(link('#home'), 'Escape').defaultPrevented; });
    expect(nav.dataset.open).toBe('false'); expect(document.activeElement).toBe(toggle); expect(reports).toEqual([['open', false]]); expect(prevented).toBe(true); expect(surrounding).not.toHaveBeenCalled();
    await run(() => { prevented = keydown(toggle, 'Escape').defaultPrevented; }); expect(prevented).toBe(false); expect(surrounding).toHaveBeenCalledTimes(1); expect(reports).toHaveLength(1);
    document.body.removeEventListener('keydown', surrounding);
  });
  it('[sn-fold-followed] following a link closes it; a group, a link to another tab and a wide page do not', async () => {
    const { nav, toggle, link, reports, run } = await side(adapter, { collapsible: true, ...(adapter === 'angular' ? { open: true } : { defaultOpen: true }) });
    const folded = () => reports.filter(([name]) => name === 'open');
    await run(() => nav.querySelector('summary')!.click()); await run(() => link('https://example.org/').click()); expect(nav.dataset.open).toBe('true');
    // Where the stylesheet shows the list all the time it does not display the button.
    toggle.style.display = 'none'; await run(() => link('#home').click()); expect(nav.dataset.open).toBe('true'); toggle.style.display = '';
    link('#home').focus(); await run(() => link('#home').click());
    expect(nav.dataset.open).toBe('false'); expect(folded()).toEqual([['open', false]]); expect(document.activeElement).toBe(toggle);
  });
  it('[sn-fold-controlled] open says whether it is unfolded, and a press asks for the change', async () => {
    const { nav, toggle, reports, run, set } = await side(adapter, { collapsible: true, open: false });
    await run(() => toggle.click()); expect(reports).toEqual([['open', true]]); expect(nav.dataset.open).toBe(adapter === 'angular' ? 'true' : 'false');
    await set({ open: true }); expect(nav.dataset.open).toBe('true'); await set({ open: false }); expect(nav.dataset.open).toBe('false'); expect(reports).toHaveLength(1);
  });
  it('[sn-fold-label] the button needs its text, also where an aria-label names the navigation', async () => {
    const { nav } = await side(adapter, { collapsible: true, label: adapter === 'angular' ? '' : undefined, ...(adapter === 'angular' ? {} : { 'aria-label': 'Pages' }) }, { bindings: 'aria-label="Pages"' });
    expect(nav.getAttribute('aria-label')).toBe('Pages');
    expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain(`${adapter === 'angular' ? 'hw-side-navigation' : 'SideNavigation'} requires "label"`); expect(warnings()[0]).toContain('collapsible is set');
  });
  it('[sn-fold-label] an aria-label names the navigation, and label stays the text of the button', async () => {
    const { nav, toggle } = await side(adapter, { collapsible: true, label: 'Menu', ...(adapter === 'angular' ? {} : { 'aria-label': 'Pages' }) }, { bindings: 'aria-label="Pages"' });
    expect([nav.getAttribute('aria-label'), toggle.textContent]).toEqual(['Pages', 'Menu']); expect(warnings()).toEqual([]);
  });
  it('[sn-regions] header and footer stand inside the landmark, around a part that holds the list alone', async () => {
    const { nav } = await side(adapter, ...regions(adapter, ['header', 'footer']));
    expect([...nav.children].map(part => part.className)).toEqual(['hw-side-navigation-header', 'hw-side-navigation-body', 'hw-side-navigation-footer']);
    expect([...nav.children].map(part => part.textContent)).toEqual(['Service', expect.stringContaining('Home'), 'Settings']); expect([...nav.children[1]!.children].map(child => child.localName)).toEqual(['ul']);
    const plain = (await side(adapter)).nav;
    // Angular cannot know whether something is projected: an empty part is there, and the stylesheet gives it no place.
    if (adapter === 'angular') { expect([...plain.children].map(part => part.childElementCount)).toEqual([0, 1, 0]); expect(plain.querySelector('.hw-side-navigation-header')!.matches(':empty')).toBe(true); expect(plain.querySelector('.hw-side-navigation-footer')!.matches(':empty')).toBe(true); }
    else expect([...plain.children].map(child => child.localName)).toEqual(['ul']);
  });
  it('[sn-regions] the button names every part that it folds', async () => {
    const { nav, toggle } = await side(adapter, { collapsible: true, ...regions(adapter, ['footer'])[0] }, regions(adapter, ['footer'])[1]);
    const parts = [...nav.children].filter(part => part !== toggle);
    expect(toggle.getAttribute('aria-controls')).toBe(parts.map(part => part.id).join(' ')); expect(parts.every(part => part.id)).toBe(true); expect(parts.at(-1)!.textContent).toBe('Settings');
  });
  it('[sn-surface] the surface is written as it is given', async () => {
    expect((await side(adapter)).nav.hasAttribute('data-surface')).toBe(false); expect((await side(adapter, { surface: 'muted' })).nav.dataset.surface).toBe('muted');
  });
});
