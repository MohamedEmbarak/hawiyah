'use client';
import { createElement } from 'react';
import type { ComponentPropsWithRef, CSSProperties, ReactElement } from 'react';
import { layoutItemStyles, layoutStyles } from '@hawiyah/core';
import type { LayoutElement, LayoutItemProps, LayoutOwnProps, LayoutProps } from '@hawiyah/core';
import { checkLayoutProps, getLayoutAttributes, getLayoutRole, hasText } from '@hawiyah/core/internal';
import { cx } from './shared.js';
export type { LayoutProps, LayoutOwnProps, LayoutItemProps, LayoutElement, Responsive, LayoutSpacing, LayoutAlign, LayoutDirection, LayoutJustify, LayoutBreakpoint, LayoutSide } from '@hawiyah/core';

/** The props of a layout and those of its element: with `as="form"` the attributes and the `ref` of a form. */
type PropsOfElement<As extends LayoutElement, Own> = Own & {
  /** The element, so that the layout is no extra div. A list gets its role; a `nav`, an `aside`, a `section` and a `form` get
   * their name from the application (`aria-label` or `aria-labelledby`). */
  as?: As;
} & Omit<ComponentPropsWithRef<As>, keyof Own | 'as'>;
export type LayoutComponentProps<As extends LayoutElement = 'div', Own = unknown> = PropsOfElement<As, LayoutProps & Own>;
export type GridItemProps<As extends LayoutElement = 'div'> = PropsOfElement<As, LayoutItemProps>;
export interface LayoutComponent<Own, Default extends LayoutElement = 'div'> { <As extends LayoutElement = Default>(props: PropsOfElement<As, Own>): ReactElement }

type Rendered = LayoutProps & Omit<ComponentPropsWithRef<'div'>, keyof LayoutProps> & { as?: LayoutElement };
/** `side` and `collapseAt` count for the two layouts that pass them in `own`. */
function render(name: string, { as = 'div', gap, rowGap, columnGap, padding, paddingBlock, paddingInline, direction, align, justify, wrap, columns, minItemWidth, side, sidebarWidth, collapseAt, maxWidth, ratio, hideBelow, hideFrom, queryContainer, className, style, ...props }: Rendered, own: LayoutOwnProps & Pick<LayoutProps, 'side' | 'collapseAt'> = {}) {
  return createElement(as, {
    ...props, role: props.role ?? getLayoutRole(as), className: cx(`hw-${name}`, className), ...getLayoutAttributes({ hideBelow, hideFrom, queryContainer, ...own }),
    style: { ...layoutStyles({ gap, rowGap, columnGap, padding, paddingBlock, paddingInline, direction, align, justify, wrap, columns, minItemWidth, sidebarWidth, maxWidth, ratio }), ...style } as CSSProperties,
  });
}

/** The width of the page with the space at its sides. */
export const Container = (({ size, ...props }: Rendered & Pick<LayoutOwnProps, 'size'>) => render('container', props, { size })) as unknown as LayoutComponent<LayoutProps & Pick<LayoutOwnProps, 'size'>>;
/** Children below each other, or side by side with `direction`. */
export const Stack = (({ dividers, ...props }: Rendered & Pick<LayoutOwnProps, 'dividers'>) => {
  checkLayoutProps('Stack', { dividers, wrap: props.wrap });
  return render('stack', props, { dividers });
}) as unknown as LayoutComponent<LayoutProps & Pick<LayoutOwnProps, 'dividers'>>;
/** Children in a row that wraps, centred on each other. */
export const Inline = (({ dividers, ...props }: Rendered & Pick<LayoutOwnProps, 'dividers'>) => {
  checkLayoutProps('Inline', { dividers, wrap: props.wrap });
  return render('inline', props, { dividers });
}) as unknown as LayoutComponent<LayoutProps & Pick<LayoutOwnProps, 'dividers'>>;
/** Columns of equal width: a number for each step, or `minItemWidth` for as many as fit. */
export const Grid = ((props: Rendered) => render('grid', props)) as unknown as LayoutComponent<LayoutProps>;
/** Columns of equal width, or a main column with a narrower one beside it. */
export const Columns = (({ template, sticky, collapseAt, ...props }: Rendered & Pick<LayoutOwnProps, 'template' | 'sticky'>) => {
  checkLayoutProps('Columns', { template, columns: props.columns, minItemWidth: props.minItemWidth });
  return render('columns', props, { template, sticky, collapseAt });
}) as unknown as LayoutComponent<LayoutProps & Pick<LayoutOwnProps, 'template' | 'sticky'>>;
/** A narrow column, the first child, beside the content, the second one. */
export const Sidebar = (({ side, collapseAt, ...props }: Rendered) => render('sidebar', props, { side, collapseAt })) as unknown as LayoutComponent<LayoutProps>;
export const Center = ((props: Rendered) => render('center', props)) as unknown as LayoutComponent<LayoutProps>;
/** Free space between two children of a row or a column. It has no content and is not read. */
export const Spacer = (props: Omit<LayoutComponentProps, 'as' | 'children'>) => render('spacer', { ...props, 'aria-hidden': true });
/** A box of a fixed ratio for one picture, video or map. */
export const AspectRatio = (({ fit, ...props }: Rendered & Pick<LayoutOwnProps, 'fit'>) => render('aspect-ratio', props, { fit })) as unknown as LayoutComponent<LayoutProps & Pick<LayoutOwnProps, 'fit'>>;
type SectionProps = LayoutProps & Pick<LayoutOwnProps, 'tone'> & {
  /** Name of the section for a screen reader, which makes it a landmark. With a heading `aria-labelledby` is better. */
  label?: string;
};
/** A part of the page with space around its content, a `section` unless `as` names another element. */
export const Section = (({ label, tone, as = 'section', ...props }: Rendered & SectionProps) => render('section', { ...props, as, role: props.role ?? (label && as === 'div' ? 'region' : undefined), 'aria-label': hasText(props['aria-label']) ? props['aria-label'] : label || undefined }, { tone })) as unknown as LayoutComponent<SectionProps, 'section'>;
/** A cell of a Grid that takes several columns or begins in one of them. */
export const GridItem = (({ as = 'div', span, start, hideBelow, hideFrom, queryContainer, className, style, ...props }: LayoutItemProps & Omit<ComponentPropsWithRef<'div'>, keyof LayoutItemProps> & { as?: LayoutElement }) =>
  createElement(as, { ...props, role: props.role ?? getLayoutRole(as), className: cx('hw-grid-item', className), ...getLayoutAttributes({ hideBelow, hideFrom, queryContainer }), style: { ...layoutItemStyles({ span, start }), ...style } as CSSProperties })) as unknown as LayoutComponent<LayoutItemProps>;
