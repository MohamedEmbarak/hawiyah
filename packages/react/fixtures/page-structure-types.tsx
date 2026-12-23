// Type fixture for react.page-structure.test.tsx. It is compiled, never run: every element marked
// with @ts-expect-error must be rejected by the compiler (an unused marker is itself an error),
// and every unmarked element must compile.
import { createRef } from 'react';
import { CookieConsent, Dialog, Drawer, EmptyState, Link, MobileTopBar, NavigationDrawer, NotificationList, PageHeader, PinInput, PortalLayout, SecondaryNav, SideNavigation, SkipLink, Stepper, Timeline } from '../src/index.js';
import type { HeadingLevel, NavigationDrawerItem, PortalLayoutFooterProps, PortalLayoutHeaderProps, PortalLayoutProps, StepperProps } from '../src/index.js';

const field = createRef<HTMLInputElement>();
declare const allowed: boolean;
const byId = (id: string) => { void id; };
const level: HeadingLevel = 6;
const header: PortalLayoutHeaderProps = { homeHref: '/en', links: [{ label: 'Home', href: '/en' }], actions: <button>Sign in</button>, notice: <p>Notice</p>, headingLevel: 3 };
const footer: PortalLayoutFooterProps = { externalLabel: 'new window', copyright: '2026', links: [{ label: 'About', href: '/about' }], legalLinks: [{ label: 'Privacy', href: '/privacy' }], legalLinksLabel: 'Legal' };
const layout = { brand: 'Portal', skipLabel: 'Skip', menuLabel: 'Menu', navigationLabel: 'Main' };
const steps: StepperProps['items'] = [{ value: 'a', label: 'A', status: 'complete' }, { value: 'b', label: 'B', status: 'current' }, { value: 'c', label: 'C', status: 'upcoming' }];
// A link and a group need no type; the content and the description of an entry are nodes, its label is text.
const pages: NavigationDrawerItem[] = [
  { id: 'services', label: 'Services', icon: 'grid-view', expanded: true, children: [{ id: 'permit', label: 'Permit', content: <b>Permit</b>, description: <i>New</i>, href: '/permit', current: true, badge: '3', badgeLabel: '3 open' }] },
  { type: 'section', id: 'account', label: 'Account', children: [{ type: 'action', id: 'sign-out', label: 'Sign out', disabled: false }, { id: 'law', label: 'Law', lang: 'ar', href: '/law', external: true }] },
];

export const accepted = <>
  <PortalLayout {...layout} headerProps={header} footerProps={footer} footerLabel="Footer" secondaryNavigation={[{ label: 'A', href: '/a', icon: 'home-06' }]} secondaryLabel="Section" breadcrumbs={[{ label: 'Home' }]} breadcrumbLabel="Path" mainId="content" />
  <PageHeader title="Services" headingLevel={2} actions={<button>New</button>}>Tabs</PageHeader>
  <MobileTopBar title="Services" headingLevel={level} />
  <EmptyState title="None" headingLevel={2} />
  <Timeline label="History" items={[]} headingLevel={4} />
  <Dialog title="Edit" closeLabel="Close" initialFocus={field}><input ref={field} /></Dialog>
  <Drawer title="Edit" closeLabel="Close" initialFocus={field}><input ref={field} /></Drawer>
  <PinInput label="Code" onComplete={code => code.length} />
  <SecondaryNav label="Section" items={[{ label: 'A', href: '/a', icon: 'home-06' }]} />
  <Stepper label="Progress" items={steps} completeLabel="Complete" upcomingLabel="Upcoming" />
  <Link href="/a" variant="neutral">A</Link>
  <Link href="/a" icon="arrow-left-01" iconEnd="file-01" onColor external externalLabel="(new tab)">A</Link>
  <SkipLink targetId="search">Skip to the search</SkipLink>
  <MobileTopBar title="Services" onBack={allowed ? () => {} : undefined} backLabel="Back" showBackLabel />
  <SecondaryNav label="Section" variant="mobile" overflow="scroll" placement="bottom" externalLabel="(new tab)" items={[{ label: <b>A</b>, href: '/a', badge: '3', badgeLabel: '3 open' }, { label: 'B', href: '/b', external: true }]} />
  <SideNavigation label="Site" items={pages} expanded={['services']} onExpandedChange={ids => ids.length} exclusive onAction={byId} externalLabel="(new tab)" collapsible defaultOpen onOpenChange={open => { void open; }} surface="muted" header={<p>Unit</p>} footer={<p>Help</p>} headingLevel={3} />
  <NavigationDrawer title="Menu" navigationLabel="Main" closeLabel="Close" items={pages} defaultExpanded={['services']} onAction={allowed ? byId : undefined} surface="muted" />
  <NotificationList label="Inbox" emptyMessage="None" unreadLabel="Unread" items={[]} headingLevel={3} onRead={allowed ? byId : undefined} getMarkReadLabel={item => String(item.title)} onDismiss={allowed ? byId : undefined} getDismissLabel={item => String(item.title)} />
  <CookieConsent title="Cookies" description="Optional" acceptLabel="Accept" rejectLabel="Reject" headingLevel={3} onPreferences={allowed ? () => {} : undefined} preferencesLabel="Settings" />
</>;

export const rejected = <>
  {/* @ts-expect-error [PAGE-HEADER-01] level was renamed headingLevel */}
  <PageHeader title="Services" level={2} />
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
  {/* @ts-expect-error [nl-type] an action leads nowhere */}
  <SideNavigation label="Site" items={[{ type: 'action', id: 'a', label: 'A', href: '/a' }]} />
  {/* @ts-expect-error [nl-type] a section has entries */}
  <SideNavigation label="Site" items={[{ type: 'section', id: 'a', label: 'A' }]} />
  {/* @ts-expect-error [nl-type] the open groups are ids */}
  <SideNavigation label="Site" items={[]} expanded="a" />
  {/* @ts-expect-error [nl-type] an icon is given by its name */}
  <Link href="/a" icon={<i />}>A</Link>
  {/* @ts-expect-error [PORTAL-LAYOUT-01] the links of the header are headerProps.links */}
  <PortalLayout {...layout} footerProps={footer} footerLabel="Footer" links={[{ label: 'Home', href: '/' }]} />
  {/* @ts-expect-error [PORTAL-LAYOUT-01] the copyright is footerProps.copyright */}
  <PortalLayout {...layout} footerProps={footer} footerLabel="Footer" copyright="2026" />
  {/* @ts-expect-error [PORTAL-LAYOUT-03] footerLabel is required with links in footerProps */}
  <PortalLayout {...layout} footerProps={{ externalLabel: 'new window', links: [] }} />
</>;
export type Layout = PortalLayoutProps;
