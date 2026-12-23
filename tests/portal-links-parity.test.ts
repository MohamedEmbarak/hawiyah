import '@angular/compiler';
import { createElement } from 'react';
import { h } from 'vue';
import { describe, expect, it } from 'vitest';
import { HwPortalHeaderComponent, HwPortalLayoutComponent } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { PortalLayout as ReactLayout } from '../packages/react/src/portal';
import { PortalHeader as ReactHeader } from '../packages/react/src/portal-header';
import { PortalHeader as VueHeader } from '../packages/vue/src/portal-header';
import { PortalLayout as VueLayout } from '../packages/vue/src/portal-layout';
import { adapters, contentName, markup, show, warnings, type Adapter, type Inside, type Props } from './adapters';

/* The links of PortalHeader and PortalLayout in React, Vue and Angular: links of another site, badges, own content, and the
   brand. How the branches open and close is in portal-branch-parity.test.ts. */

const header = { react: ReactHeader, vue: VueHeader, angular: HwPortalHeaderComponent, tag: 'hw-portal-header', events: { open: ['onOpenChange', 'onUpdate:open', 'openChange'] } } as const;
const layout = { react: ReactLayout, vue: VueLayout, angular: HwPortalLayoutComponent, tag: 'hw-portal-layout' } as const;
const externalLabel = '(opens in a new tab)';
const links = [
  { label: 'Home', href: '#home', current: true, badge: 'New' },
  { label: 'Services', href: '#services', badge: '3', badgeLabel: '3 new services', groups: [{ label: 'People', links: [{ label: 'Permits', href: '#permits', badge: '2', badgeLabel: '2 drafts' }, { label: 'Law', href: 'https://example.org/law', external: true }] }] },
  { label: 'Data', href: 'https://example.org/data', external: true },
];
async function portal(adapter: Adapter, props: Props = {}, inside?: Inside) {
  const view = await show(adapter, header, { brand: 'Hawiyah', links, navigationLabel: 'Main', menuLabel: 'Menu', externalLabel, ...props }, inside), root = view.host.querySelector<HTMLElement>('header.hw-portal-header')!, nav = root.querySelector('nav')!;
  return { ...view, root, nav, link: (href: string, from = '') => nav.querySelector<HTMLAnchorElement>(`${from} a[href$="${href}"]`)! };
}

it('[ph-markup] the brand and the navigation have one markup in every adapter, with a link of the package for each entry', async () => {
  const written: string[][] = []; for (const adapter of adapters) { const { root, nav } = await portal(adapter); written.push([markup(root.querySelector('.hw-portal-brand')!), markup(nav)]); }
  expect(written[1]).toEqual(written[0]); expect(written[2]).toEqual(written[0]);
  // The text of the brand stands in an element, so that it does not count as a link of the page.
  expect(written[0]![0]).toBe('<a class="hw-portal-brand" href="/"><span>Hawiyah</span></a>');
  expect(warnings()).toEqual([]);
});
describe.each(adapters)('%s', adapter => {
  it('[ph-external] a link of another site opens a new tab, says so and is never the current page, on the first level and in a branch', async () => {
    const { nav, link } = await portal(adapter, { links: [{ ...links[2], current: true }, { ...links[1], external: true, current: true, groups: [{ links: [{ label: 'Law', href: 'https://example.org/law', external: true, current: true }] }] }] });
    for (const [href, name] of [['/data', 'Data'], ['/law', 'Law'], ['#services', 'Services 3 new services']] as const) { expect(link(href).target, href).toBe('_blank'); expect(link(href).rel, href).toBe('noopener noreferrer'); expect(contentName(link(href)), href).toBe(`${name} ${externalLabel}`); }
    expect(nav.querySelector('[aria-current]')).toBeNull(); expect(nav.querySelector('details')!.hasAttribute('data-current')).toBe(false);
  });
  it('[ph-external] one report names the missing words', async () => {
    const { link } = await portal(adapter, { externalLabel: undefined }); expect(link('/data').textContent).toBe('Data'); expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain(`${adapter === 'angular' ? 'hw-portal-header' : 'PortalHeader'} requires "externalLabel" when a link is external`);
  });
  it('[ph-external] it closes the menu and the branch like any other link', async () => {
    const { nav, root, link, reports, run } = await portal(adapter), details = nav.querySelector('details')!;
    await run(() => root.querySelector<HTMLElement>('.hw-portal-menu-toggle')!.click()); await run(() => details.querySelector('summary')!.click()); expect(details.open).toBe(true);
    link('/law').addEventListener('click', event => event.preventDefault()); await run(() => link('/law').click()); expect(details.open).toBe(false); expect(reports).toEqual([['open', true], ['open', false]]);
  });
  it('[ph-badge] a badge stands at the end of a link, of a branch and of its overview, and its words are part of the name', async () => {
    const { nav, link } = await portal(adapter), summary = nav.querySelector('summary')!;
    expect(contentName(summary)).toBe('Services 3 new services'); expect(contentName(link('#services'))).toBe('Services 3 new services'); expect(contentName(link('#permits'))).toBe('Permits 2 drafts'); expect(contentName(link('#home'))).toBe('HomeNew');
    for (const badge of nav.querySelectorAll('.hw-badge')) expect(badge.className).toBe('hw-badge hw-navigation-badge'); expect(nav.querySelectorAll('.hw-badge')).toHaveLength(4); expect(nav.querySelector('[aria-live], [role="status"]')).toBeNull();
  });
  it('[ph-item] own content takes the place of the label of a link in a branch, and nowhere else', async () => {
    const own = ({ item, index, level, current }: { item: { label: string }; index: number; level: number; current: boolean }) => `${item.label} ${index} ${level} ${current}`;
    const drawn = (item: { label: string }, index: number) => ({ ...item, label: createElement('b', null, own({ item, index, level: 2, current: false })) });
    const given = adapter === 'react' ? links.map(item => item.groups ? { ...item, groups: item.groups.map(group => ({ ...group, links: group.links.map(drawn) })) } : item) : links;
    const { nav, link } = await portal(adapter, { links: given }, {
      slots: { item: (scope: Parameters<typeof own>[0]) => h('b', own(scope)) } as never,
      beside: '<ng-template #entry let-item let-index="index" let-level="level" let-current="current"><b>{{ item.label }} {{ index }} {{ level }} {{ current }}</b></ng-template>', bindings: '[itemTemplate]="entry"',
    });
    expect([...nav.querySelectorAll('b')].map(text => text.textContent)).toEqual(['Permits 0 2 false', 'Law 1 2 false']); expect(contentName(link('/law'))).toBe(`Law 1 2 false ${externalLabel}`); expect(link('#permits').querySelector('b + .hw-badge')).not.toBeNull();
  });
  it('[ph-brand] the brand is a link of the header alone, and artwork beside it keeps its place', async () => {
    const { root, set } = await portal(adapter, { brandLabel: 'Hawiyah home', homeHref: '/' }), brand = () => root.querySelector<HTMLElement>('.hw-portal-brand')!;
    expect(brand().className).toBe('hw-portal-brand'); expect(brand().getAttribute('aria-label')).toBe('Hawiyah home'); expect(brand().firstElementChild!.localName).toBe('span');
    await set({ homeHref: '' }); expect(brand().localName).toBe('div'); expect(brand().getAttribute('role')).toBe('img');
  });
  it('[pl-external] the layout gives one text to its header, its secondary navigation and its footer', async () => {
    const away = [{ label: 'Data', href: 'https://example.org/data', external: true }];
    const { host, set } = await show(adapter, layout, { brand: 'Portal', navigationLabel: 'Main', menuLabel: 'Menu', skipLabel: 'Skip', secondaryLabel: 'Pages', footerLabel: 'More', externalLabel, headerProps: { links: away }, secondaryNavigation: away, footerProps: { links: away } });
    const said = () => ['.hw-portal-header', '.hw-secondary-nav', '.hw-portal-footer'].map(part => contentName(host.querySelector(`${part} a[href$="/data"]`)!));
    expect(said()).toEqual(Array(3).fill(`Data ${externalLabel}`)); expect(warnings()).toEqual([]);
    await set({ footerProps: { links: away, externalLabel: '(new window)' } }); expect(said()).toEqual([`Data ${externalLabel}`, `Data ${externalLabel}`, 'Data (new window)']);
  });
});
