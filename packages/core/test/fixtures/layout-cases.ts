import type { AppShellSticky, LayoutElement, LayoutItemProps, LayoutOwnProps, LayoutProps } from '../../src/index.js';

/** What a layout writes on its element, the same in React, Vue and Angular: class, role, name and data attributes, and in
 * `style` the custom properties alone. `attributes` are those of the application. In Angular a layout with `as`, and a
 * Section always, is an attribute on that element. */
export interface LayoutCase {
  layout: 'Container' | 'Stack' | 'Inline' | 'Grid' | 'GridItem' | 'Columns' | 'Sidebar' | 'Center' | 'Spacer' | 'AspectRatio' | 'Section';
  props: LayoutProps & LayoutOwnProps & Omit<LayoutItemProps, keyof LayoutProps> & { as?: LayoutElement; label?: string };
  attributes?: Record<string, string>;
  written: Record<string, string>;
}
const space = (step: number) => `var(--hw-space-${step}, ${step / 4}rem)`;
const columns = 'var(--hw-layout-grid-columns)';
export const layoutCases: readonly LayoutCase[] = [
  { layout: 'Container', props: {}, written: { class: 'hw-container' } },
  { layout: 'Container', props: { size: 'narrow', padding: 4, as: 'main' }, attributes: { class: 'page', id: 'page' }, written: { class: 'hw-container page', id: 'page', 'data-size': 'narrow', style: `--hw-layout-padding: ${space(4)}` } },
  { layout: 'Container', props: { size: 'fluid', maxWidth: '60rem' }, written: { class: 'hw-container', 'data-size': 'fluid', style: '--hw-layout-max-width: 60rem' } },
  { layout: 'Container', props: { size: 'default' }, written: { class: 'hw-container' } },
  { layout: 'Stack', props: { direction: { base: 'column', md: 'row' }, dividers: true, hideBelow: 'md' }, written: { class: 'hw-stack', 'data-dividers': 'true', 'data-hw-hide-below': 'md', style: '--hw-layout-direction: column; --hw-layout-direction-md: row; --hw-layout-row: 0; --hw-layout-row-md: 1' } },
  { layout: 'Stack', props: { align: { base: 'start', sm: 'end' }, justify: { md: 'between' }, wrap: { base: false, lg: true } }, written: { class: 'hw-stack', style: '--hw-layout-align: start; --hw-layout-align-sm: end; --hw-layout-justify-md: space-between; --hw-layout-wrap: nowrap; --hw-layout-wrap-lg: wrap' } },
  { layout: 'Stack', props: { as: 'ul', gap: 2 }, written: { class: 'hw-stack', role: 'list', style: `--hw-layout-gap: ${space(2)}` } },
  { layout: 'Stack', props: { as: 'nav' }, attributes: { 'aria-label': 'Parts' }, written: { class: 'hw-stack', 'aria-label': 'Parts' } },
  { layout: 'Inline', props: { gap: 4, rowGap: 2, columnGap: { md: 6 }, dividers: false, hideFrom: 'lg' }, written: { class: 'hw-inline', 'data-hw-hide-from': 'lg', style: `--hw-layout-column-gap-md: ${space(6)}; --hw-layout-gap: ${space(4)}; --hw-layout-row-gap: ${space(2)}` } },
  { layout: 'Grid', props: { columns: { base: 1, md: 3 }, paddingBlock: 4, paddingInline: { base: 2, lg: '3rem' }, queryContainer: true }, written: { class: 'hw-grid', 'data-hw-query-container': '', style: `--hw-layout-columns: 1; --hw-layout-columns-md: 3; --hw-layout-padding-block: ${space(4)}; --hw-layout-padding-inline: ${space(2)}; --hw-layout-padding-inline-lg: 3rem` } },
  { layout: 'Grid', props: { as: 'ol', minItemWidth: '12rem' }, attributes: { role: 'presentation' }, written: { class: 'hw-grid', role: 'presentation', style: '--hw-layout-columns: auto-fit; --hw-layout-min-item: 12rem' } },
  { layout: 'GridItem', props: {}, written: { class: 'hw-grid-item' } },
  { layout: 'GridItem', props: { span: { base: 1, sm: 2, lg: 'full' } }, written: { class: 'hw-grid-item', style: `--hw-item-column: auto / span min(1, ${columns}); --hw-item-column-lg: 1 / -1; --hw-item-column-sm: auto / span min(2, ${columns})` } },
  { layout: 'GridItem', props: { as: 'section', start: 2, hideBelow: 'sm', queryContainer: true }, attributes: { 'aria-label': 'Cell' }, written: { class: 'hw-grid-item', 'aria-label': 'Cell', 'data-hw-hide-below': 'sm', 'data-hw-query-container': '', style: `--hw-item-column: min(2, ${columns}) / span min(1, ${columns} - min(2, ${columns}) + 1)` } },
  { layout: 'Columns', props: { columns: 2 }, written: { class: 'hw-columns', style: '--hw-layout-columns: 2' } },
  { layout: 'Columns', props: { template: 'equal', sticky: false }, written: { class: 'hw-columns' } },
  { layout: 'Columns', props: { template: 'main-aside', sticky: true, collapseAt: 'md' }, written: { class: 'hw-columns', 'data-template': 'main-aside', 'data-sticky': 'true', 'data-collapse-at': 'md' } },
  { layout: 'Sidebar', props: {}, written: { class: 'hw-sidebar' } },
  { layout: 'Sidebar', props: { side: 'end', collapseAt: 'lg', sidebarWidth: '20rem' }, written: { class: 'hw-sidebar', 'data-side': 'end', 'data-collapse-at': 'lg', style: '--hw-layout-sidebar-width: 20rem' } },
  { layout: 'Center', props: { maxWidth: '40rem' }, written: { class: 'hw-center', style: '--hw-layout-max-width: 40rem' } },
  { layout: 'Spacer', props: { gap: 8 }, written: { class: 'hw-spacer', 'aria-hidden': 'true', style: `--hw-layout-gap: ${space(8)}` } },
  { layout: 'AspectRatio', props: {}, written: { class: 'hw-aspect-ratio' } },
  { layout: 'AspectRatio', props: { ratio: 1.5, fit: 'contain' }, written: { class: 'hw-aspect-ratio', 'data-fit': 'contain', style: '--hw-layout-ratio: 1.5' } },
  { layout: 'Section', props: { tone: 'default' }, written: { class: 'hw-section' } },
  { layout: 'Section', props: { label: 'Summary', tone: 'muted' }, written: { class: 'hw-section', 'aria-label': 'Summary', 'data-tone': 'muted' } },
  // The name and the attributes that the application writes itself: the name wins, and a prop that is not used takes nothing away.
  { layout: 'Section', props: { label: 'Summary' }, attributes: { 'aria-label': 'Overview' }, written: { class: 'hw-section', 'aria-label': 'Overview' } },
  { layout: 'Container', props: {}, attributes: { 'data-size': 'narrow', 'data-hw-hide-below': 'lg' }, written: { class: 'hw-container', 'data-size': 'narrow', 'data-hw-hide-below': 'lg' } },
  { layout: 'Container', props: { size: 'fluid' }, attributes: { 'data-size': 'narrow' }, written: { class: 'hw-container', 'data-size': 'fluid' } },
];

/** The attributes of every layout in the markup of a server: the properties of `style` in the order of their names, without an
 * empty `style`, which Vue writes, and without what Angular needs for itself. */
export function layoutAttributes(html: string): Array<Record<string, string>> {
  const properties = (style: string) => style.split(';').filter(part => part.trim()).map(part => { const [name, ...value] = part.split(':'); return [name!.trim(), value.join(':').trim()] as const; })
    .sort(([one], [other]) => one < other ? -1 : 1).map(pair => pair.join(': ')).join('; ');
  return [...html.matchAll(/<[a-z][\w-]*((?:\s+[^\s=>]+(?:="[^"]*")?)+)\s*>/g)].map(([, attributes]) => Object.fromEntries([...attributes!.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)]
    .map(([, name, value = '']) => [name!, name === 'style' ? properties(value) : value] as const).filter(([name, value]) => !/^(?:hw[a-z]+|_?ng.*)$/.test(name) && !(name === 'style' && !value))))
    .filter(({ class: name }) => /^hw-/.test(name ?? ''));
}

/** What a shell writes for its props, the same in React, Vue and Angular: its own attributes, and its parts in the order of
 * the document, a side area with its name. Each region of `regions` holds its own word. */
export interface ShellCase {
  props: Pick<LayoutOwnProps, 'side' | 'sidebarWidth' | 'asideWidth'> & { sidebarLabel?: string; asideLabel?: string; sticky?: AppShellSticky };
  regions: readonly ('header' | 'sidebar' | 'aside' | 'footer')[];
  written: Record<string, string>;
  parts: readonly string[];
}
export const shellCases: readonly ShellCase[] = [
  { props: {}, regions: [], written: { class: 'hw-app-shell' }, parts: ['main'] },
  { props: { side: 'start', sticky: 'none' }, regions: ['sidebar'], written: { class: 'hw-app-shell', 'data-side': 'start' }, parts: ['sidebar', 'main'] },
  { props: { side: 'end', sticky: 'header', sidebarLabel: 'Sections' }, regions: ['header', 'sidebar', 'footer'], written: { class: 'hw-app-shell', 'data-side': 'end', 'data-sticky': 'header' }, parts: ['header', 'sidebar Sections', 'main', 'footer'] },
  { props: { asideLabel: 'Help', asideWidth: '12rem', sticky: 'sidebar' }, regions: ['aside'], written: { class: 'hw-app-shell', 'data-sticky': 'sidebar', style: '--hw-layout-aside-width: 12rem' }, parts: ['main', 'aside Help'] },
  { props: { sidebarLabel: 'Sections', sidebarWidth: '16rem', asideLabel: 'Help', asideWidth: '12rem', sticky: 'all' }, regions: ['header', 'sidebar', 'aside', 'footer'], written: { class: 'hw-app-shell', 'data-sticky': 'all', style: '--hw-layout-aside-width: 12rem; --hw-layout-sidebar-width: 16rem' }, parts: ['header', 'sidebar Sections', 'main', 'aside Help', 'footer'] },
];
/** The parts of a shell in its markup. Angular renders every region, and the stylesheet hides an empty one. */
export const shellParts = (html: string): string[] => layoutAttributes(html.replace(/<!--.*?-->/g, '').replace(/<(div|aside)\b[^>]*><\/\1>/g, ''))
  .flatMap(({ class: name, 'aria-label': label }) => { const part = /^hw-app-shell-(?!body$)(\w+)$/.exec(name!)?.[1]; return part ? [label ? `${part} ${label}` : part] : []; });
