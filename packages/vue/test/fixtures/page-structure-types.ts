// Type fixture for page-structure.test.ts. It is compiled, never run: every value marked with @ts-expect-error must be
// rejected by the compiler (an unused marker is itself an error), and every unmarked value must compile.
import type { DataTable, DataTableColumn, Dialog, Drawer, EmptyState, HeadingLevel, Link, MobileTopBar, PageHeader, PinInput, PortalLayout, PortalLayoutFooterProps, PortalLayoutHeaderProps, PortalNavItem, Rating, SecondaryNavItem, StepItem } from '../../src/index.js';

type Props<Component extends abstract new (...args: never) => { $props: unknown }> = InstanceType<Component>['$props'];
const layout = { brand: 'Portal', skipLabel: 'Skip', menuLabel: 'Menu', navigationLabel: 'Main' };
const link: PortalNavItem = { label: 'Services', href: '/services', groups: [{ label: 'People', links: [{ label: 'Permit', href: '/permit' }] }] };
const headerProps: PortalLayoutHeaderProps = { homeHref: '/en', links: [link], navigationId: 'main-links', defaultOpen: true, 'onUpdate:open': open => { void open; }, headingLevel: 3 };
const footerProps: PortalLayoutFooterProps = { externalLabel: 'new window', copyright: '2026', links: [{ label: 'About', href: '/about', external: true }], legalLinks: [{ label: 'Privacy', href: '/privacy' }], legalLinksLabel: 'Legal' };
const level: HeadingLevel = 6;
const column: DataTableColumn = { key: 'name', label: 'Name' };

export const accepted = {
  layout: { ...layout, headerProps, footerProps, footerLabel: 'Footer', secondaryNavigation: [{ label: 'A', href: '/a', icon: 'home-06' }], secondaryLabel: 'Section', breadcrumbs: [{ label: 'Home' }], breadcrumbLabel: 'Path', mainId: 'content' } satisfies Props<typeof PortalLayout>,
  header: { title: 'Services', headingLevel: 2 } satisfies Props<typeof PageHeader>,
  bar: { title: 'Services', headingLevel: level } satisfies Props<typeof MobileTopBar>,
  dialog: { title: 'Edit', closeLabel: 'Close', description: 'About', headingLevel: 3 } satisfies Props<typeof Dialog>,
  drawer: { title: 'Edit', closeLabel: 'Close', description: 'About', headingLevel: 3 } satisfies Props<typeof Drawer>,
  pin: { label: 'Code', onComplete: (code: string) => { void code; } } satisfies Props<typeof PinInput>,
  rating: { label: 'Rate', getRatingLabel: (value: number) => `${value}`, max: 10 } satisfies Props<typeof Rating>,
  table: { caption: 'Rows', emptyMessage: 'None', locale: 'en', rows: [], columns: [column] } satisfies Props<typeof DataTable>,
  steps: [{ value: 'a', label: 'A', status: 'complete' }, { value: 'b', label: 'B', status: 'current' }, { value: 'c', label: 'C', status: 'upcoming' }] satisfies StepItem[],
  link: { href: '/a', variant: 'neutral' } satisfies Props<typeof Link>,
};
export const rejected = {
  // @ts-expect-error [PAGE-HEADER-01] level was renamed headingLevel
  header: { title: 'Services', level: 2 } satisfies Props<typeof PageHeader>,
  // @ts-expect-error [HEADING-03] a heading level is 1 to 6
  empty: { title: 'None', headingLevel: 7 } satisfies Props<typeof EmptyState>,
  // @ts-expect-error [PORTAL-LAYOUT-01] the links of the header are headerProps.links
  links: { ...layout, footerProps, links: [link] } satisfies Props<typeof PortalLayout>,
  // @ts-expect-error [PORTAL-LAYOUT-01] the links of the footer are footerProps.links
  footerLinks: { ...layout, footerProps, footerLinks: [link] } satisfies Props<typeof PortalLayout>,
  // @ts-expect-error [PORTAL-LAYOUT-01] the copyright is footerProps.copyright
  copyright: { ...layout, footerProps, copyright: '2026' } satisfies Props<typeof PortalLayout>,
  // @ts-expect-error [PORTAL-LAYOUT-01] the home address is headerProps.homeHref
  homeHref: { ...layout, footerProps, homeHref: '/en' } satisfies Props<typeof PortalLayout>,
  // @ts-expect-error [PORTAL-LAYOUT-01] the external text of the footer is required
  externalLabel: { ...layout, footerProps: {} } satisfies Props<typeof PortalLayout>,
  // @ts-expect-error [LEGACY-01] a rating starts at 0 and has whole steps
  rating: { label: 'Rate', getRatingLabel: (value: number) => `${value}`, min: 1, step: 0.5 } satisfies Props<typeof Rating>,
  // @ts-expect-error [LEGACY-01] a secondary link has no groups
  secondary: { label: 'A', href: '/a', groups: [] } satisfies SecondaryNavItem,
  // @ts-expect-error [LEGACY-01] the variant subtle is called neutral
  link: { href: '/a', variant: 'subtle' } satisfies Props<typeof Link>,
  // @ts-expect-error [LEGACY-01] a finished step is complete
  completed: { value: 'a', label: 'A', status: 'completed' } satisfies StepItem,
  // @ts-expect-error [LEGACY-01] the running step is current
  active: { value: 'a', label: 'A', status: 'active' } satisfies StepItem,
};
