import '@angular/compiler';
import { describe, expect, it } from 'vitest';
import { HwNavigationDrawerComponent, HwSideNavigationComponent } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import type { NavigationItem } from '../packages/core/dist/index.js';
import { NavigationDrawer as ReactDrawer } from '../packages/react/src/navigation-drawer';
import { SideNavigation as ReactSide } from '../packages/react/src/side-navigation';
import { NavigationDrawer as VueDrawer } from '../packages/vue/src/navigation-drawer';
import { SideNavigation as VueSide } from '../packages/vue/src/side-navigation';
import { adapters, contentName, markup, show, warnings, type Adapter, type Inside, type Props, type Subject } from './adapters';
import { createElement } from 'react';
import { h } from 'vue';

/* The list of pages that SideNavigation and NavigationDrawer share, in React, Vue and Angular: one array, one markup and
   the same reports. The authored markup of vanilla has the cases of the same names in packages/vanilla/test. */

const events = { expanded: ['onExpandedChange', 'onUpdate:expanded', 'expandedChange'], action: ['onAction', 'onAction', 'action'], open: ['onOpenChange', 'onUpdate:open', 'openChange'] } as const;
const components = {
  side: { react: ReactSide, vue: VueSide, angular: HwSideNavigationComponent, tag: 'hw-side-navigation', events },
  drawer: { react: ReactDrawer, vue: VueDrawer, angular: HwNavigationDrawerComponent, tag: 'hw-navigation-drawer', events },
} satisfies Record<string, Subject>;
type Name = keyof typeof components;
const nameOf = (adapter: Adapter, component: Name) => adapter === 'angular' ? components[component].tag : component === 'side' ? 'SideNavigation' : 'NavigationDrawer';
async function list(adapter: Adapter, component: Name, props: Props & { items: readonly NavigationItem[] }, inside?: Inside) {
  const fixed = component === 'drawer' ? { title: 'Menu', navigationLabel: 'Pages', closeLabel: 'Close', ...(adapter === 'angular' ? { open: true } : { defaultOpen: true }) } : { label: 'Pages' };
  const view = await show(adapter, components[component], { ...fixed, ...props }, inside), nav = view.host.querySelector<HTMLElement>('.hw-navigation-drawer-nav')!;
  const entry = (id: string) => nav.querySelector<HTMLElement>(`[data-hw-value="${id}"]`)!;
  return { ...view, nav, entry, row: (id: string) => entry(id).querySelector<HTMLElement>('.hw-navigation-drawer-row')!, open: () => [...nav.querySelectorAll<HTMLDetailsElement>('details')].filter(group => group.open).map(group => group.parentElement!.dataset.hwValue!) };
}

const items: readonly NavigationItem[] = [
  { id: 'home', label: 'Home', href: '#home', icon: 'home-01', badge: 'New' },
  { id: 'requests', label: 'Requests', href: '#requests', description: 'Open and closed', badge: '3', badgeLabel: '3 open requests' },
  { id: 'guides', label: 'Guides', href: '#guides', badge: '2', badgeLabel: '2 drafts', children: [
    { id: 'start', label: 'Start', href: '#start', current: true },
    { id: 'rules', type: 'section', label: 'Rules', children: [{ id: 'names', label: 'Names', href: '#names' }] },
  ] },
  { id: 'law', label: 'Law', href: 'https://example.org/', external: true, icon: 'book-open-01' },
  { id: 'archive', label: 'Archive', href: 'https://example.org/', external: true, disabled: true, description: 'Closed until March' },
  { id: 'account', type: 'section', label: 'Account', children: [{ id: 'profile', label: 'Profile', href: '#profile' }, { id: 'leave', type: 'action', label: 'Sign out', icon: 'arrow-right-01', description: 'On this device' }] },
  { id: 'about', type: 'section', children: [{ id: 'version', label: 'Version 4' }] },
  { id: 'empty', type: 'section', label: 'Empty', children: [] },
];
const externalLabel = '(opens in a new tab)';

describe.each(Object.keys(components) as Name[])('%s', component => {
  it('[nl-markup] one array has one markup in every adapter', async () => {
    const written: string[] = [];
    for (const adapter of adapters) { const { nav } = await list(adapter, component, { items, externalLabel, exclusive: true }); written.push(markup(nav.querySelector('ul')!)); }
    expect(written[1]).toBe(written[0]); expect(written[2]).toBe(written[0]);
    expect(warnings()).toEqual([]);
  });

  describe.each(adapters)('%s', adapter => {
    it('[nl-external] a link of another site opens a new tab, says so, and is never the current page', async () => {
      const { nav, row } = await list(adapter, component, { items: [{ id: 'law', label: 'Law', href: 'https://example.org/', external: true, current: true }, { id: 'off', label: 'Archive', href: 'https://example.org/', external: true, disabled: true }, { id: 'home', label: 'Home', href: '#home' }], externalLabel });
      const law = row('law') as HTMLAnchorElement;
      expect(law.localName).toBe('a'); expect(law.target).toBe('_blank'); expect(law.rel).toBe('noopener noreferrer'); expect(contentName(law)).toBe(`Law ${externalLabel}`);
      expect(nav.querySelector('[aria-current]')).toBeNull();
      // The arrow comes from the stylesheet, which draws it on links alone: an entry that is unavailable is text.
      expect(row('off').outerHTML).not.toMatch(/target|rel=|sr-only/); expect(row('off').localName).toBe('span');
      expect(row('home').hasAttribute('target')).toBe(false); expect(contentName(row('home'))).toBe('Home');
    });
    it('[nl-external-missing] a missing externalLabel is reported once, and only where a link is external', async () => {
      await list(adapter, component, { items: [{ id: 'home', label: 'Home', href: '#home' }] }); expect(warnings()).toEqual([]);
      const { row } = await list(adapter, component, { items: [{ id: 'law', label: 'Law', href: 'https://example.org/', external: true }, { id: 'more', label: 'More', href: 'https://example.com/', external: true }] });
      expect(row('law').textContent).toBe('Law'); expect(warnings()).toHaveLength(1);
      expect(warnings()[0]).toContain(`Hawiyah: ${nameOf(adapter, component)} requires "externalLabel"`); expect(warnings()[0]).toContain('a link is external');
    });
    it('[nl-sections] a section is a named list under a heading that is no target', async () => {
      const { nav, entry } = await list(adapter, component, { items, externalLabel, headingLevel: 3 });
      const level = component === 'side' ? 'h3' : 'h4', heading = entry('account').querySelector('.hw-navigation-section-heading')!;
      expect(entry('account').className).toBe('hw-navigation-section'); expect(heading.localName).toBe(level); expect(heading.textContent).toBe('Account');
      expect(heading.nextElementSibling!.getAttribute('aria-labelledby')).toBe(heading.id); expect(document.querySelectorAll(`[id="${heading.id}"]`)).toHaveLength(1);
      expect([...heading.nextElementSibling!.children].map(child => (child as HTMLElement).dataset.hwValue)).toEqual(['profile', 'leave']);
      expect(entry('rules').parentElement!.parentElement!.localName).toBe('details'); expect(entry('rules').querySelector(level)!.textContent).toBe('Rules');
      // Without a label there is no heading, without entries no section.
      expect(entry('about').querySelector('h1, h2, h3, h4, h5, h6')).toBeNull(); expect(entry('about').querySelector('ul')!.hasAttribute('aria-labelledby')).toBe(false); expect(entry('empty')).toBeNull();
      expect(nav.querySelectorAll('.hw-navigation-section-heading [href], .hw-navigation-section-heading [tabindex], .hw-navigation-section-heading button')).toHaveLength(0);
    });
    it('[nl-sections] the headings have a level of their own by default, and a section inside a section is refused', async () => {
      const { nav, entry } = await list(adapter, component, { items: [{ id: 'outer', type: 'section', label: 'Outer', children: [{ id: 'page', label: 'Page', href: '#page' }, { id: 'inner', type: 'section', label: 'Inner', children: [{ id: 'lost', label: 'Lost', href: '#lost' }] }] }] });
      expect(entry('outer').querySelector(component === 'side' ? 'h2' : 'h3')!.textContent).toBe('Outer');
      expect(entry('inner')).toBeNull(); expect(entry('lost')).toBeNull(); expect(nav.querySelectorAll('a')).toHaveLength(1);
      expect(warnings()).toEqual(['Hawiyah: the navigation section "inner" stands inside another section and is not rendered. A section belongs on the first level or directly in a group.']);
    });
    it('[nl-action] an action is a button that reports its id and leaves the rest as it is', async () => {
      const { host, row, reports, run, open } = await list(adapter, component, { items: [...items, { id: 'locked', type: 'action', label: 'Delete', disabled: true, description: 'Ask an administrator' }], externalLabel });
      const leave = row('leave') as HTMLButtonElement, before = open(); leave.focus();
      expect(leave.localName).toBe('button'); expect(leave.type).toBe('button'); expect(leave.hasAttribute('aria-current')).toBe(false); expect(contentName(leave)).toBe('Sign outOn this device');
      await run(() => leave.click()); await run(() => leave.querySelector<HTMLElement>('.hw-navigation-drawer-label')!.click());
      expect(reports).toEqual([['action', 'leave'], ['action', 'leave']]);
      expect(document.activeElement).toBe(leave); expect(open()).toEqual(before); if (component === 'drawer') expect(host.querySelector('dialog')!.open).toBe(true);
      expect(row('locked').localName).toBe('span'); expect(row('locked').getAttribute('aria-disabled')).toBe('true');
      await run(() => row('locked').click()); expect(reports).toHaveLength(2); expect(warnings()).toEqual([]);
    });
    it('[nl-action-unheard] development names an action that nothing listens to', async () => {
      await list(adapter, component, { items, externalLabel, action: undefined });
      expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain(`${nameOf(adapter, component)} shows the action "leave"`); expect(warnings()[0]).toContain({ react: 'onAction', vue: 'action', angular: '(action)' }[adapter]);
    });
    it('[nl-badge] a count is read with its words, a word as it stands, and neither is news', async () => {
      const { row, nav } = await list(adapter, component, { items, externalLabel });
      const count = row('requests').querySelector('.hw-badge')!, word = row('home').querySelector('.hw-badge')!;
      expect(count.className).toBe('hw-badge hw-navigation-badge'); expect(count.textContent).toBe('3'); expect(count.getAttribute('aria-hidden')).toBe('true');
      expect(count.nextElementSibling!.outerHTML).toBe('<span class="hw-sr-only"> 3 open requests</span>'); expect(contentName(row('requests'))).toBe('RequestsOpen and closed 3 open requests');
      expect(word.hasAttribute('aria-hidden')).toBe(false); expect(word.nextElementSibling?.className).not.toBe('hw-sr-only');
      expect(row('guides').localName).toBe('summary'); expect(contentName(row('guides'))).toBe('Guides 2 drafts');
      expect(nav.querySelector('[aria-live], [role="status"], [role="alert"], output')).toBeNull();
    });
    it('[nl-description] a description is part of the name, and the reason on an entry that is unavailable', async () => {
      const { row } = await list(adapter, component, { items, externalLabel });
      expect(row('requests').querySelector('.hw-navigation-drawer-copy')!.outerHTML.replace(/<!--.*?-->/g, '')).toBe('<span class="hw-navigation-drawer-copy"><span class="hw-navigation-drawer-label">Requests</span><span class="hw-navigation-drawer-description">Open and closed</span></span>');
      expect(contentName(row('archive'))).toBe('ArchiveClosed until March'); expect(row('archive').getAttribute('aria-disabled')).toBe('true');
      expect(row('home').querySelector('.hw-navigation-drawer-copy')).toBeNull(); expect(row('home').querySelector('.hw-navigation-drawer-label')!.parentElement).toBe(row('home'));
    });
    it('[nl-own-content] own content takes the place of the label and names the entry', async () => {
      const own = ({ item, index, level, current }: { item: { label: string }; index: number; level: number; current: boolean }) => `${item.label} ${index} ${level} ${current}`;
      const pages: NavigationItem[] = [{ id: 'home', label: 'Home', href: '#home', icon: 'home-01', description: 'Not shown', badge: '3', badgeLabel: '3 new' }, { id: 'guides', label: 'Guides', children: [{ id: 'rules', type: 'section', children: [{ id: 'start', label: 'Start', href: '#start', current: true }] }] }, { id: 'off', label: 'Off', disabled: true }, { id: 'leave', type: 'action', label: 'Sign out' }];
      const words = { home: 'Home 0 1 false', guides: 'Guides 1 1 true', start: 'Start 0 2 true', off: 'Off 2 1 false', leave: 'Sign out 3 1 false' };
      // React gives each entry its content, so an entry without it keeps its label; the other two draw every entry.
      const drawn = (entries: readonly NavigationItem[]): NavigationItem[] => entries.map(item => ({ ...item, ...('children' in item && item.children ? { children: drawn(item.children) } : {}), ...(item.id in words ? { content: createElement('b', null, words[item.id as keyof typeof words]) } : {}) }) as NavigationItem);
      const { row } = await list(adapter, component, { items: adapter === 'react' ? drawn(pages) : pages }, {
        slots: { item: (scope: Parameters<typeof own>[0]) => h('b', own(scope)) } as never,
        beside: '<ng-template #entry let-item let-index="index" let-level="level" let-current="current"><b>{{ item.label }} {{ index }} {{ level }} {{ current }}</b></ng-template>', bindings: '[itemTemplate]="entry"',
      });
      for (const [id, text] of Object.entries(words)) { const label = row(id).querySelector('.hw-navigation-drawer-label')!; expect(label.querySelector('b')!.textContent, id).toBe(text); expect(contentName(row(id)), id).toBe(id === 'home' ? `${text} 3 new` : text); }
      // It stands between the icon and the badge.
      expect([...row('home').children].map(child => child.className)).toEqual(['hw-icon', 'hw-navigation-drawer-label', 'hw-badge hw-navigation-badge', 'hw-sr-only']);
    });
    it('[nl-current-group] a group around the current page is marked, and its summary is not the page', async () => {
      const nested: NavigationItem[] = [{ id: 'outer', label: 'Outer', children: [{ id: 'inner', label: 'Inner', children: [{ id: 'page', label: 'Page', href: '#page', current: true }] }] }, { id: 'other', label: 'Other', children: [{ id: 'away', label: 'Away', href: 'https://example.org/', external: true, current: true }] }];
      const { nav, entry, set } = await list(adapter, component, { items: nested, externalLabel });
      const marked = () => [...nav.querySelectorAll('details[data-current="true"]')].map(group => group.parentElement!.dataset.hwValue);
      expect(marked()).toEqual(['outer', 'inner']); expect(nav.querySelectorAll('[aria-current]')).toHaveLength(1); expect(entry('page').querySelector('a')!.getAttribute('aria-current')).toBe('page');
      await set({ items: [{ id: 'outer', label: 'Outer', children: [] }, { id: 'other', label: 'Other', children: [{ id: 'near', label: 'Near', href: '#near', current: true }] }] });
      expect(marked()).toEqual(['other']);
    });
    it('[nl-expanded] a press asks once for the new open groups, with their ids in the order of the list', async () => {
      const groups: NavigationItem[] = ['a', 'b', 'c'].map(id => ({ id, label: id, children: [{ id: `${id}-page`, label: 'Page', href: `#${id}` }] }));
      const { row, reports, run, open, set } = await list(adapter, component, { items: groups, expanded: ['b'] });
      expect(open()).toEqual(['b']);
      await run(() => row('a').click()); expect(reports).toEqual([['expanded', ['a', 'b']]]);
      // React and Vue wait for the application; an Angular component keeps its own change until its input changes.
      expect(open()).toEqual(adapter === 'angular' ? ['a', 'b'] : ['b']);
      await set({ expanded: ['a', 'b'] }); expect(open()).toEqual(['a', 'b']);
      await run(() => row('b').click()); expect(reports.slice(1)).toEqual([['expanded', ['a']]]);
      await set({ expanded: ['c'] }); expect(open()).toEqual(['c']); expect(reports).toHaveLength(2);
    });
    it('[nl-exclusive] one group of a level is open: opening one closes the others in the same change', async () => {
      const page = (id: string) => ({ id, label: id, href: `#${id}` });
      const levels: NavigationItem[] = [{ id: 'a', label: 'a', expanded: true, children: [{ id: 'a1', label: 'a1', expanded: true, children: [page('a1x')] }, { id: 'a2', label: 'a2', children: [page('a2x')] }] }, { id: 'part', type: 'section', children: [{ id: 'b', label: 'b', children: [page('bx')] }] }];
      const { nav, row, reports, run, open } = await list(adapter, component, { items: levels, exclusive: true });
      expect(open()).toEqual(['a', 'a1']);
      await run(() => row('a2').click()); expect(open()).toEqual(['a', 'a2']); expect(reports).toEqual([['expanded', ['a', 'a2']]]);
      // A section is no level: its groups stand beside those around it. What is open inside a closed group stays so.
      await run(() => row('b').click()); expect(open()).toEqual(['a2', 'b']); expect(reports.slice(1)).toEqual([['expanded', ['a2', 'b']]]);
      const shared = [...nav.querySelectorAll('details')].map(group => group.getAttribute('name'));
      expect(shared[0]).toBe(shared[3]); expect(shared[1]).toBe(shared[2]); expect(new Set(shared).size).toBe(2);
    });
    it('[nl-follows] a new current page opens the groups around it with one report', async () => {
      const pages = (current: string): NavigationItem[] => [{ id: 'outer', label: 'Outer', children: [{ id: 'inner', label: 'Inner', children: [{ id: 'page', label: 'Page', href: '#page', current: current === 'page' }] }] }, { id: 'other', label: 'Other', children: [{ id: 'near', label: 'Near', href: '#near', current: current === 'near' }] }];
      const held = await list(adapter, component, { items: pages('near') });
      expect(held.open()).toEqual(['other']);
      await held.set({ items: pages('page') }); expect(held.reports).toEqual([['expanded', ['outer', 'inner']]]); expect(held.open()).toEqual(['outer', 'inner']);
      // The application that names the open groups is asked to add the new ones; what it has open stays.
      const named = await list(adapter, component, { items: pages('near'), expanded: ['other'] });
      await named.set({ items: pages('page') }); expect(named.reports).toEqual([['expanded', ['outer', 'inner', 'other']]]);
      // A page that was current at the start is no news: the array of the application stands.
      const closed = await list(adapter, component, { items: pages('page'), expanded: [] }); expect(closed.reports).toEqual([]); expect(closed.open()).toEqual([]);
    });
    it('[nl-found] a group that the browser opens, for example to find text in it, is reported as one change', async () => {
      const { entry, reports, run, open } = await list(adapter, component, { items: [{ id: 'a', label: 'a', children: [{ id: 'ax', label: 'Page', href: '#a' }] }] });
      const details = entry('a').querySelector('details')!;
      await run(() => { details.open = true; details.dispatchEvent(new Event('toggle')); });
      expect(reports).toEqual([['expanded', ['a']]]); expect(open()).toEqual(['a']);
    });
  });
});

it.each(adapters)('[nl-kept] %s: a drawer that closes and opens again has the groups as the reader left them', async adapter => {
  const groups: NavigationItem[] = ['a', 'b'].map(id => ({ id, label: id, children: [{ id: `${id}-page`, label: 'Page', href: `#${id}` }] }));
  const { host, row, reports, run, set } = await list(adapter, 'drawer', { items: groups, ...(adapter === 'angular' ? {} : { defaultOpen: undefined }), open: true });
  const open = () => [...host.querySelectorAll<HTMLDetailsElement>('details')].filter(group => group.open).map(group => group.parentElement!.dataset.hwValue);
  await run(() => row('b').click()); expect(open()).toEqual(['b']); const told = reports.length;
  await set({ open: false }); expect(host.querySelector('dialog')!.open).toBe(false); await set({ open: true }); expect(host.querySelector('dialog')!.open).toBe(true); expect(open()).toEqual(['b']); expect(reports.slice(told).filter(([name]) => name === 'expanded')).toEqual([]);
});
describe.each(['react', 'vue'] as const)('%s', adapter => {
  it('[nl-default-expanded] defaultExpanded names the groups that are open at the start and leaves the rest to the reader', async () => {
    const groups: NavigationItem[] = [{ id: 'a', label: 'a', expanded: true, children: [{ id: 'ax', label: 'Page', href: '#a', current: true }] }, { id: 'b', label: 'b', children: [{ id: 'bx', label: 'Page', href: '#b' }] }];
    const { row, reports, run, open, set } = await list(adapter, 'side', { items: groups, defaultExpanded: ['b'] });
    expect(open()).toEqual(['b']);
    await run(() => row('b').click()); expect(open()).toEqual([]); expect(reports).toEqual([['expanded', []]]);
    await set({ items: groups.map(group => ({ ...group })) }); expect(open()).toEqual([]);
  });
});
