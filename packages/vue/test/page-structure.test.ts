// The structure the four adapters share: heading levels, item content, the parts of PageHeader and PortalLayout, and the
// first focus of a dialog. packages/react/react.page-structure.test.tsx and packages/{angular,vanilla}/test hold the same case ids.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, createCommentVNode, createSSRApp, defineComponent, h, nextTick, ref, shallowRef, type App, type Slots, type VNode } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { resetTextWarnings } from '@hawiyah/core';
import { focusPath, stubNativeDialog } from '../../../tests/helpers/native-dialog';
import { Calendar, ContentNavigation, CookieConsent, DatePicker, DescriptionList, Dialog, Drawer, EmptyState, MobileTopBar, NavigationDrawer, NotificationList, PageHeader, PortalFooter, PortalHeader, PortalLayout, ServiceCard, ServiceDetails, SiteVerification, Tabs, Timeline, type HeadingLevel } from '../src/index.js';
import { ConfirmationPanel, ResultsView, SummaryCard } from '../src/index.js';
import { calendarText, datePickerText } from './texts';

let app: App | undefined; let host: HTMLElement; let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
const q = <T extends Element = HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
beforeAll(stubNativeDialog);
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { app?.unmount(); app = undefined; document.body.replaceChildren(); warn.mockRestore(); });
function mount(render: () => VNode | VNode[]) { host = document.createElement('div'); document.body.append(host); app = createApp(defineComponent(() => render)); app.mount(host); return host; }
async function hydrates(render: () => VNode | VNode[]) {
  const html = await renderToString(createSSRApp(defineComponent(() => render))); host = document.createElement('div'); host.innerHTML = html; document.body.append(host);
  const server = host.innerHTML; const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  app = createSSRApp(defineComponent(() => render)); app.mount(host); await nextTick();
  expect([...warn.mock.calls, ...error.mock.calls].map(call => String(call[0])).filter(message => /hydration/i.test(message))).toEqual([]); error.mockRestore();
  return server;
}

const checks = { label: 'Site', detailsLabel: 'How to check', domainLabel: 'Domain', domainDescription: 'Compare it', httpsLabel: 'Connection', httpsDescription: 'Look for HTTPS', domain: 'example.test' };
const branch = [{ label: 'Services', href: '/services', groups: [{ label: 'People', links: [{ label: 'Permit', href: '/permit' }] }] }];
type Level = { headingLevel?: HeadingLevel };
/** Every component that prints a heading: its default level, and the texts at that level and one below it. */
const printed: { name: string; level: HeadingLevel; titles: string[]; nested?: string[]; node: (level: Level) => VNode }[] = [
  { name: 'PageHeader', level: 1, titles: ['Services'], node: level => h(PageHeader, { title: 'Services', ...level }) },
  { name: 'MobileTopBar', level: 1, titles: ['Services'], node: level => h(MobileTopBar, { title: 'Services', ...level }) },
  { name: 'EmptyState', level: 3, titles: ['No requests'], node: level => h(EmptyState, { title: 'No requests', ...level }) },
  { name: 'Timeline', level: 3, titles: ['Received', 'Approved'], node: level => h(Timeline, { label: 'History', items: [{ id: 'a', title: 'Received' }, { id: 'b', title: 'Approved' }], ...level }) },
  { name: 'ServiceCard', level: 3, titles: ['Permit'], node: level => h(ServiceCard, { title: 'Permit', ...level }) },
  { name: 'ServiceDetails', level: 2, titles: ['Permit'], nested: ['Requirements'], node: level => h(ServiceDetails, { title: 'Permit', requirements: ['A photo'], requirementsLabel: 'Requirements', ...level }) },
  { name: 'ContentNavigation', level: 2, titles: ['On this page'], node: level => h(ContentNavigation, { label: 'On this page', items: [{ id: 'a', label: 'A' }], ...level }) },
  { name: 'PortalHeader', level: 2, titles: ['People'], node: level => h(PortalHeader, { brand: 'Portal', navigationLabel: 'Main', menuLabel: 'Menu', links: branch, ...level }) },
  { name: 'PortalFooter', level: 2, titles: ['About'], node: level => h(PortalFooter, { externalLabel: 'new window', groups: [{ title: 'About', links: [{ label: 'Us', href: '/us' }] }], ...level }) },
  { name: 'SiteVerification', level: 2, titles: ['Domain example.test', 'Connection'], node: level => h(SiteVerification, { ...checks, ...level }) },
  { name: 'CookieConsent', level: 2, titles: ['Cookies'], node: level => h(CookieConsent, { title: 'Cookies', description: 'We use cookies', acceptLabel: 'Accept', rejectLabel: 'Reject', ...level }) },
  { name: 'NotificationList', level: 2, titles: ['Notifications'], nested: ['Ready'], node: level => h(NotificationList, { label: 'Notifications', emptyMessage: 'None', unreadLabel: 'Unread', items: [{ id: 'a', title: 'Ready' }], ...level }) },
  { name: 'Dialog', level: 2, titles: ['Edit'], node: level => h(Dialog, { title: 'Edit', closeLabel: 'Close', ...level }) },
  { name: 'Drawer', level: 2, titles: ['Filter'], node: level => h(Drawer, { title: 'Filter', closeLabel: 'Close', ...level }) },
  { name: 'NavigationDrawer', level: 2, titles: ['Menu'], node: level => h(NavigationDrawer, { title: 'Menu', closeLabel: 'Close', navigationLabel: 'Main', items: [], ...level }) },
  { name: 'Calendar', level: 3, titles: ['October 2026'], node: level => h(Calendar, { ...calendarText, defaultValue: '2026-10-20', ...level }) },
  { name: 'DatePicker', level: 2, titles: ['Choose a date'], nested: ['October 2026'], node: level => h(DatePicker, { label: 'Date', ...datePickerText, defaultValue: '2026-10-20', ...level }) },
  { name: 'SummaryCard', level: 3, titles: ['Applicant'], node: level => h(SummaryCard, { title: 'Applicant', ...level }) },
  { name: 'ConfirmationPanel', level: 1, titles: ['Request sent'], node: level => h(ConfirmationPanel, { title: 'Request sent', ...level }) },
  { name: 'ResultsView', level: 2, titles: ['Requests'], nested: ['No requests'], node: level => h(ResultsView, { title: 'Requests', status: 'empty', emptyTitle: 'No requests', ...level }) },
];
const outline = (root: Element = host) => Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6'), heading => `${heading.localName} ${heading.textContent}`);
const expected = (level: number, titles: readonly string[], nested: readonly string[] = []) => [...titles.map(title => `h${level} ${title}`), ...nested.map(title => `h${Math.min(6, level + 1)} ${title}`)];

describe('headingLevel', () => {
  for (const { name, level, titles, nested, node } of printed) it(`[HEADING-03] ${name}: level ${level} by default, 1 to 6 on request, inner headings one level below and never above 6`, async () => {
    const props = shallowRef<Level>({}); mount(() => node(props.value));
    expect(outline()).toEqual(expected(level, titles, nested));
    for (const next of [1, 2, 3, 4, 5, 6] as const) { props.value = { headingLevel: next }; await nextTick(); expect(outline()).toEqual(expected(next, titles, nested)); }
    for (const [value, used] of [[9, 6], [0, 1], [Number.NaN, level]] as const) { props.value = { headingLevel: value as HeadingLevel }; await nextTick(); expect(outline(), String(value)).toEqual(expected(used, titles, nested)); }
  });
  it('[HEADING-04] the server prints the same levels as the first client render', async () => {
    const server = await hydrates(() => h('div', printed.map(({ name, node }) => h('section', { key: name }, [node({ headingLevel: 5 })]))));
    const markup = document.createElement('div'); markup.innerHTML = server;
    expect(outline(markup)).toEqual(printed.flatMap(({ titles, nested }) => expected(5, titles, nested))); expect(outline()).toEqual(outline(markup));
  });
});

describe('content of the items of a list', () => {
  type Scope = { item: Record<string, unknown>; index: number };
  const line = (key: string) => ({ item, index }: Scope) => h('i', { class: 'extra' }, `${index} ${String(item[key])}`);
  const extras = () => Array.from(host.querySelectorAll('.extra'), element => element.textContent);

  it('[ITEM-CONTENT-01] DescriptionList: #item renders each description with { item, index }', () => {
    const items = [{ term: 'Name', description: 'Noura' }, { term: 'City', description: 'Riyadh' }];
    mount(() => h(DescriptionList, { items }, { item: line('description') }));
    expect(Array.from(host.querySelectorAll('dd'), cell => cell.innerHTML)).toEqual(['<i class="extra">0 Noura</i>', '<i class="extra">1 Riyadh</i>']);
    app!.unmount(); mount(() => h(DescriptionList, { items }, { 'item:0': line('description') })); expect(extras()).toEqual([]); expect(q('dd').textContent).toBe('Noura');
  });
  it('[ITEM-CONTENT-02] Timeline: #item follows the description of each entry', () => {
    const items = [{ id: 'a', title: 'Received', description: 'By the branch' }, { id: 'b', title: 'Approved' }];
    mount(() => h(Timeline, { label: 'History', items }, { item: line('id') }));
    expect(extras()).toEqual(['0 a', '1 b']); expect(q('.extra').previousElementSibling!.textContent).toBe('By the branch'); expect(q('ol').children[1]!.contains(host.querySelectorAll('.extra')[1]!)).toBe(true);
    app!.unmount(); mount(() => h(Timeline, { label: 'History', items }, { a: line('id') })); expect(extras()).toEqual([]);
  });
  it('[ITEM-CONTENT-03] NotificationList: #item follows the text of each notification and precedes its buttons', () => {
    const items = [{ id: 'a', title: 'Ready', description: 'Collect it', dateTime: '2026-10-28', dateLabel: '28 October' }, { id: 'b', title: 'Received', read: true }];
    mount(() => h(NotificationList, { label: 'Notifications', emptyMessage: 'None', unreadLabel: 'Unread', items, getDismissLabel: (item: { title: string }) => `Dismiss ${item.title}`, onDismiss: () => {} }, { item: line('id') }));
    expect(extras()).toEqual(['0 a', '1 b']);
    const row = q('li'); const order = Array.from(row.children, child => child.className.includes('extra') ? 'item' : child.localName);
    expect(order.indexOf('item')).toBeGreaterThan(order.indexOf('time')); expect(order.lastIndexOf('button')).toBeGreaterThan(order.indexOf('item'));
    app!.unmount(); mount(() => h(NotificationList, { label: 'Notifications', emptyMessage: 'None', unreadLabel: 'Unread', items }, { a: line('id') })); expect(extras()).toEqual([]);
  });
  it('[ITEM-CONTENT-04] Tabs: #tab renders each tab and #panel each panel, with { item, index }', async () => {
    const items = [{ value: 'one', label: 'One', content: 'First' }, { value: 'two', label: 'Two', content: 'Second' }];
    mount(() => h(Tabs, { label: 'Details', overflowLabel: 'More', items }, { tab: line('label'), panel: line('content') }));
    expect(Array.from(host.querySelectorAll('[role=tab]'), tab => tab.textContent)).toEqual(['0 One', '1 Two']); expect(Array.from(host.querySelectorAll('[role=tabpanel]'), panel => panel.textContent)).toEqual(['0 First', '1 Second']);
    app!.unmount(); mount(() => h(Tabs, { label: 'Details', overflowLabel: 'More', items }, { 'tab:one': line('label'), one: line('content') }));
    expect(extras()).toEqual([]); expect(q('[role=tab]').textContent).toBe('One'); expect(q('[role=tabpanel]').textContent).toBe('First');
  });
  it('[ITEM-CONTENT-05] the server prints the item content', async () => {
    const server = await hydrates(() => h('div', [
      h(DescriptionList, { items: [{ term: 'Name', description: 'Noura' }] }, { item: line('description') }), h(Timeline, { label: 'History', items: [{ id: 'a', title: 'Received' }] }, { item: line('id') }),
      h(NotificationList, { label: 'Notifications', emptyMessage: 'None', unreadLabel: 'Unread', items: [{ id: 'n', title: 'Ready' }] }, { item: line('id') }), h(Tabs, { label: 'Details', overflowLabel: 'More', items: [{ value: 'one', label: 'One', content: 'First' }] }, { tab: line('label'), panel: line('content') }),
    ]));
    for (const text of ['0 Noura', '0 a', '0 n', '0 One', '0 First']) expect(server).toContain(`<i class="extra">${text}</i>`);
  });
});

describe('PageHeader', () => {
  it('[PAGE-HEADER-03] the content follows the row of the title and the actions, which stay in their own region', () => {
    mount(() => h(PageHeader, { title: 'Services' }, { default: () => h('nav', 'Tabs'), actions: () => h('button', 'New') }));
    const header = q('header.hw-page-header'); const main = header.querySelector('.hw-page-header-main')!;
    expect(main.nextElementSibling).toBe(header.querySelector('nav')); expect(main.querySelector('nav')).toBeNull();
    expect(main.querySelector('.hw-page-header-actions > button')!.textContent).toBe('New'); expect(header.querySelectorAll('button')).toHaveLength(1);
  });
  it('[PAGE-HEADER-04] #meta stands between the title and the description, and an empty region is not in the page', () => {
    mount(() => h(PageHeader, { title: 'Services', description: 'All of them' }, { meta: () => h('span', 'Open'), actions: () => h('button', 'New') }));
    expect(Array.from(q('.hw-page-header-main').children, part => part.className)).toEqual(['', 'hw-page-header-actions']);
    expect(Array.from(q('.hw-page-header-main > div').children, part => part.className || part.localName)).toEqual(['hw-page-header-title', 'hw-page-header-meta', 'p']);
    app!.unmount(); mount(() => h(PageHeader, { title: 'Services', description: '' }, { meta: () => createCommentVNode('v-if'), actions: () => [createCommentVNode('v-if')] }));
    expect(q('.hw-page-header').querySelectorAll('div, p')).toHaveLength(2);
  });
  it('[PAGE-HEADER-05] the exposed focus() goes to the title', () => {
    const header = ref<InstanceType<typeof PageHeader>>(); mount(() => h(PageHeader, { ref: header, id: 'page', title: 'Services' }));
    const title = q('h1.hw-page-header-title'); expect([title.id, title.tabIndex]).toEqual(['page-title', -1]); expect(document.activeElement).toBe(document.body);
    header.value!.focus(); expect(document.activeElement).toBe(title);
    app!.unmount(); mount(() => [h(PageHeader, { title: 'One' }), h(PageHeader, { title: 'Two' })]); const ids = Array.from(host.querySelectorAll('h1'), heading => heading.id); expect(ids.every(Boolean)).toBe(true); expect(new Set(ids).size).toBe(2);
  });
  it('[PAGE-HEADER-06] narrowLayout is written only when it stacks the actions', async () => {
    const layout = ref<'wrap' | 'stack'>(); mount(() => h(PageHeader, { title: 'Services', narrowLayout: layout.value })); const written = () => q('.hw-page-header').getAttribute('data-narrow-layout');
    expect(written()).toBeNull(); layout.value = 'wrap'; await nextTick(); expect(written()).toBeNull(); layout.value = 'stack'; await nextTick(); expect(written()).toBe('stack');
  });
  it('[PAGE-HEADER-07] a missing title is reported once and prints no empty heading', () => {
    mount(() => [h(PageHeader), h(PageHeader, { title: '' })]);
    expect(host.querySelector('h1')).toBeNull(); expect(warnings().filter(message => message.includes('PageHeader requires "title"'))).toHaveLength(1);
  });
});

describe('PortalLayout', () => {
  const layout = {
    brand: 'Portal', brandLabel: 'Portal home', skipLabel: 'Skip to content', menuLabel: 'Menu', navigationLabel: 'Main', mainId: 'content',
    headerProps: { homeHref: '/en', links: branch, headingLevel: 3 as const },
    secondaryNavigation: [{ label: 'Overview', href: '/overview', icon: 'home-06', current: true }], secondaryLabel: 'Section',
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Services' }], breadcrumbLabel: 'Path',
    footerProps: { externalLabel: 'new window', copyright: '2026', description: 'A portal', links: [{ label: 'Contact', href: '/contact', external: true }], groups: [{ title: 'About', links: [{ label: 'Us', href: '/us' }] }], legalLinks: [{ label: 'Privacy', href: '/privacy' }], legalLinksLabel: 'Legal', headingLevel: 4 as const },
    footerLabel: 'Footer',
  };
  const page = { default: () => h('h1', 'Services') } as unknown as Slots;
  const links = (name: string) => Array.from(q(`nav[aria-label="${name}"]`).querySelectorAll('a'), link => link.getAttribute('href'));

  it('[PORTAL-LAYOUT-01] headerProps and footerProps carry the content of the header and the footer', () => {
    mount(() => h(PortalLayout, layout, page));
    expect(q('.hw-portal-header .hw-portal-brand').getAttribute('href')).toBe('/en'); expect(links('Main')).toContain('/permit');
    expect(outline()).toEqual(['h3 People', 'h1 Services', 'h4 Footer', 'h4 About']);
    expect(links('Footer')).toEqual(['/contact']); expect(q('nav[aria-label="Footer"] a').textContent).toContain('new window'); expect(links('Legal')).toEqual(['/privacy']);
    expect(q('.hw-portal-footer').textContent).toContain('2026'); expect(q('.hw-portal-footer').textContent).toContain('A portal');
    expect(q('main#content h1').textContent).toBe('Services'); expect(q('a.hw-skip-link').getAttribute('href')).toBe('#content'); expect(warnings()).toEqual([]);
  });
  it('[PORTAL-LAYOUT-01] the open state of the menu goes through headerProps', async () => {
    const open = ref(false); mount(() => h(PortalLayout, { ...layout, headerProps: { ...layout.headerProps, open: open.value, 'onUpdate:open': (next: boolean) => { open.value = next; } } }, page));
    q('.hw-portal-menu-toggle').click(); await nextTick(); expect(open.value).toBe(true); expect(q('.hw-portal-header nav').dataset.open).toBe('true');
  });
  it('[PORTAL-LAYOUT-02] the regions of the header and the footer are slots', () => {
    mount(() => h(PortalLayout, { ...layout, footerProps: { externalLabel: 'new window', supportLabel: 'Support' } }, {
      notice: () => h('p', { id: 'notice' }, 'Notice'), actions: () => h('button', { id: 'sign-in' }, 'Sign in'), support: () => h('a', { id: 'help', href: '/help' }, 'Help'), partners: () => h('i', { id: 'partner' }), footer: () => h('p', { id: 'more' }, 'More'),
    }));
    for (const id of ['notice', 'sign-in']) expect(q('.hw-portal-header').contains(q(`#${id}`)), id).toBe(true);
    for (const id of ['help', 'partner', 'more']) expect(q('.hw-portal-footer').contains(q(`#${id}`)), id).toBe(true);
    expect(warnings()).toEqual([]);
  });
  it('[PORTAL-LAYOUT-03] secondaryLabel, breadcrumbLabel and footerLabel name their navigation; each is required only with its content', () => {
    mount(() => h(PortalLayout, layout, page));
    expect(q('nav.hw-secondary-nav').getAttribute('aria-label')).toBe('Section'); expect(q('nav.hw-secondary-nav a[aria-current=page]').textContent).toBe('Overview'); expect(q('nav.hw-breadcrumb').getAttribute('aria-label')).toBe('Path');
    app!.unmount(); mount(() => h(PortalLayout, { brand: 'Portal', skipLabel: 'Skip', menuLabel: 'Menu', navigationLabel: 'Main', footerProps: { externalLabel: 'new window' } }));
    expect(host.querySelector('.hw-secondary-nav, .hw-breadcrumb')).toBeNull(); expect(warnings()).toEqual([]);
    app!.unmount(); mount(() => h(PortalLayout, { ...layout, secondaryLabel: undefined, breadcrumbLabel: undefined, footerLabel: undefined }));
    for (const name of ['secondaryLabel', 'breadcrumbLabel', 'footerLabel']) expect(warnings().filter(message => message.includes(`PortalLayout requires "${name}"`)), name).toHaveLength(1);
  });
  it('[PORTAL-LAYOUT-04] the server renders the shell that the client hydrates', async () => {
    const server = await hydrates(() => h(PortalLayout, layout, page)); expect(host.innerHTML).toBe(server); expect(links('Footer')).toEqual(['/contact']);
  });
  const parts = () => Array.from(q('.hw-portal-layout').children, child => child.classList[0]);
  it('[PORTAL-LAYOUT-05] #top stands between the skip link and the header, and the header prints no second skip link', () => {
    mount(() => h(PortalLayout, layout, { ...page, top: () => [h('aside', { 'aria-label': 'Site' }, 'Checked'), h('section', { 'aria-label': 'Notice' }, 'Closed on Friday')] }));
    expect(parts()).toEqual(['hw-skip-link', 'hw-portal-layout-top', 'hw-portal-header', 'hw-secondary-nav', 'hw-portal-layout-main', 'hw-portal-footer']);
    expect(Array.from(q('.hw-portal-layout-top').children, child => child.localName)).toEqual(['aside', 'section']); expect(q('.hw-portal-layout-top').getAttributeNames()).toEqual(['class']);
    expect(host.querySelectorAll('.hw-skip-link')).toHaveLength(1); expect(q('.hw-skip-link').textContent).toBe('Skip to content'); expect(warnings()).toEqual([]);
  });
  it('[PORTAL-LAYOUT-06] without content there is no region above the header', async () => {
    const shown = ref(false); mount(() => h(PortalLayout, layout, { ...page, top: () => shown.value ? h('p', 'Closed') : createCommentVNode('v-if') }));
    expect(parts().slice(0, 2)).toEqual(['hw-skip-link', 'hw-portal-header']);
    shown.value = true; await nextTick(); expect(parts().slice(0, 3)).toEqual(['hw-skip-link', 'hw-portal-layout-top', 'hw-portal-header']);
  });
});

describe('SiteVerification', () => {
  const rest = { label: checks.label, detailsLabel: checks.detailsLabel, httpsLabel: checks.httpsLabel, httpsDescription: checks.httpsDescription };
  it('[SITE-VERIFICATION-02] the texts about the domain are asked for only with a domain', () => {
    mount(() => h(SiteVerification, rest)); expect(host.querySelectorAll('.hw-verification-checks section')).toHaveLength(1); expect(warnings()).toEqual([]);
    app!.unmount(); mount(() => h(SiteVerification, { ...rest, domain: 'example.test' })); expect(host.querySelectorAll('.hw-verification-checks section')).toHaveLength(2);
    for (const name of ['domainLabel', 'domainDescription']) expect(warnings().filter(message => message.includes(`SiteVerification requires "${name}"`) && message.includes('domain is set')), name).toHaveLength(1);
  });
});

describe('first focus of Dialog and Drawer', () => {
  for (const [name, Overlay] of [['Dialog', Dialog], ['Drawer', Drawer]] as const) {
    const texts = { title: 'Edit', closeLabel: 'Close' }; const active = () => document.activeElement?.id;
    const open = async (next: boolean, state: { value: boolean }) => { state.value = next; await nextTick(); await nextTick(); };

    it(`[INITIAL-FOCUS-01] ${name}: the control of the content with autofocus takes focus on every opening, without a visit to the close button`, async () => {
      const state = ref(false); mount(() => h('div', [h('button', { id: 'open' }, 'Open'), h(Overlay, { ...texts, open: state.value, 'onUpdate:open': (next: boolean) => { state.value = next; } }, { default: () => [h('input', { id: 'name' }), h('input', { id: 'email', autofocus: true })] })]));
      for (let turn = 0; turn < 2; turn++) {
        q('#open').focus(); expect((await focusPath(() => open(true, state))).map(element => element.id)).toEqual(['email']);
        await open(false, state); expect(active()).toBe('open');
      }
    });
    it(`[INITIAL-FOCUS-02] ${name}: content that mounts with the opening can ask for the first focus`, async () => {
      const state = ref(false); mount(() => h('div', [h('button', { id: 'open' }, 'Open'), h(Overlay, { ...texts, open: state.value }, { default: () => state.value ? h('input', { id: 'late', autofocus: true }) : undefined })]));
      q('#open').focus(); expect((await focusPath(() => open(true, state))).map(element => element.id)).toEqual(['late']);
    });
    it(`[INITIAL-FOCUS-03] ${name}: without a request the browser takes the first control, and closing returns focus to the opener`, async () => {
      const state = ref(false); mount(() => h('div', [h('button', { id: 'open' }, 'Open'), h(Overlay, { ...texts, open: state.value }, { default: () => h('input', { id: 'name' }) })]));
      q('#open').focus(); await open(true, state); expect(document.activeElement).toBe(q('dialog header button')); await open(false, state); expect(active()).toBe('open');
    });
  }
});

it('[LEGACY-01][HEADING-03][PAGE-HEADER-01][PORTAL-LAYOUT-01][nf-type][field-size][ful-type] removed names are type errors', () => {
  const fixture = resolve('packages/vue/test/fixtures/page-structure-types.ts');
  const program = ts.createProgram([fixture], { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], types: [], skipLibCheck: true, isolatedModules: true });
  const diagnostics = ts.getPreEmitDiagnostics(program).map(diagnostic => `${diagnostic.file?.fileName.split('/').pop() ?? ''}:${diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1 : 0} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
  expect(diagnostics).toEqual([]);
  expect(readFileSync(fixture, 'utf8').match(/^ {2}\/\/ @ts-expect-error/gm)).toHaveLength(18);
}, 240_000);
