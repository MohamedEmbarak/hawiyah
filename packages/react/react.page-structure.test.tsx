// The structure the four adapters share: heading levels, the parts of PageHeader and PortalLayout, and the first focus of
// a dialog. packages/{vue,angular,vanilla}/test/page-structure.test.ts hold the same case ids.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createRef, StrictMode, useEffect, useState } from 'react';
import type { ReactNode, Ref } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { resetTextWarnings } from '@hawiyah/core';
import { focusPath, stubNativeDialog } from '../../tests/helpers/native-dialog';
import { Calendar, ContentNavigation, CookieConsent, DatePicker, Dialog, Drawer, EmptyState, MobileTopBar, NavigationDrawer, NotificationList, PageHeader, PortalFooter, PortalHeader, PortalLayout, ServiceCard, ServiceDetails, SiteVerification, TextField, Timeline } from './src/index.js';
import { ConfirmationPanel, ResultsView, SummaryCard } from './src/index.js';
import type { HeadingLevel, PortalLayoutProps, SiteVerificationProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
const render = (node: ReactNode) => act(async () => root.render(node));
const click = (element: Element) => act(async () => (element as HTMLElement).click());
const q = <T extends Element = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
beforeAll(stubNativeDialog);
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); warn.mockRestore(); });

const month = { locale: 'en-GB', previousLabel: 'Previous', nextLabel: 'Next' };
const picker = { ...month, calendarSystemLabel: 'Calendar', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri', rangeLabel: 'Range', calendarLabel: 'Choose a date', openLabel: 'Open', closeLabel: 'Close', unsupportedMessage: 'Not shown', invalidMessage: 'Not a date' };
const checks = { label: 'Site', detailsLabel: 'How to check', domainLabel: 'Domain', domainDescription: 'Compare it', httpsLabel: 'Connection', httpsDescription: 'Look for HTTPS', domain: 'example.test' };
const branch = [{ label: 'Services', href: '/services', groups: [{ label: 'People', links: [{ label: 'Permit', href: '/permit' }] }] }];
/** Every component that prints a heading: its default level, and the texts at that level and one below it. */
const printed: { name: string; level: HeadingLevel; titles: string[]; nested?: string[]; node: (headingLevel?: HeadingLevel) => ReactNode }[] = [
  { name: 'PageHeader', level: 1, titles: ['Services'], node: headingLevel => <PageHeader title="Services" headingLevel={headingLevel} /> },
  { name: 'MobileTopBar', level: 1, titles: ['Services'], node: headingLevel => <MobileTopBar title="Services" headingLevel={headingLevel} /> },
  { name: 'EmptyState', level: 3, titles: ['No requests'], node: headingLevel => <EmptyState title="No requests" headingLevel={headingLevel} /> },
  { name: 'Timeline', level: 3, titles: ['Received', 'Approved'], node: headingLevel => <Timeline label="History" headingLevel={headingLevel} items={[{ id: 'a', title: 'Received' }, { id: 'b', title: 'Approved' }]} /> },
  { name: 'ServiceCard', level: 3, titles: ['Permit'], node: headingLevel => <ServiceCard title="Permit" headingLevel={headingLevel} /> },
  { name: 'ServiceDetails', level: 2, titles: ['Permit'], nested: ['Requirements'], node: headingLevel => <ServiceDetails title="Permit" requirements={['A photo']} requirementsLabel="Requirements" headingLevel={headingLevel} /> },
  { name: 'ContentNavigation', level: 2, titles: ['On this page'], node: headingLevel => <ContentNavigation label="On this page" items={[{ id: 'a', label: 'A' }]} headingLevel={headingLevel} /> },
  { name: 'PortalHeader', level: 2, titles: ['People'], node: headingLevel => <PortalHeader brand="Portal" navigationLabel="Main" menuLabel="Menu" links={branch} headingLevel={headingLevel} /> },
  { name: 'PortalFooter', level: 2, titles: ['About'], node: headingLevel => <PortalFooter externalLabel="new window" groups={[{ title: 'About', links: [{ label: 'Us', href: '/us' }] }]} headingLevel={headingLevel} /> },
  { name: 'SiteVerification', level: 2, titles: ['Domain example.test', 'Connection'], node: headingLevel => <SiteVerification {...checks} headingLevel={headingLevel} /> },
  { name: 'CookieConsent', level: 2, titles: ['Cookies'], node: headingLevel => <CookieConsent title="Cookies" description="We use cookies" acceptLabel="Accept" rejectLabel="Reject" headingLevel={headingLevel} /> },
  { name: 'NotificationList', level: 2, titles: ['Notifications'], nested: ['Ready'], node: headingLevel => <NotificationList label="Notifications" emptyMessage="None" unreadLabel="Unread" items={[{ id: 'a', title: 'Ready' }]} headingLevel={headingLevel} /> },
  { name: 'Dialog', level: 2, titles: ['Edit'], node: headingLevel => <Dialog title="Edit" closeLabel="Close" headingLevel={headingLevel} /> },
  { name: 'Drawer', level: 2, titles: ['Filter'], node: headingLevel => <Drawer title="Filter" closeLabel="Close" headingLevel={headingLevel} /> },
  { name: 'NavigationDrawer', level: 2, titles: ['Menu'], node: headingLevel => <NavigationDrawer title="Menu" closeLabel="Close" navigationLabel="Main" items={[]} headingLevel={headingLevel} /> },
  { name: 'Calendar', level: 3, titles: ['October 2026'], node: headingLevel => <Calendar label="Date" {...month} defaultValue="2026-10-20" headingLevel={headingLevel} /> },
  { name: 'DatePicker', level: 2, titles: ['Choose a date'], nested: ['October 2026'], node: headingLevel => <DatePicker label="Date" {...picker} defaultValue="2026-10-20" headingLevel={headingLevel} /> },
  { name: 'SummaryCard', level: 3, titles: ['Applicant'], node: headingLevel => <SummaryCard title="Applicant" headingLevel={headingLevel} /> },
  { name: 'ConfirmationPanel', level: 1, titles: ['Request sent'], node: headingLevel => <ConfirmationPanel title="Request sent" headingLevel={headingLevel} /> },
  { name: 'ResultsView', level: 2, titles: ['Requests'], nested: ['No requests'], node: headingLevel => <ResultsView title="Requests" resultsMessage="0 requests" loadingMessage="Loading" errorMessage="Failed" status="empty" emptyTitle="No requests" headingLevel={headingLevel} /> },
];
const outline = () => Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6'), heading => `${heading.localName} ${heading.textContent}`);
const expected = (level: number, titles: readonly string[], nested: readonly string[] = []) => [...titles.map(title => `h${level} ${title}`), ...nested.map(title => `h${Math.min(6, level + 1)} ${title}`)];

describe('headingLevel', () => {
  for (const { name, level, titles, nested, node } of printed) it(`[HEADING-03] ${name}: level ${level} by default, 1 to 6 on request, inner headings one level below and never above 6`, async () => {
    await render(node()); expect(outline()).toEqual(expected(level, titles, nested));
    for (const next of [1, 2, 3, 4, 5, 6] as const) { await render(node(next)); expect(outline()).toEqual(expected(next, titles, nested)); }
    for (const [value, used] of [[9, 6], [0, 1], [NaN, level]] as const) { await render(node(value as HeadingLevel)); expect(outline(), String(value)).toEqual(expected(used, titles, nested)); }
  });
  it('[HEADING-04] the server prints the same levels as the first client render', async () => {
    const node = <>{printed.map(({ name, node }) => <section key={name}>{node(5)}</section>)}</>;
    const html = renderToString(node); await act(async () => root.unmount());
    const recovered = vi.fn(); const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    container.innerHTML = html; const server = outline();
    await act(async () => { root = hydrateRoot(container, node, { onRecoverableError: recovered }); });
    expect(recovered).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); error.mockRestore();
    expect(server).toEqual(printed.flatMap(({ titles, nested }) => expected(5, titles, nested))); expect(outline()).toEqual(server);
  });
});

describe('PageHeader', () => {
  it('[PAGE-HEADER-03] the content follows the row of the title and the actions, which stay in their own region', async () => {
    await render(<PageHeader title="Services" actions={<button>New</button>}><nav>Tabs</nav></PageHeader>);
    const header = q('header.hw-page-header'); const main = header.querySelector('.hw-page-header-main')!;
    expect(main.nextElementSibling).toBe(header.querySelector('nav')); expect(main.querySelector('nav')).toBeNull();
    expect(main.querySelector('.hw-page-header-actions > button')!.textContent).toBe('New'); expect(header.querySelectorAll('button')).toHaveLength(1);
  });
  it('[PAGE-HEADER-04] meta stands between the title and the description, and an empty region is not in the page', async () => {
    await render(<PageHeader title="Services" meta={<span>Open</span>} description="All of them" actions={<button>New</button>} />);
    expect(Array.from(q('.hw-page-header-main').children, part => part.className)).toEqual(['', 'hw-page-header-actions']);
    expect(Array.from(q('.hw-page-header-main > div').children, part => part.className || part.localName)).toEqual(['hw-page-header-title', 'hw-page-header-meta', 'p']);
    await render(<PageHeader title="Services" meta={null} actions={false} description="" />);
    expect(q('.hw-page-header').querySelectorAll('div, p')).toHaveLength(2);
  });
  it('[PAGE-HEADER-05] focus() of the ref, which stays the header, goes to the title', async () => {
    const header = createRef<HTMLElement>(); await render(<PageHeader ref={header} id="page" title="Services" />);
    const title = q('h1.hw-page-header-title'); expect([title.id, title.tabIndex]).toEqual(['page-title', -1]); expect(document.activeElement).toBe(document.body);
    expect(header.current!.localName).toBe('header'); await act(async () => header.current!.focus()); expect(document.activeElement).toBe(title);
    await render(<><PageHeader title="One" /><PageHeader title="Two" /></>); const ids = Array.from(container.querySelectorAll('h1'), heading => heading.id); expect(ids.every(Boolean)).toBe(true); expect(new Set(ids).size).toBe(2);
  });
  it('[PAGE-HEADER-06] narrowLayout is written only when it stacks the actions', async () => {
    const written = () => q('.hw-page-header').getAttribute('data-narrow-layout');
    await render(<PageHeader title="Services" />); expect(written()).toBeNull(); await render(<PageHeader title="Services" narrowLayout="wrap" />); expect(written()).toBeNull(); await render(<PageHeader title="Services" narrowLayout="stack" />); expect(written()).toBe('stack');
  });
  it('[PAGE-HEADER-07] a missing title is reported once and prints no empty heading', async () => {
    await render(<><PageHeader title={undefined as unknown as string} /><PageHeader title="" /></>);
    expect(container.querySelector('h1')).toBeNull(); expect(warnings().filter(message => message.includes('PageHeader requires "title"'))).toHaveLength(1);
  });
});

describe('PortalLayout', () => {
  const layout: PortalLayoutProps = {
    brand: 'Portal', brandLabel: 'Portal home', skipLabel: 'Skip to content', menuLabel: 'Menu', navigationLabel: 'Main', mainId: 'content',
    headerProps: { homeHref: '/en', links: branch, headingLevel: 3 },
    secondaryNavigation: [{ label: 'Overview', href: '/overview', icon: 'home-06', current: true }], secondaryLabel: 'Section',
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Services' }], breadcrumbLabel: 'Path',
    footerProps: { externalLabel: 'new window', copyright: '2026', description: 'A portal', links: [{ label: 'Contact', href: '/contact', external: true }], groups: [{ title: 'About', links: [{ label: 'Us', href: '/us' }] }], legalLinks: [{ label: 'Privacy', href: '/privacy' }], legalLinksLabel: 'Legal', headingLevel: 4 },
    footerLabel: 'Footer',
  };
  const links = (name: string) => Array.from(q(`nav[aria-label="${name}"]`).querySelectorAll('a'), link => link.getAttribute('href'));

  it('[PORTAL-LAYOUT-01] headerProps and footerProps carry the content of the header and the footer', async () => {
    await render(<PortalLayout {...layout}><h1>Services</h1></PortalLayout>);
    expect(q('.hw-portal-header .hw-portal-brand').getAttribute('href')).toBe('/en'); expect(links('Main')).toContain('/permit');
    expect(outline()).toEqual(['h3 People', 'h1 Services', 'h4 Footer', 'h4 About']);
    expect(links('Footer')).toEqual(['/contact']); expect(q('nav[aria-label="Footer"] a').textContent).toContain('new window'); expect(links('Legal')).toEqual(['/privacy']);
    expect(q('.hw-portal-footer').textContent).toContain('2026'); expect(q('.hw-portal-footer').textContent).toContain('A portal');
    expect(q('main#content h1').textContent).toBe('Services'); expect(q('a.hw-skip-link').getAttribute('href')).toBe('#content'); expect(warnings()).toEqual([]);
  });
  it('[PORTAL-LAYOUT-02] the regions of the header and the footer take elements', async () => {
    await render(<PortalLayout {...layout} headerProps={{ ...layout.headerProps, notice: <p id="notice">Notice</p>, actions: <button id="sign-in">Sign in</button> }}
      footerProps={{ externalLabel: 'new window', support: <a id="help" href="/help">Help</a>, supportLabel: 'Support', partners: <i id="partner" />, children: <p id="more">More</p> }} />);
    expect(q('.hw-portal-header').contains(q('#notice'))).toBe(true); expect(q('.hw-portal-header').contains(q('#sign-in'))).toBe(true);
    for (const id of ['help', 'partner', 'more']) expect(q('.hw-portal-footer').contains(q(`#${id}`)), id).toBe(true);
    expect(warnings()).toEqual([]);
  });
  it('[PORTAL-LAYOUT-03] secondaryLabel, breadcrumbLabel and footerLabel name their navigation; each is required only with its content', async () => {
    await render(<PortalLayout {...layout} />);
    expect(q('nav.hw-secondary-nav').getAttribute('aria-label')).toBe('Section'); expect(q('nav.hw-secondary-nav a[aria-current=page]').textContent).toBe('Overview'); expect(q('nav.hw-breadcrumb').getAttribute('aria-label')).toBe('Path');
    await render(<PortalLayout brand="Portal" skipLabel="Skip" menuLabel="Menu" navigationLabel="Main" footerProps={{ externalLabel: 'new window' }} />);
    expect(container.querySelector('.hw-secondary-nav, .hw-breadcrumb')).toBeNull(); expect(warnings()).toEqual([]);
    await render(<PortalLayout {...{ ...layout, secondaryLabel: undefined, breadcrumbLabel: undefined, footerLabel: undefined } as unknown as PortalLayoutProps} />);
    for (const name of ['secondaryLabel', 'breadcrumbLabel', 'footerLabel']) expect(warnings().filter(message => message.includes(`PortalLayout requires "${name}"`)), name).toHaveLength(1);
  });
  it('[PORTAL-LAYOUT-04] the server renders the shell that the client hydrates', async () => {
    const node = <PortalLayout {...layout}><h1>Services</h1></PortalLayout>; const html = renderToString(node); await act(async () => root.unmount());
    const recovered = vi.fn(); const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    container.innerHTML = html; await act(async () => { root = hydrateRoot(container, node, { onRecoverableError: recovered }); });
    expect(recovered).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); error.mockRestore();
    expect(links('Footer')).toEqual(['/contact']);
  });
  const parts = () => Array.from(q('.hw-portal-layout').children, child => child.classList[0]);
  it('[PORTAL-LAYOUT-05] top stands between the skip link and the header, and the header prints no second skip link', async () => {
    const top = <><aside aria-label="Site">Checked</aside><section aria-label="Notice">Closed on Friday</section></>;
    await render(<PortalLayout {...layout} top={top} />);
    expect(parts()).toEqual(['hw-skip-link', 'hw-portal-layout-top', 'hw-portal-header', 'hw-secondary-nav', 'hw-portal-layout-main', 'hw-portal-footer']);
    expect(Array.from(q('.hw-portal-layout-top').children, child => child.localName)).toEqual(['aside', 'section']); expect(q('.hw-portal-layout-top').getAttributeNames()).toEqual(['class']);
    expect(container.querySelectorAll('.hw-skip-link')).toHaveLength(1); expect(q('.hw-skip-link').textContent).toBe('Skip to content'); expect(warnings()).toEqual([]);
  });
  it('[PORTAL-LAYOUT-06] without content there is no region above the header', async () => {
    for (const top of [undefined, null, false, ''] as ReactNode[]) { await render(<PortalLayout {...layout} top={top} />); expect(parts().slice(0, 2), String(top)).toEqual(['hw-skip-link', 'hw-portal-header']); }
  });
});

describe('SiteVerification', () => {
  const rest = { label: checks.label, detailsLabel: checks.detailsLabel, httpsLabel: checks.httpsLabel, httpsDescription: checks.httpsDescription };
  it('[SITE-VERIFICATION-02] the texts about the domain are asked for only with a domain', async () => {
    await render(<SiteVerification {...rest} />); expect(container.querySelectorAll('.hw-verification-checks section')).toHaveLength(1); expect(warnings()).toEqual([]);
    await render(<SiteVerification {...{ ...rest, domain: 'example.test' } as unknown as SiteVerificationProps} />); expect(container.querySelectorAll('.hw-verification-checks section')).toHaveLength(2);
    for (const name of ['domainLabel', 'domainDescription']) expect(warnings().filter(message => message.includes(`SiteVerification requires "${name}"`) && message.includes('domain is set')), name).toHaveLength(1);
  });
});

describe('first focus of Dialog and Drawer', () => {
  for (const [name, Overlay] of [['Dialog', Dialog], ['Drawer', Drawer]] as const) {
    const texts = { title: 'Edit', closeLabel: 'Close', trigger: <button id="open">Open</button> };
    const active = () => document.activeElement?.id;

    it(`[INITIAL-FOCUS-01] ${name}: the control of the content that asks for it takes focus on every opening, without a visit to the close button`, async () => {
      await render(<><button id="before">Before</button><Overlay {...texts}><TextField id="name" label="Name" /><TextField id="email" label="Email" autoFocus /></Overlay></>);
      // A closed dialog holds nothing that can be focused; jsdom would focus it all the same.
      expect(document.activeElement).toBe(document.body);
      const trigger = q('#open');
      for (let turn = 0; turn < 2; turn++) {
        trigger.focus();
        expect((await focusPath(() => click(trigger))).map(element => element.id)).toEqual(['email']);
        await click(q('dialog header button')); expect(active()).toBe('open');
      }
      expect(q('#email').hasAttribute('autofocus')).toBe(false); expect(Object.hasOwn(q('#email'), 'focus')).toBe(false);
    });
    it(`[INITIAL-FOCUS-02] ${name}: content that mounts with the opening can ask for the first focus`, async () => {
      function Page() { const [open, setOpen] = useState(false); return <><button id="show" onClick={() => setOpen(true)}>Show</button><Overlay {...texts} trigger={undefined} open={open} onOpenChange={setOpen}>{open && <input id="late" aria-label="Late" autoFocus />}</Overlay></>; }
      await render(<Page />); q('#show').focus();
      expect((await focusPath(() => click(q('#show')))).map(element => element.id)).toEqual(['late']);
    });
    it(`[INITIAL-FOCUS-03] ${name}: without a request the browser takes the first control, and closing returns focus to the opener`, async () => {
      await render(<Overlay {...texts}><input id="name" aria-label="Name" /></Overlay>);
      q('#open').focus(); await click(q('#open')); expect(document.activeElement).toBe(q('dialog header button'));
      await click(q('dialog header button')); expect(active()).toBe('open');
    });
    it(`[INITIAL-FOCUS-04] ${name}: initialFocus names the element, also one that is not a control, and wins over autoFocus`, async () => {
      const target = createRef<HTMLParagraphElement>();
      await render(<Overlay {...texts} initialFocus={target}><p id="terms" tabIndex={-1} ref={target}>Terms</p><input id="name" aria-label="Name" autoFocus /></Overlay>);
      q('#open').focus(); expect((await focusPath(() => click(q('#open')))).map(element => element.id)).toEqual(['terms']);
    });
    it(`[INITIAL-FOCUS-05] ${name}: an empty ref and one outside the dialog change nothing`, async () => {
      const empty = createRef<HTMLElement>(); const outside = createRef<HTMLButtonElement>();
      await render(<><button id="outside" ref={outside}>Outside</button><Overlay {...texts} initialFocus={empty}><input id="name" aria-label="Name" autoFocus /></Overlay></>);
      q('#open').focus(); await click(q('#open')); expect(active()).toBe('name'); await click(q('dialog header button'));
      await render(<><button id="outside" ref={outside}>Outside</button><Overlay {...texts} initialFocus={outside}><input id="name" aria-label="Name" /></Overlay></>);
      q('#open').focus(); await click(q('#open')); expect(document.activeElement).toBe(q('dialog header button'));
    });
  }
  it('[INITIAL-FOCUS-01] StrictMode and a dialog that starts open keep the request', async () => {
    await render(<StrictMode><Dialog title="Edit" closeLabel="Close" defaultOpen><input id="name" aria-label="Name" autoFocus /></Dialog></StrictMode>);
    expect(document.activeElement).toBe(q('#name'));
  });
  it('[INITIAL-FOCUS-01] a control that mounts in an open dialog takes focus by itself', async () => {
    function Steps() { const [step, setStep] = useState(1); return <Dialog title="Edit" closeLabel="Close" defaultOpen><button id="next" onClick={() => setStep(2)}>Next</button>{step === 2 && <input id="code" aria-label="Code" autoFocus />}</Dialog>; }
    await render(<Steps />); await click(q('#next')); expect(document.activeElement).toBe(q('#code'));
  });
  it('[INITIAL-FOCUS-01] the focus method of the control is its own again before effects of the application run', async () => {
    const own: boolean[] = [];
    function Field({ ref }: { ref?: Ref<HTMLInputElement> }) { useEffect(() => { own.push(Object.hasOwn(q('#name'), 'focus')); }, []); return <input id="name" aria-label="Name" autoFocus ref={ref} />; }
    await render(<Dialog title="Edit" closeLabel="Close"><Field /></Dialog>);
    expect(own).toEqual([false]);
  });
});

it('[LEGACY-01][HEADING-03][PAGE-HEADER-01][PORTAL-LAYOUT-01][PORTAL-LAYOUT-03][SITE-VERIFICATION-02] removed names are type errors', () => {
  const fixture = resolve('packages/react/fixtures/page-structure-types.tsx');
  const program = ts.createProgram([fixture], { strict: true, noEmit: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], skipLibCheck: true, isolatedModules: true });
  const diagnostics = ts.getPreEmitDiagnostics(program).map(diagnostic => `${diagnostic.file?.fileName.split('/').pop() ?? ''}:${diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1 : 0} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
  expect(diagnostics).toEqual([]);
  expect(readFileSync(fixture, 'utf8').match(/{\/\* @ts-expect-error/g)).toHaveLength(11);
}, 240_000);
