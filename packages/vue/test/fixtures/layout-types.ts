// Type fixture for layout.test.ts. It is compiled, never run: every value marked with @ts-expect-error must be rejected by
// the compiler (an unused marker is itself an error), and every unmarked value must compile.
import type { AspectRatio, Center, Columns, Container, Grid, GridItem, Inline, LayoutElement, LayoutItemProps, LayoutProps, Section, Sidebar, Spacer, Stack } from '../../src/index.js';

type Props<Component extends abstract new (...args: never) => { $props: unknown }> = InstanceType<Component>['$props'];
export const element: LayoutElement = 'dl', shared: LayoutProps = { rowGap: { md: 6 }, hideBelow: 'md' }, item: LayoutItemProps = { span: 'full' };

export const accepted = {
  stack: { gap: 4, rowGap: { md: 6 }, direction: { base: 'column', md: 'row' }, align: { base: 'stretch', lg: 'center' }, justify: { md: 'between' }, wrap: { base: false, md: true }, id: 'a', 'aria-label': 'Parts' } satisfies Props<typeof Stack>,
  form: { as: 'form', action: '/requests', novalidate: true, onSubmit: (event: Event) => { void event; } } satisfies Props<typeof Stack>,
  list: { as: 'ul', columns: { base: 1, md: 2 }, hideBelow: 'md', queryContainer: true } satisfies Props<typeof Grid>,
  group: { as: 'fieldset', disabled: true, dividers: true } satisfies Props<typeof Inline>,
  page: { as: 'main', size: 'narrow', paddingBlock: 4, paddingInline: { base: 2, lg: '3rem' } } satisfies Props<typeof Container>,
  item: { span: { base: 'full', md: 2 }, start: { md: 3 }, hideFrom: 'lg', as: 'section', role: 'group' } satisfies Props<typeof GridItem>,
  columns: { template: 'main-aside', sticky: true, collapseAt: 'md' } satisfies Props<typeof Columns>,
  sidebar: { side: 'end', collapseAt: 'lg', sidebarWidth: '20rem' } satisfies Props<typeof Sidebar>,
  picture: { ratio: 2, fit: 'contain' } satisfies Props<typeof AspectRatio>,
  section: { label: 'Summary', tone: 'brand', onClick: () => {} } satisfies Props<typeof Section>,
  center: { maxWidth: '40rem' } satisfies Props<typeof Center>,
  space: { gap: 8 } satisfies Props<typeof Spacer>,
};
export const rejected = {
  // @ts-expect-error An inline element is no layout.
  inline: { as: 'span' } satisfies Props<typeof Stack>,
  // @ts-expect-error The order on the page is the order of the document.
  reverse: { direction: 'row-reverse' } satisfies Props<typeof Stack>,
  // @ts-expect-error Only a Stack and an Inline have lines between their children.
  lines: { dividers: true } satisfies Props<typeof Grid>,
  // @ts-expect-error The sizes have names.
  size: { size: 'wide' } satisfies Props<typeof Container>,
  // @ts-expect-error A cell has no columns of its own: a grid stands inside it.
  cell: { columns: 2 } satisfies Props<typeof GridItem>,
  // @ts-expect-error A free space is no landmark.
  landmark: { as: 'nav' } satisfies Props<typeof Spacer>,
  // @ts-expect-error The widths of the steps have names.
  step: { hideBelow: '768px' } satisfies Props<typeof Stack>,
};
