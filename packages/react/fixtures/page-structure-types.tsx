// Type fixture for react.page-structure.test.tsx. It is compiled, never run: every element marked
// with @ts-expect-error must be rejected by the compiler (an unused marker is itself an error),
// and every unmarked element must compile.
import { createRef } from 'react';
import { CookieConsent, Dialog, Drawer, EmptyState, Link, MobileTopBar, NotificationList, PageHeader, PinInput, PortalLayout, SecondaryNav, SiteVerification, Stepper, Timeline } from '../src/index.js';
import type { HeadingLevel, PortalLayoutFooterProps, PortalLayoutHeaderProps, PortalLayoutProps, StepperProps } from '../src/index.js';

const field = createRef<HTMLInputElement>();
declare const allowed: boolean;
const byId = (id: string) => { void id; };
const level: HeadingLevel = 6;
const header: PortalLayoutHeaderProps = { homeHref: '/en', links: [{ label: 'Home', href: '/en' }], actions: <button>Sign in</button>, notice: <p>Notice</p>, headingLevel: 3 };
const footer: PortalLayoutFooterProps = { externalLabel: 'new window', copyright: '2026', links: [{ label: 'About', href: '/about' }], legalLinks: [{ label: 'Privacy', href: '/privacy' }], legalLinksLabel: 'Legal' };
const stamp = { label: 'Site', detailsLabel: 'Details', httpsLabel: 'Connection', httpsDescription: 'Look for HTTPS' };
const layout = { brand: 'Portal', skipLabel: 'Skip', menuLabel: 'Menu', navigationLabel: 'Main' };
const steps: StepperProps['items'] = [{ value: 'a', label: 'A', status: 'complete' }, { value: 'b', label: 'B', status: 'current' }, { value: 'c', label: 'C', status: 'upcoming' }];

export const accepted = <>
  <PortalLayout {...layout} top={<SiteVerification {...stamp} />} headerProps={header} footerProps={footer} footerLabel="Footer" secondaryNavigation={[{ label: 'A', href: '/a', icon: 'home-06' }]} secondaryLabel="Section" breadcrumbs={[{ label: 'Home' }]} breadcrumbLabel="Path" mainId="content" />
  <SiteVerification {...stamp} domain="example.test" domainLabel="Domain" domainDescription="Compare it" />
  <PageHeader title="Services" headingLevel={2} meta={<bdi>HW-1</bdi>} actions={<button>New</button>} narrowLayout="stack">Tabs</PageHeader>
  <MobileTopBar title="Services" headingLevel={level} />
  <EmptyState title="None" headingLevel={2} />
  <Timeline label="History" items={[]} headingLevel={4} />
  <Dialog title="Edit" closeLabel="Close" initialFocus={field}><input ref={field} /></Dialog>
  <Drawer title="Edit" closeLabel="Close" initialFocus={field}><input ref={field} /></Drawer>
  <PinInput label="Code" onComplete={code => code.length} />
  <SecondaryNav label="Section" items={[{ label: 'A', href: '/a', icon: 'home-06' }]} />
  <Stepper label="Progress" items={steps} completeLabel="Complete" upcomingLabel="Upcoming" />
  <Link href="/a" variant="neutral">A</Link>
  <NotificationList label="Inbox" emptyMessage="None" unreadLabel="Unread" items={[]} headingLevel={3} onRead={allowed ? byId : undefined} getMarkReadLabel={item => String(item.title)} onDismiss={allowed ? byId : undefined} getDismissLabel={item => String(item.title)} />
  <CookieConsent title="Cookies" description="Optional" acceptLabel="Accept" rejectLabel="Reject" headingLevel={3} onPreferences={allowed ? () => {} : undefined} preferencesLabel="Settings" />
</>;

export const rejected = <>
  {/* @ts-expect-error [PAGE-HEADER-01] level was renamed headingLevel */}
  <PageHeader title="Services" level={2} />
  {/* @ts-expect-error [PAGE-HEADER-06] the actions wrap or stack */}
  <PageHeader title="Services" narrowLayout="sheet" />
  {/* @ts-expect-error [HEADING-03] a heading level is 1 to 6 */}
  <EmptyState title="None" headingLevel={7} />
  {/* @ts-expect-error [LEGACY-01] the variant subtle is called neutral */}
  <Link href="/a" variant="subtle">A</Link>
  {/* @ts-expect-error [LEGACY-01] a finished step is complete */}
  <Stepper label="Progress" items={[{ value: 'a', label: 'A', status: 'completed' }]} completeLabel="Complete" upcomingLabel="Upcoming" />
  {/* @ts-expect-error [LEGACY-01] the running step is current */}
  <Stepper label="Progress" items={[{ value: 'a', label: 'A', status: 'active' }]} completeLabel="Complete" upcomingLabel="Upcoming" />
  {/* @ts-expect-error [LEGACY-01] a secondary link has no groups */}
  <SecondaryNav label="Section" items={[{ label: 'A', href: '/a', groups: [] }]} />
  {/* @ts-expect-error [PORTAL-LAYOUT-01] the links of the header are headerProps.links */}
  <PortalLayout {...layout} footerProps={footer} footerLabel="Footer" links={[{ label: 'Home', href: '/' }]} />
  {/* @ts-expect-error [PORTAL-LAYOUT-01] the copyright is footerProps.copyright */}
  <PortalLayout {...layout} footerProps={footer} footerLabel="Footer" copyright="2026" />
  {/* @ts-expect-error [PORTAL-LAYOUT-03] footerLabel is required with links in footerProps */}
  <PortalLayout {...layout} footerProps={{ externalLabel: 'new window', links: [] }} />
  {/* @ts-expect-error [SITE-VERIFICATION-02] the texts about the domain are required with a domain */}
  <SiteVerification {...stamp} domain="example.test" />
</>;
export type Layout = PortalLayoutProps;
