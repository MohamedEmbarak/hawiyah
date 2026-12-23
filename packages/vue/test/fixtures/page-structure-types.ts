// Type fixture for page-structure.test.ts. It is compiled, never run: every value marked with @ts-expect-error must be
// rejected by the compiler (an unused marker is itself an error), and every unmarked value must compile.
import type { CalendarSystem, Combobox, DataTable, DataTableColumn, Dialog, Direction, Drawer, EmptyState, FileUploadItem, FileUploadList, HeadingLevel, Link, MobileTopBar, NumberField, Option, Orientation, PageHeader, PasswordField, PinInput, PortalLayout, PortalLayoutFooterProps, PortalLayoutHeaderProps, PortalNavItem, Radio, Rating, SearchField, SecondaryNavItem, Select, SiteVerification, StepItem, Switch, Textarea, TextField } from '../../src/index.js';

type Props<Component extends abstract new (...args: never) => { $props: unknown }> = InstanceType<Component>['$props'];
const layout = { brand: 'Portal', skipLabel: 'Skip', menuLabel: 'Menu', navigationLabel: 'Main' };
const link: PortalNavItem = { label: 'Services', href: '/services', groups: [{ label: 'People', links: [{ label: 'Permit', href: '/permit' }] }] };
const headerProps: PortalLayoutHeaderProps = { homeHref: '/en', links: [link], navigationId: 'main-links', defaultOpen: true, 'onUpdate:open': open => { void open; }, headingLevel: 3 };
const footerProps: PortalLayoutFooterProps = { externalLabel: 'new window', copyright: '2026', links: [{ label: 'About', href: '/about', external: true }], legalLinks: [{ label: 'Privacy', href: '/privacy' }], legalLinksLabel: 'Legal' };
const level: HeadingLevel = 6;
const column: DataTableColumn = { key: 'name', label: 'Name' };
const options: Option[] = [{ value: 'a', label: 'A' }];
const uploads: FileUploadItem[] = [{ id: 'a', name: 'a.pdf', size: '2 KB', href: '/a.pdf', status: 'error', message: 'Too large', removable: false }];
export const shared: { direction: Direction; orientation: Orientation; calendar: CalendarSystem } = { direction: 'rtl', orientation: 'vertical', calendar: 'islamic-umalqura' };

export const accepted = {
  layout: { ...layout, headerProps, footerProps, footerLabel: 'Footer', secondaryNavigation: [{ label: 'A', href: '/a', icon: 'home-06' }], secondaryLabel: 'Section', breadcrumbs: [{ label: 'Home' }], breadcrumbLabel: 'Path', mainId: 'content' } satisfies Props<typeof PortalLayout>,
  verification: { label: 'Site', detailsLabel: 'Details', httpsLabel: 'Connection', httpsDescription: 'Look for HTTPS' } satisfies Props<typeof SiteVerification>,
  header: { title: 'Services', headingLevel: 2, narrowLayout: 'stack' } satisfies Props<typeof PageHeader>,
  bar: { title: 'Services', headingLevel: level } satisfies Props<typeof MobileTopBar>,
  dialog: { title: 'Edit', closeLabel: 'Close', description: 'About', headingLevel: 3 } satisfies Props<typeof Dialog>,
  drawer: { title: 'Edit', closeLabel: 'Close', description: 'About', headingLevel: 3 } satisfies Props<typeof Drawer>,
  pin: { label: 'Code', onComplete: (code: string) => { void code; } } satisfies Props<typeof PinInput>,
  rating: { label: 'Rate', getRatingLabel: (value: number) => `${value}`, max: 10 } satisfies Props<typeof Rating>,
  table: { caption: 'Rows', emptyMessage: 'None', locale: 'en', rows: [], columns: [column] } satisfies Props<typeof DataTable>,
  steps: [{ value: 'a', label: 'A', status: 'complete' }, { value: 'b', label: 'B', status: 'current' }, { value: 'c', label: 'C', status: 'upcoming' }] satisfies StepItem[],
  link: { href: '/a', variant: 'neutral' } satisfies Props<typeof Link>,
  number: { label: 'Seats', modelValue: null, defaultValue: 3, 'onUpdate:modelValue': (value: number | null) => { void value; }, incrementLabel: 'More', decrementLabel: 'Fewer', min: 1, size: 'sm', variant: 'filled' } satisfies Props<typeof NumberField>,
  text: { label: 'Name', size: 'lg', variant: 'filled' } satisfies Props<typeof TextField>,
  area: { label: 'Notes', size: 'sm', variant: 'outline' } satisfies Props<typeof Textarea>,
  select: { label: 'City', size: 'lg', variant: 'filled' } satisfies Props<typeof Select>,
  password: { label: 'Password', showLabel: 'Show', hideLabel: 'Hide', size: 'sm', variant: 'filled' } satisfies Props<typeof PasswordField>,
  search: { label: 'Search', searchLabel: 'Search', clearLabel: 'Clear', size: 'lg', variant: 'filled' } satisfies Props<typeof SearchField>,
  combobox: { label: 'City', options, emptyMessage: 'None', getResultsMessage: (count: number) => `${count}`, size: 'sm', variant: 'filled' } satisfies Props<typeof Combobox>,
  files: { label: 'Documents', files: uploads, errorLabel: 'Failed', onRemove: (id: string) => { void id; }, removeLabel: 'Remove', getRemoveLabel: (name: string) => name, onRetry: (id: string) => { void id; }, retryLabel: 'Try again', getRetryLabel: (name: string) => name } satisfies Props<typeof FileUploadList>,
};
export const provided = {
  // [vue-provider-types] the provider can hold these texts, so the types do not ask for them at the component.
  layout: { brand: 'Portal', navigationLabel: 'Main', footerProps: {} } satisfies Props<typeof PortalLayout>,
  dialog: { title: 'Edit' } satisfies Props<typeof Dialog>,
  table: { caption: 'Rows', emptyMessage: 'None', rows: [], columns: [column] } satisfies Props<typeof DataTable>,
  // A text with a value is a function, or a string with names in braces.
  rating: { label: 'Rate', getRatingLabel: '{value} of {max}' } satisfies Props<typeof Rating>,
};
export const rejected = {
  // @ts-expect-error [PAGE-HEADER-01] level was renamed headingLevel
  header: { title: 'Services', level: 2 } satisfies Props<typeof PageHeader>,
  // @ts-expect-error [PAGE-HEADER-06] the actions wrap or stack
  narrow: { title: 'Services', narrowLayout: 'sheet' } satisfies Props<typeof PageHeader>,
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
  // @ts-expect-error [nf-type] the empty value is null
  number: { label: 'Seats', modelValue: '' } satisfies Props<typeof NumberField>,
  // @ts-expect-error [field-size] the native size attribute is not offered
  text: { label: 'Name', size: 4 } satisfies Props<typeof TextField>,
  // @ts-expect-error [field-size] the native size attribute is not offered
  select: { label: 'City', size: 4 } satisfies Props<typeof Select>,
  // @ts-expect-error [SURFACE-09] only a Select has options
  textOptions: { label: 'Name', options } satisfies Props<typeof TextField>,
  // @ts-expect-error [SURFACE-09] only a Select has options
  areaOptions: { label: 'Notes', options } satisfies Props<typeof Textarea>,
  // @ts-expect-error [SURFACE-09] only a Checkbox has a mixed state
  mixedRadio: { label: 'A', indeterminate: true } satisfies Props<typeof Radio>,
  // @ts-expect-error [SURFACE-09] only a Checkbox has a mixed state
  mixedSwitch: { label: 'A', indeterminate: true } satisfies Props<typeof Switch>,
  // @ts-expect-error [SURFACE-09] the root of a page header is always a header element
  tag: { title: 'Services', as: 'div' } satisfies Props<typeof PageHeader>,
  // @ts-expect-error [ful-type] items was renamed files
  items: { label: 'Documents', files: [], items: [] } satisfies Props<typeof FileUploadList>,
  // @ts-expect-error [ful-type] each text is a prop of its own
  labels: { label: 'Documents', files: [], labels: { remove: 'Remove' } } satisfies Props<typeof FileUploadList>,
  // @ts-expect-error [ful-type] a remove button exists while the event has a listener
  removable: { label: 'Documents', files: [], removable: true } satisfies Props<typeof FileUploadList>,
};
