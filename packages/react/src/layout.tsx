'use client';
import { createElement } from 'react';
import type { ComponentPropsWithRef, CSSProperties } from 'react';
import { layoutStyles } from '@hawiyah/core';
import type { LayoutProps } from '@hawiyah/core';
import { cx } from './shared.js';
export type { LayoutProps, Responsive, LayoutSpacing, LayoutAlign, LayoutJustify, LayoutBreakpoint, LayoutSide } from '@hawiyah/core';

export type LayoutComponentProps = ComponentPropsWithRef<'div'> & LayoutProps;
function nativeLayout<Tag extends 'div' | 'section'>(tag: Tag, name: string) {
  return function Layout({ gap, padding, align, justify, wrap, columns, minItemWidth, side, sidebarWidth, collapseAt, maxWidth, ratio, style, className, ...props }: ComponentPropsWithRef<Tag> & LayoutProps) {
    return createElement(tag, { ...props, className: cx(`hw-${name}`, className), 'data-side': side, 'data-collapse-at': collapseAt, style: { ...layoutStyles({ gap, padding, align, justify, wrap, columns, minItemWidth, side, sidebarWidth, collapseAt, maxWidth, ratio }), ...style } as CSSProperties });
  };
}
export const Container = nativeLayout('div', 'container');
export const Stack = nativeLayout('div', 'stack');
export const Inline = nativeLayout('div', 'inline');
export const Grid = nativeLayout('div', 'grid');
export const Columns = nativeLayout('div', 'columns');
export const Sidebar = nativeLayout('div', 'sidebar');
export const Center = nativeLayout('div', 'center');
export const Spacer = nativeLayout('div', 'spacer');
export const AspectRatio = nativeLayout('div', 'aspect-ratio');
export const Section = nativeLayout('section', 'section');
