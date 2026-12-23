'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, rootLabel } from './shared.js';
import type { RootName } from './shared.js';

export interface BreadcrumbItem { label: ReactNode; href?: string; current?: boolean; disabled?: boolean }
export type BreadcrumbProps = ComponentPropsWithRef<'nav'> & { items: readonly BreadcrumbItem[] } & RootName;
/** The current item (the first with `current`, else the last) is text with aria-current="page", never a link. */
export function Breadcrumb({ items, label, className, ...props }: BreadcrumbProps) {
  const flagged = items.findIndex(item => item.current); const currentIndex = flagged === -1 ? items.length - 1 : flagged;
  return <nav {...props} className={cx('hw-breadcrumb', className)} aria-label={rootLabel('Breadcrumb', props, label)}><ol>{items.map((item, index) => <li key={index}>{index === currentIndex ? <span aria-current="page">{item.label}</span> : item.href && !item.disabled ? <a href={item.href}>{item.label}</a> : <span role={item.disabled ? 'link' : undefined} aria-disabled={item.disabled || undefined}>{item.label}</span>}</li>)}</ol></nav>;
}
