import type { AppShellSticky } from './app-shell.js';
import { warnInDevelopment } from './text.js';

/** CSS-driven layouts. Safe to call during SSR; no DOM or viewport access. */
export type LayoutBreakpoint = 'sm' | 'md' | 'lg' | 'xl';
/** One value for every width, or a value for each step; a step that is left out keeps the value of the step below it. */
export type Responsive<T> = T | { base?: T; sm?: T; md?: T; lg?: T; xl?: T };
export type LayoutSpaceToken = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;
export type LayoutSpacing = LayoutSpaceToken | string;
export type LayoutAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type LayoutJustify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
export type LayoutDirection = 'column' | 'row';
export type LayoutSide = 'start' | 'end';
/** The elements that a layout can be: `as` of the adapters. */
export type LayoutElement = 'div' | 'section' | 'article' | 'header' | 'footer' | 'nav' | 'aside' | 'main' | 'form' | 'fieldset' | 'ul' | 'ol' | 'dl';

/** The width from which each step counts, for a media query of the application:
 * matchMedia(`(min-width: ${layoutBreakpoints.md})`). */
export const layoutBreakpoints: Readonly<Record<LayoutBreakpoint, string>> = { sm: '40rem', md: '48rem', lg: '64rem', xl: '80rem' };

/** What every layout takes, whatever it arranges. Rendered by adapters as data attributes. */
export interface LayoutSharedProps {
  /** Below this step the element is not on the page: not for the eye, not for a screen reader and not for the Tab key. */
  hideBelow?: LayoutBreakpoint;
  /** From this step on the element is not on the page. */
  hideFrom?: LayoutBreakpoint;
  /** What has steps inside this element counts the width of the element in place of the window. The element gets its own width
   * from outside, so it is no child of an Inline. */
  queryContainer?: boolean;
}

/** Shared presentation props; adapters additionally accept native HTML props. */
export interface LayoutProps extends LayoutSharedProps {
  /** Space between the children: a step of the spacing scale from 0 to 16, or a CSS length. */
  gap?: Responsive<LayoutSpacing>;
  /** Space between the rows. It wins over `gap` at its own step and at every wider one. */
  rowGap?: Responsive<LayoutSpacing>;
  /** Space between the columns. It wins over `gap` at its own step and at every wider one. */
  columnGap?: Responsive<LayoutSpacing>;
  padding?: Responsive<LayoutSpacing>;
  /** Padding above and below. It wins over `padding` at its own step and at every wider one. */
  paddingBlock?: Responsive<LayoutSpacing>;
  /** Padding at the start and the end of the line. It wins over `padding` at its own step and at every wider one. */
  paddingInline?: Responsive<LayoutSpacing>;
  /** Children of a Stack below each other or side by side. The start of a row is on the right in Arabic. There is no reverse
   * order: what is seen follows the document, which is the order of the Tab key and of a screen reader. */
  direction?: Responsive<LayoutDirection>;
  align?: Responsive<LayoutAlign>;
  justify?: Responsive<LayoutJustify>;
  wrap?: Responsive<boolean>;
  columns?: Responsive<number>;
  /** Adaptive auto-fit columns. Takes precedence over an explicit columns value. */
  minItemWidth?: string;
  /** The side of the narrow column of a Sidebar; `start` without it. */
  side?: LayoutSide;
  sidebarWidth?: string;
  /** The step from which the two columns stand side by side: `md` for a Sidebar without it, `lg` for Columns with a template. */
  collapseAt?: 'sm' | 'md' | 'lg';
  maxWidth?: string;
  ratio?: number;
}

/** What single layouts take besides `LayoutProps`. Rendered by adapters as data attributes; a default value writes none. */
export interface LayoutOwnProps {
  /** Container: `narrow` is a width for reading (52rem), `default` the width of the theme (80rem), `fluid` the whole width
   * without space at the sides. `maxWidth` wins over it. */
  size?: 'narrow' | 'default' | 'fluid';
  /** Stack and Inline: a line in the middle of each gap. The lines are decoration and are not read. A row with lines does not wrap. */
  dividers?: boolean;
  /** Columns: `main-aside` and `aside-main` are one wide and one narrow column (2 to 1) for exactly two children, in the order
   * of the document. Below `collapseAt` they stand below each other. */
  template?: 'equal' | 'main-aside' | 'aside-main';
  /** Columns with a template: the narrow column stays in view beside the wide one. It is never taller than the window. */
  sticky?: boolean;
  /** AspectRatio: `cover` fills the box and cuts the picture, `contain` shows all of it, for a document or a logo. */
  fit?: 'cover' | 'contain';
  /** Section: the ground behind the section. */
  tone?: 'default' | 'muted' | 'brand';
  /** AppShell: the width of the second side area, `20rem` without it. It takes at most 30% of the shell. */
  asideWidth?: string;
}

/** The place of a GridItem in the grid around it. */
export interface LayoutItemProps extends LayoutSharedProps {
  /** Columns that the item takes, 1 without a value. In a grid that has fewer it takes all of them; "full" is the whole row. */
  span?: Responsive<number | 'full'>;
  /** Column in which the item begins, counted from 1 at the start of the line. */
  start?: Responsive<number>;
}

const breakpoints = ['base', 'sm', 'md', 'lg', 'xl'] as const;
type Steps<T> = { [Step in typeof breakpoints[number]]?: T };
const justifyValues: Record<LayoutJustify, string> = {
  start: 'start', center: 'center', end: 'end',
  between: 'space-between', around: 'space-around', evenly: 'space-evenly',
};

function cssLength(value: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError('Hawiyah: Layout CSS lengths must be non-empty strings.');
  return value.trim();
}

function space(value: LayoutSpacing): string {
  if (typeof value === 'string') return cssLength(value);
  if (!Number.isInteger(value) || value < 0 || value > 16) {
    throw new RangeError('Hawiyah: Layout spacing numbers must be integer tokens from 0 through 16; use a CSS length string otherwise.');
  }
  // All spacing steps are supported, including steps absent from a theme's scale.
  return `var(--hw-space-${value}, ${value === 0 ? '0px' : `${value / 4}rem`})`;
}

function count(value: number, name: string): number {
  if (!Number.isSafeInteger(value) || value < 1) throw new RangeError(`Hawiyah: Layout ${name} must be positive integers.`);
  return value;
}

function directionValue(value: LayoutDirection): LayoutDirection {
  if (value !== 'column' && value !== 'row') throw new RangeError('Hawiyah: Layout direction must be "column" or "row"; the order of the document is the order on the page.');
  return value;
}

const suffix = (breakpoint: typeof breakpoints[number]) => breakpoint === 'base' ? '' : `-${breakpoint}`;
function steps<T>(value: Responsive<T> | undefined): Steps<T> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Steps<T> : value === undefined ? {} : { base: value as T };
}

function responsive<T>(styles: Record<string, string | number>, name: string, value: Responsive<T> | undefined, format: (item: T) => string | number): void {
  const given = steps(value);
  for (const breakpoint of breakpoints) {
    const item = given[breakpoint];
    if (item !== undefined) styles[name + suffix(breakpoint)] = format(item);
  }
}

/**
 * Return only declared CSS custom properties. CSS supplies defaults, responsive
 * cascade and direction, so server and client output are identical.
 *
 * Adapters render side, collapseAt, hideBelow, hideFrom and queryContainer as data
 * attributes. Consumers may spread this object into a framework style object, or set
 * its properties using element.style.setProperty(name, String(value)) in vanilla HTML.
 */
export function layoutStyles(props: LayoutProps & Pick<LayoutOwnProps, 'asideWidth'> = {}): Record<string, string | number> {
  const styles: Record<string, string | number> = {};
  responsive(styles, '--hw-layout-gap', props.gap, space);
  responsive(styles, '--hw-layout-row-gap', props.rowGap, space);
  responsive(styles, '--hw-layout-column-gap', props.columnGap, space);
  responsive(styles, '--hw-layout-padding', props.padding, space);
  responsive(styles, '--hw-layout-padding-block', props.paddingBlock, space);
  responsive(styles, '--hw-layout-padding-inline', props.paddingInline, space);
  if (props.minItemWidth !== undefined) {
    styles['--hw-layout-min-item'] = cssLength(props.minItemWidth);
    styles['--hw-layout-columns'] = 'auto-fit';
  } else {
    responsive(styles, '--hw-layout-columns', props.columns, value => count(value, 'columns'));
  }
  responsive(styles, '--hw-layout-direction', props.direction, directionValue);
  // The same as a number, with which the stylesheet computes the lines between the children.
  responsive(styles, '--hw-layout-row', props.direction, value => value === 'row' ? 1 : 0);
  responsive(styles, '--hw-layout-align', props.align, value => value);
  responsive(styles, '--hw-layout-justify', props.justify, value => justifyValues[value]);
  responsive(styles, '--hw-layout-wrap', props.wrap, value => value ? 'wrap' : 'nowrap');
  if (props.sidebarWidth !== undefined) styles['--hw-layout-sidebar-width'] = cssLength(props.sidebarWidth);
  if (props.asideWidth !== undefined) styles['--hw-layout-aside-width'] = cssLength(props.asideWidth);
  if (props.maxWidth !== undefined) styles['--hw-layout-max-width'] = cssLength(props.maxWidth);
  if (props.ratio !== undefined) {
    if (!Number.isFinite(props.ratio) || props.ratio <= 0) throw new RangeError('Hawiyah: Layout aspect ratio must be a positive finite number.');
    styles['--hw-layout-ratio'] = props.ratio;
  }
  return styles;
}

/** The columns of the grid around the item: layout.css hands them down, so an item never takes more than there are. */
const gridColumns = 'var(--hw-layout-grid-columns)';
function itemColumn(span: number | 'full', start: number | undefined): string {
  if (span === 'full') return '1 / -1';
  if (start === undefined) return `auto / span min(${count(span, 'spans')}, ${gridColumns})`;
  const first = `min(${count(start, 'starts')}, ${gridColumns})`;
  return `${first} / span min(${count(span, 'spans')}, ${gridColumns} - ${first} + 1)`;
}

/** The same for one item of a grid: a finished `grid-column` for each step at which `span` or `start` changes. */
export function layoutItemStyles(props: LayoutItemProps = {}): Record<string, string> {
  const styles: Record<string, string> = {}, spans = steps(props.span), starts = steps(props.start);
  let span: number | 'full' = 1, start: number | undefined;
  for (const breakpoint of breakpoints) {
    if (spans[breakpoint] === undefined && starts[breakpoint] === undefined) continue;
    span = spans[breakpoint] ?? span; start = starts[breakpoint] ?? start;
    styles[`--hw-item-column${suffix(breakpoint)}`] = itemColumn(span, start);
  }
  return styles;
}

type AttributeProps = LayoutSharedProps & Omit<LayoutOwnProps, 'sticky'> & Pick<LayoutProps, 'side' | 'collapseAt'> & { sticky?: boolean | AppShellSticky };
/** The attribute of each prop that is no style. `side` and `collapseAt` are written as given; of the others a default value has none. */
const attributes: Readonly<Record<string, (props: AttributeProps) => string | false | null | undefined>> = {
  'data-size': ({ size }) => size !== 'default' && size,
  'data-dividers': ({ dividers }) => dividers && 'true',
  'data-template': ({ template }) => template !== 'equal' && template,
  'data-sticky': ({ sticky }) => sticky === true ? 'true' : sticky !== 'none' && sticky,
  'data-side': ({ side }) => side,
  'data-collapse-at': ({ collapseAt }) => collapseAt,
  'data-fit': ({ fit }) => fit !== 'cover' && fit,
  'data-tone': ({ tone }) => tone !== 'default' && tone,
  'data-hw-hide-below': ({ hideBelow }) => hideBelow,
  'data-hw-hide-from': ({ hideFrom }) => hideFrom,
  'data-hw-query-container': ({ queryContainer }) => queryContainer ? '' : undefined,
};
/** The names of all of them, for a framework that has to know them before there is a value. */
export const layoutAttributeNames: readonly string[] = Object.keys(attributes);
/** The data attributes of a layout, only those that have a value: an attribute that the application wrote itself stays where
 * the prop is not used. */
export function getLayoutAttributes(props: AttributeProps): Record<string, string> {
  const written: Record<string, string> = {};
  for (const name of layoutAttributeNames) {
    const value = attributes[name]!(props);
    if (typeof value === 'string') written[name] = value;
  }
  return written;
}

/** The role of a layout that is a list: its markers are removed, and with them WebKit no longer reads it as a list. */
export function getLayoutRole(element: string): 'list' | undefined {
  return element === 'ul' || element === 'ol' ? 'list' : undefined;
}

/** Reports in development props that cannot work together. */
export function checkLayoutProps(component: string, { dividers, template, wrap, columns, minItemWidth }: Pick<LayoutProps, 'wrap' | 'columns' | 'minItemWidth'> & Pick<LayoutOwnProps, 'dividers' | 'template'>): void {
  if (dividers && Object.values(steps(wrap)).some(Boolean)) {
    warnInDevelopment(`${component}\u0000dividers`, `Hawiyah: ${component} does not wrap with "dividers", because a line would stand at the start of the new row. Remove "wrap"; for a narrow screen use direction={ base: 'column', md: 'row' } of Stack.`);
  }
  if (template && template !== 'equal' && (columns !== undefined || minItemWidth !== undefined)) {
    warnInDevelopment(`${component}\u0000template`, `Hawiyah: ${component} has two columns with template="${template}", so "columns" and "minItemWidth" have no effect. Remove them or the template.`);
  }
}
