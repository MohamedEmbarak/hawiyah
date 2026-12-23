// The structure the four adapters share: heading levels, item content, the parts of PageHeader and PortalLayout, and the
// first focus of a dialog. packages/react/react.page-structure.test.tsx and packages/{vue,vanilla}/test hold the same case ids.
import './fixtures/texts';
import { resolve } from 'node:path';
import { NgtscProgram } from '@angular/compiler-cli';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import ts from 'typescript';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { focusPath, stubNativeDialog } from '../../../tests/helpers/native-dialog';
import { contentOf, page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); stubNativeDialog(); });
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const month = 'locale="en-GB" previousLabel="Previous" nextLabel="Next"';
const picker = `${month} calendarSystemLabel="Calendar" gregorianLabel="Gregorian" hijriLabel="Hijri" rangeLabel="Range" calendarLabel="Choose a date" openLabel="Open" closeLabel="Close" unsupportedMessage="Not shown" invalidMessage="Not a date"`;
const checks = 'label="Site" detailsLabel="How to check" domainLabel="Domain" domainDescription="Compare it" httpsLabel="Connection" httpsDescription="Look for HTTPS" domain="example.test"';
const branch = [{ label: 'Services', href: '/services', groups: [{ label: 'People', links: [{ label: 'Permit', href: '/permit' }] }] }];
/** Every component that prints a heading: its default level, and the texts at that level and one below it. */
const printed: { name: string; level: number; titles: string[]; nested?: string[]; tag: string; state?: Record<string, unknown> }[] = [
  { name: 'PageHeader', level: 1, titles: ['Services'], tag: 'hw-page-header title="Services"' },
  { name: 'MobileTopBar', level: 1, titles: ['Services'], tag: 'hw-mobile-top-bar title="Services"' },
  { name: 'EmptyState', level: 3, titles: ['No requests'], tag: 'hw-empty-state title="No requests"' },
  { name: 'Timeline', level: 3, titles: ['Received', 'Approved'], tag: `hw-timeline label="History" [items]="[{id: 'a', title: 'Received'}, {id: 'b', title: 'Approved'}]"` },
  { name: 'ServiceCard', level: 3, titles: ['Permit'], tag: 'hw-service-card title="Permit"' },
  { name: 'ServiceDetails', level: 2, titles: ['Permit'], nested: ['Requirements'], tag: `hw-service-details title="Permit" [requirements]="['A photo']" requirementsLabel="Requirements"` },
  { name: 'ContentNavigation', level: 2, titles: ['On this page'], tag: `hw-content-navigation label="On this page" [items]="[{id: 'a', label: 'A'}]"` },
  { name: 'PortalHeader', level: 2, titles: ['People'], tag: 'hw-portal-header brand="Portal" navigationLabel="Main" menuLabel="Menu" [links]="branch"' },
  { name: 'PortalFooter', level: 2, titles: ['About'], tag: `hw-portal-footer externalLabel="new window" [groups]="[{title: 'About', links: [{label: 'Us', href: '/us'}]}]"` },
  { name: 'SiteVerification', level: 2, titles: ['Domain example.test', 'Connection'], tag: `hw-site-verification ${checks}` },
  { name: 'CookieConsent', level: 2, titles: ['Cookies'], tag: 'hw-cookie-consent title="Cookies" description="We use cookies" acceptLabel="Accept" rejectLabel="Reject"' },
  { name: 'NotificationList', level: 2, titles: ['Notifications'], nested: ['Ready'], tag: `hw-notification-list label="Notifications" emptyMessage="None" unreadLabel="Unread" [items]="[{id: 'a', title: 'Ready'}]"` },
  { name: 'Dialog', level: 2, titles: ['Edit'], tag: 'hw-dialog title="Edit" closeLabel="Close"' },
  { name: 'Drawer', level: 2, titles: ['Filter'], tag: 'hw-drawer title="Filter" closeLabel="Close"' },
  { name: 'NavigationDrawer', level: 2, titles: ['Menu'], tag: 'hw-navigation-drawer title="Menu" closeLabel="Close" navigationLabel="Main" [items]="[]"' },
  { name: 'Calendar', level: 3, titles: ['October 2026'], tag: `hw-calendar label="Date" ${month} value="2026-10-20"` },
  { name: 'DatePicker', level: 2, titles: ['Choose a date'], nested: ['October 2026'], tag: `hw-date-picker label="Date" ${picker} value="2026-10-20"` },
  { name: 'SummaryCard', level: 3, titles: ['Applicant'], tag: 'hw-summary-card title="Applicant"' },
  { name: 'ConfirmationPanel', level: 1, titles: ['Request sent'], tag: 'hw-confirmation-panel title="Request sent"' },
  { name: 'ResultsView', level: 2, titles: ['Requests'], nested: ['No requests'], tag: 'hw-results-view title="Requests" status="empty" emptyTitle="No requests"' },
];
const outline = (root: ParentNode) => Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6'), heading => `${heading.localName} ${heading.textContent}`);
const expected = (level: number, titles: readonly string[], nested: readonly string[] = []) => [...titles.map(title => `h${level} ${title}`), ...nested.map(title => `h${Math.min(6, level + 1)} ${title}`)];
const close = (tag: string) => `</${tag.split(' ')[0]}>`;

describe('headingLevel', () => {
  for (const { name, level, titles, nested, tag } of printed) it(`[HEADING-03] ${name}: level ${level} by default, 1 to 6 on request, inner headings one level below and never above 6`, () => {
    const { root, update } = page(`<div><${tag}>${close(tag)}</div><div><${tag} [headingLevel]="level">${close(tag)}</div>`, { branch, level: level as number });
    const [first, second] = [...root.children]; expect(outline(first!)).toEqual(expected(level, titles, nested)); expect(outline(second!)).toEqual(expected(level, titles, nested));
    for (const next of [1, 2, 3, 4, 5, 6]) { update({ level: next }); expect(outline(second!)).toEqual(expected(next, titles, nested)); }
    for (const [value, used] of [[9, 6], [0, 1], [Number.NaN, level]] as const) { update({ level: value }); expect(outline(second!), String(value)).toEqual(expected(used, titles, nested)); }
  });
  it('[HEADING-03] Carousel: the slide titles are h3 by default and take the level', () => {
    const { root, update } = page(`<hw-carousel label="News" previousLabel="Previous" nextLabel="Next" emptyLabel="None" indicatorsLabel="Slides" [getSlideLabel]="slide" [slides]="[{id: 'a', title: 'One'}]" [headingLevel]="level" />`, { level: undefined as number | undefined, slide: (position: number, total: number) => `${position}/${total}` });
    expect(outline(root)).toEqual(['h3 One']); update({ level: 5 }); expect(outline(root)).toEqual(['h5 One']); expect(root.querySelector('h5')!.className).toBe('hw-carousel-slide-title'); update({ level: 8 }); expect(outline(root)).toEqual(['h6 One']);
  });
});

describe('content of the items of a list', () => {
  const extras = (root: ParentNode) => Array.from(root.querySelectorAll('.extra'), element => element.textContent);
  const template = (key: string) => `<ng-template #line let-item let-index="index"><i class="extra">{{ index }} {{ item.${key} }}</i></ng-template>`;

  it('[ITEM-CONTENT-01] DescriptionList: itemTemplate renders each description with the item and its index', () => {
    const { root } = page(`${template('description')}<hw-description-list [items]="items" [itemTemplate]="line" />`, { items: [{ term: 'Name', description: 'Noura' }, { term: 'City', description: 'Riyadh' }] });
    expect(Array.from(root.querySelectorAll('dd'), cell => contentOf(cell).map(node => (node as Element).outerHTML?.replace(/ _ng[^ >]*/g, '')).join(''))).toEqual(['<i class="extra">0 Noura</i>', '<i class="extra">1 Riyadh</i>']);
  });
  it('[ITEM-CONTENT-02] Timeline: itemTemplate follows the description of each entry', () => {
    const { root } = page(`${template('id')}<hw-timeline label="History" [items]="items" [itemTemplate]="line" />`, { items: [{ id: 'a', title: 'Received', description: 'By the branch' }, { id: 'b', title: 'Approved' }] });
    expect(extras(root)).toEqual(['0 a', '1 b']); expect(root.querySelector('.extra')!.previousElementSibling!.textContent).toBe('By the branch'); expect(root.querySelectorAll('ol > li')[1]!.contains(root.querySelectorAll('.extra')[1]!)).toBe(true);
  });
  it('[ITEM-CONTENT-03] NotificationList: itemTemplate follows the text of each notification and precedes its buttons', () => {
    const { root } = page(`${template('id')}<hw-notification-list label="Notifications" emptyMessage="None" unreadLabel="Unread" [items]="items" [itemTemplate]="line" [getDismissLabel]="dismiss" (dismissed)="seen = $event" />`, {
      items: [{ id: 'a', title: 'Ready', description: 'Collect it', dateTime: '2026-10-28', dateLabel: '28 October' }, { id: 'b', title: 'Received', read: true }], dismiss: (item: { title: string }) => `Dismiss ${item.title}`, seen: '',
    });
    expect(extras(root)).toEqual(['0 a', '1 b']);
    const order = Array.from(root.querySelector('li')!.children, child => child.className.includes('extra') ? 'item' : child.localName);
    expect(order.indexOf('item')).toBeGreaterThan(order.indexOf('time')); expect(order.lastIndexOf('button')).toBeGreaterThan(order.indexOf('item'));
  });
  it('[ITEM-CONTENT-04] Tabs: each hw-tab holds the content of its panel', () => {
    const { root } = page(`<hw-tabs label="Details" overflowLabel="More">@for (item of items; track item.value; let index = $index) {<hw-tab [value]="item.value" [label]="item.label"><i class="extra">{{ index }} {{ item.content }}</i></hw-tab>}</hw-tabs>`, { items: [{ value: 'one', label: 'One', content: 'First' }, { value: 'two', label: 'Two', content: 'Second' }] });
    expect(Array.from(root.querySelectorAll('[role=tab]'), tab => tab.textContent)).toEqual(['One', 'Two']); expect(Array.from(root.querySelectorAll('[role=tabpanel]'), panel => panel.textContent)).toEqual(['0 First', '1 Second']);
  });
});

describe('hw-page-header', () => {
  it('[PAGE-HEADER-03] the content follows the row of the title and the actions, which stay in their own region', () => {
    const { root } = page(`<hw-page-header title="Services"><nav>Tabs</nav><button hwPageHeaderActions type="button">New</button></hw-page-header><hw-page-header title="Plain" />`);
    const [header, plain] = [...root.querySelectorAll('header.hw-page-header')], main = header!.querySelector('.hw-page-header-main')!;
    expect(main.nextElementSibling).toBe(header!.querySelector('nav')); expect(main.querySelector('nav')).toBeNull();
    expect(main.querySelector('.hw-page-header-actions > button')!.textContent).toBe('New'); expect(header!.querySelectorAll('button')).toHaveLength(1);
    // The region is always there, because projection cannot be detected; empty, the stylesheet hides it.
    expect(plain!.querySelector('.hw-page-header-actions')!.matches(':empty')).toBe(true);
  });
  it('[PAGE-HEADER-04] [hwPageHeaderMeta] stands between the title and the description, and an empty region is empty for the stylesheet', () => {
    const { root } = page(`<hw-page-header title="Services" description="All of them"><span hwPageHeaderMeta>Open</span></hw-page-header><hw-page-header title="Plain" />`);
    const [header, plain] = [...root.querySelectorAll('header.hw-page-header')];
    expect(Array.from(header!.querySelector('.hw-page-header-main')!.children, part => part.className)).toEqual(['', 'hw-page-header-actions']);
    expect(Array.from(header!.querySelector('.hw-page-header-main > div')!.children, part => part.className || part.localName)).toEqual(['hw-page-header-title', 'hw-page-header-meta', 'p']);
    expect(header!.querySelector('.hw-page-header-meta')!.textContent).toBe('Open'); expect(plain!.querySelector('.hw-page-header-meta')!.matches(':empty')).toBe(true);
  });
  it('[PAGE-HEADER-05] focus() goes to the title', () => {
    const { root, fixture } = page(`<hw-page-header id="page" title="Services" /><hw-page-header title="Two" /><hw-page-header title="Three" />`);
    const [title, ...others] = [...root.querySelectorAll<HTMLElement>('h1.hw-page-header-title')]; expect([title!.id, title!.tabIndex]).toEqual(['page-title', -1]); expect(document.activeElement).toBe(document.body);
    (fixture.debugElement.children[0]!.componentInstance as { focus(): void }).focus(); expect(document.activeElement).toBe(title);
    expect(new Set(others.map(heading => heading.id)).size).toBe(2); expect(others.every(heading => heading.id)).toBe(true);
  });
  it('[PAGE-HEADER-06] narrowLayout is written only when it stacks the actions', () => {
    const { root, update } = page(`<hw-page-header title="Services" [narrowLayout]="layout" />`, { layout: 'wrap' as string }), written = () => root.querySelector('.hw-page-header')!.getAttribute('data-narrow-layout');
    expect(written()).toBeNull(); update({ layout: 'stack' }); expect(written()).toBe('stack');
  });
  it('[PAGE-HEADER-07] a missing title is reported once and prints no empty heading', () => {
    const warnings = missingTextWarnings(), { root } = page(`<hw-page-header [title]="none" /><hw-page-header title="" />`, { none: undefined });
    expect(root.querySelector('h1')).toBeNull(); expect(warnings.filter(message => message.includes('hw-page-header requires "title"'))).toHaveLength(1);
  });
});

describe('hw-portal-layout', () => {
  const texts = 'brand="Portal" brandLabel="Portal home" skipLabel="Skip to content" menuLabel="Menu" navigationLabel="Main" mainId="content"';
  const state = {
    header: { homeHref: '/en', links: branch, headingLevel: 3 as const }, secondary: [{ label: 'Overview', href: '/overview', icon: 'home-06', current: true }], trail: [{ label: 'Home', href: '/' }, { label: 'Services' }],
    footer: { externalLabel: 'new window', copyright: '2026', description: 'A portal', links: [{ label: 'Contact', href: '/contact', external: true }], groups: [{ title: 'About', links: [{ label: 'Us', href: '/us' }] }], legalLinks: [{ label: 'Privacy', href: '/privacy' }], legalLinksLabel: 'Legal', headingLevel: 4 as const },
  };
  const layout = (labels = 'secondaryLabel="Section" breadcrumbLabel="Path" footerLabel="Footer"') => `<hw-portal-layout ${texts} [headerProps]="header" [footerProps]="footer" [secondaryNavigation]="secondary" [breadcrumbs]="trail" ${labels}><h1>Services</h1></hw-portal-layout>`;
  const links = (root: Element, name: string) => Array.from(root.querySelector(`nav[aria-label="${name}"]`)!.querySelectorAll('a'), link => link.getAttribute('href'));

  it('[PORTAL-LAYOUT-01] headerProps and footerProps carry the content of the header and the footer', () => {
    const { root } = page(layout(), state), footer = root.querySelector('.hw-portal-footer')!;
    expect(root.querySelector('.hw-portal-header .hw-portal-brand')!.getAttribute('href')).toBe('/en'); expect(links(root, 'Main')).toContain('/permit');
    expect(outline(root)).toEqual(['h3 People', 'h1 Services', 'h4 Footer', 'h4 About']);
    expect(links(root, 'Footer')).toEqual(['/contact']); expect(root.querySelector('nav[aria-label="Footer"] a')!.textContent).toContain('new window'); expect(links(root, 'Legal')).toEqual(['/privacy']);
    expect(footer.textContent).toContain('2026'); expect(footer.textContent).toContain('A portal');
    expect(root.querySelector('main#content h1')!.textContent).toBe('Services'); expect(root.querySelector('a.hw-skip-link')!.getAttribute('href')).toBe('#content');
  });
  it('[PORTAL-LAYOUT-02] the regions of the header and the footer are projected content', () => {
    const { root } = page(`<hw-portal-layout ${texts} [footerProps]="{externalLabel: 'new window', supportLabel: 'Support'}"><p hwPortalNotice id="notice">Notice</p><button hwPortalActions id="sign-in" type="button">Sign in</button><a hwFooterSupport id="help" href="/help">Help</a><i hwFooterPartners id="partner"></i><p hwPortalFooter id="more">More</p></hw-portal-layout>`);
    for (const id of ['notice', 'sign-in']) expect(root.querySelector('.hw-portal-header')!.contains(root.querySelector(`#${id}`)), id).toBe(true);
    for (const id of ['help', 'partner', 'more']) expect(root.querySelector('.hw-portal-footer')!.contains(root.querySelector(`#${id}`)), id).toBe(true);
    expect(root.querySelector('.hw-portal-footer-support')!.getAttribute('aria-label')).toBe('Support'); expect(root.querySelector('.hw-portal-footer-partners')!.contains(root.querySelector('#partner'))).toBe(true);
  });
  it('[PORTAL-LAYOUT-03] secondaryLabel, breadcrumbLabel and footerLabel name their navigation; each is required only with its content', () => {
    const named = page(layout(), state).root;
    expect(named.querySelector('nav.hw-secondary-nav')!.getAttribute('aria-label')).toBe('Section'); expect(named.querySelector('nav.hw-secondary-nav a[aria-current=page]')!.textContent).toBe('Overview'); expect(named.querySelector('nav.hw-breadcrumb')!.getAttribute('aria-label')).toBe('Path');
    const warnings = missingTextWarnings(), bare = page(`<hw-portal-layout ${texts} [footerProps]="{externalLabel: 'new window'}" />`).root;
    expect(bare.querySelector('.hw-secondary-nav, .hw-breadcrumb')).toBeNull(); expect(bare.querySelector('.hw-portal-footer-support')!.hasAttribute('hidden')).toBe(true); expect(warnings).toEqual([]);
    page(layout(''), state); for (const name of ['secondaryLabel', 'breadcrumbLabel', 'footerLabel']) expect(warnings.filter(message => message.includes(`hw-portal-layout requires "${name}"`)), name).toHaveLength(1);
  });
  // The hosts of the other components stand between the layout and the element that carries the class.
  const parts = (root: Element) => Array.from(root.querySelector('.hw-portal-layout')!.children, child => (child.className ? child : child.firstElementChild!).classList[0]);
  it('[PORTAL-LAYOUT-05] [hwPortalTop] stands between the skip link and the header, and the header prints no second skip link', () => {
    const warnings = missingTextWarnings(), { root } = page(layout().replace('<h1>', '<ng-container hwPortalTop><aside aria-label="Site">Checked</aside><section aria-label="Notice">Closed on Friday</section></ng-container><h1>'), state), top = root.querySelector('.hw-portal-layout-top')!;
    expect(parts(root)).toEqual(['hw-skip-link', 'hw-portal-layout-top', 'hw-portal-header', 'hw-secondary-nav', 'hw-portal-layout-main', 'hw-portal-footer']);
    expect(Array.from(top.children, child => child.localName)).toEqual(['aside', 'section']); expect(top.getAttribute('role')).toBeNull(); expect(top.matches(':empty')).toBe(false);
    expect(root.querySelectorAll('.hw-skip-link')).toHaveLength(1); expect(root.querySelector('.hw-skip-link')!.textContent).toBe('Skip to content'); expect(root.querySelector('main')!.children).toHaveLength(2); expect(warnings).toEqual([]);
  });
  it('[PORTAL-LAYOUT-06] without content the region above the header is empty, so the stylesheet hides it', () => {
    const { root, update } = page(layout().replace('<h1>', '@if (closed) {<p hwPortalTop>Closed</p>}<h1>'), { ...state, closed: false }), top = root.querySelector('.hw-portal-layout-top')!;
    expect(top.matches(':empty')).toBe(true); update({ closed: true }); expect(top.textContent).toBe('Closed');
  });
});

describe('hw-site-verification', () => {
  const rest = checks.replace(/ domain\w*="[^"]*"/g, '');
  it('[SITE-VERIFICATION-02] the texts about the domain are asked for only with a domain', () => {
    const warnings = missingTextWarnings(); expect(rest).not.toContain('omain');
    expect(page(`<hw-site-verification ${rest} />`).root.querySelectorAll('.hw-verification-checks section')).toHaveLength(1); expect(warnings).toEqual([]);
    expect(page(`<hw-site-verification ${rest} domain="example.test" />`).root.querySelectorAll('.hw-verification-checks section')).toHaveLength(2);
    for (const name of ['domainLabel', 'domainDescription']) expect(warnings.filter(message => message.includes(`hw-site-verification requires "${name}"`) && message.includes('domain is set')), name).toHaveLength(1);
  });
});

describe('first focus of hw-dialog and hw-drawer', () => {
  for (const tag of ['hw-dialog', 'hw-drawer']) {
    const active = () => document.activeElement?.id; const texts = 'title="Edit" closeLabel="Close"';

    it(`[INITIAL-FOCUS-01] ${tag}: the control of the content with autofocus takes focus on every opening, without a visit to the close button`, async () => {
      const { root, update } = page(`<button id="open" type="button">Open</button><${tag} ${texts} [(open)]="open"><input id="name"><input id="email" autofocus></${tag}>`, { open: false });
      for (let turn = 0; turn < 2; turn++) {
        root.querySelector<HTMLElement>('#open')!.focus(); expect((await focusPath(() => update({ open: true }))).map(element => element.id)).toEqual(['email']);
        update({ open: false }); expect(active()).toBe('open');
      }
    });
    it(`[INITIAL-FOCUS-02] ${tag}: content that is created with the opening can ask for the first focus`, async () => {
      const { root, update } = page(`<button id="open" type="button">Open</button><${tag} ${texts} [(open)]="open">@if (open) {<input id="late" autofocus>}</${tag}>`, { open: false });
      root.querySelector<HTMLElement>('#open')!.focus(); expect((await focusPath(() => update({ open: true }))).map(element => element.id)).toEqual(['late']);
    });
    it(`[INITIAL-FOCUS-03] ${tag}: without a request the browser takes the first control, and closing returns focus to the opener`, () => {
      const { root, update } = page(`<button id="open" type="button">Open</button><${tag} ${texts} [(open)]="open"><input id="name"></${tag}>`, { open: false });
      root.querySelector<HTMLElement>('#open')!.focus(); update({ open: true }); expect(document.activeElement).toBe(root.querySelector('dialog header button')); update({ open: false }); expect(active()).toBe('open');
    });
    it(`[OUTPUT-02] ${tag}: (closed) carries the return value given to close(), once, after (openChange)`, () => {
      const { root, state, fixture, update } = page(`<${tag} #overlay ${texts} [open]="true" (openChange)="events.push($event)" (closed)="events.push($event)"><button type="button" id="save" (click)="overlay.close('saved')">Save</button><button type="button" id="again" (click)="overlay.show()">Open again</button></${tag}>`, { events: [] as unknown[] });
      state.events.length = 0; root.querySelector<HTMLElement>('#save')!.click(); fixture.detectChanges(); expect(state.events).toEqual([false, 'saved']);
      root.querySelector<HTMLElement>('#again')!.click(); update({}); state.events.length = 0; root.querySelector('dialog')!.returnValue = ''; root.querySelector<HTMLElement>('dialog header button')!.click(); fixture.detectChanges(); expect(state.events).toEqual([false, '']);
    });
  }
});

describe('names without an old form', () => {
  it('[LEGACY-02] dir sets the arrow keys of the calendar, the date picker, the tabs and the tree', () => {
    const { root, fixture } = page(`<hw-calendar label="Date" ${month} value="2026-10-14" dir="rtl" /><hw-date-picker label="Date" ${picker} value="2026-10-14" dir="rtl" />
      <hw-tabs label="Details" overflowLabel="More" dir="rtl"><hw-tab value="a" label="A" /><hw-tab value="b" label="B" /></hw-tabs>
      <hw-tree-view label="Sections" dir="rtl" [items]="[{id: 'a', label: 'A', children: [{id: 'b', label: 'B'}]}]" [getExpandLabel]="name" [getCollapseLabel]="name" />`, { name: (node: { label: string }) => node.label });
    const press = (target: HTMLElement, key: string) => { target.focus(); target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); fixture.detectChanges(); };
    for (const calendar of root.querySelectorAll('.hw-calendar')) { press(calendar.querySelector<HTMLElement>('[data-date="2026-10-14"]')!, 'ArrowLeft'); expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-10-15'); }
    const [first, second] = [...root.querySelectorAll<HTMLElement>('[role=tab]')]; press(first!, 'ArrowLeft'); expect(document.activeElement).toBe(second); expect(root.querySelector('.hw-tabs')!.getAttribute('dir')).toBe('rtl');
    const branch = root.querySelector<HTMLElement>('[role=treeitem]')!; press(branch, 'ArrowLeft'); expect(branch.getAttribute('aria-expanded')).toBe('true');
  });
  it('[LEGACY-03] a text, password and search field write autocomplete only when the application gives it; a search field with suggestions writes off', () => {
    const password = 'label="Password" showLabel="Show" hideLabel="Hide"', search = 'label="Search" clearLabel="Clear"', state = { suggestions: ['Permits'], results: String };
    const { root } = page(`<hw-text-field label="Name" /><hw-text-field label="Email" autocomplete="email" /><hw-password-field ${password} /><hw-password-field ${password} autocomplete="new-password" />
      <hw-search-field ${search} /><hw-search-field ${search} autocomplete="on" /><hw-search-field ${search} [suggestions]="suggestions" [getResultsMessage]="results" /><hw-search-field ${search} autocomplete="on" [suggestions]="suggestions" [getResultsMessage]="results" />`, state);
    expect([...root.querySelectorAll('input')].map(input => input.getAttribute('autocomplete'))).toEqual([null, 'email', null, 'new-password', null, 'on', 'off', 'on']);
  });
});

it('[LEGACY-01][HEADING-03][PAGE-HEADER-01][PORTAL-LAYOUT-01][nf-type][field-size][ful-type] removed names are compile errors in an application template', () => {
  const fixture = resolve(import.meta.dirname, 'fixtures/page-structure-types.ts');
  const options = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'], skipLibCheck: true, experimentalDecorators: true, types: [], strictTemplates: true };
  const program = new NgtscProgram([fixture], options, ts.createCompilerHost(options));
  const message = (diagnostic: ts.Diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ');
  expect([...program.getTsOptionDiagnostics(), ...program.getTsSyntacticDiagnostics(), ...program.getTsSemanticDiagnostics()].map(message)).toEqual([]);
  // The two fixture components share one import list; an unused import (NG8113) is not the subject here.
  const findings = program.getNgSemanticDiagnostics().map(diagnostic => ({ code: Math.abs(diagnostic.code) % 10000, message: message(diagnostic).split('.')[0]! })).filter(finding => finding.code !== 8113).map(finding => finding.message);
  expect(findings.sort()).toEqual([
    `Can't bind to 'copyright' since it isn't a known property of 'hw-portal-layout'`,
    `Can't bind to 'direction' since it isn't a known property of 'hw-calendar'`,
    `Can't bind to 'direction' since it isn't a known property of 'hw-date-picker'`,
    `Can't bind to 'direction' since it isn't a known property of 'hw-tabs'`,
    `Can't bind to 'direction' since it isn't a known property of 'hw-tree-view'`,
    `Can't bind to 'externalLabel' since it isn't a known property of 'hw-portal-layout'`,
    `Can't bind to 'footerLinks' since it isn't a known property of 'hw-portal-layout'`,
    `Can't bind to 'homeHref' since it isn't a known property of 'hw-portal-layout'`,
    `Can't bind to 'items' since it isn't a known property of 'hw-file-upload-list'`,
    `Can't bind to 'labels' since it isn't a known property of 'hw-file-upload-list'`,
    `Can't bind to 'level' since it isn't a known property of 'hw-page-header'`,
    `Can't bind to 'links' since it isn't a known property of 'hw-portal-layout'`,
    `Can't bind to 'removable' since it isn't a known property of 'hw-file-upload-list'`,
    `Can't bind to 'size' since it isn't a known property of 'hw-input-group'`,
    `Can't bind to 'text' since it isn't a known property of 'hw-tooltip'`,
    `Can't bind to 'visualVariant' since it isn't a known property of 'hw-select'`,
    `Can't bind to 'visualVariant' since it isn't a known property of 'hw-text-field'`,
    `Can't bind to 'visualVariant' since it isn't a known property of 'hw-textarea'`,
    `Required input 'files' from component HwFileUploadListComponent must be specified`,
    `Type '"active"' is not assignable to type '"complete" | "current" | "upcoming" | undefined'`,
    `Type '"completed"' is not assignable to type '"complete" | "current" | "upcoming" | undefined'`,
    `Type '"sheet"' is not assignable to type '"wrap" | "stack"'`,
    `Type '"subtle"' is not assignable to type '"default" | "neutral" | "standalone" | undefined'`,
    `Type '4' is not assignable to type '"sm" | "md" | "lg"'`,
    `Type '7' is not assignable to type 'HeadingLevel'`,
    `Type 'string' is not assignable to type 'number'`,
  ]);
}, 240_000);
vi.setConfig({ testTimeout: 30_000 });
