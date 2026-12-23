'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, rootLabel, useLinkRef } from './shared.js';
import type { RootName } from './shared.js';

export interface BreadcrumbItem { label: ReactNode; href?: string; current?: boolean; disabled?: boolean }
export type BreadcrumbProps<Item extends BreadcrumbItem = BreadcrumbItem> = ComponentPropsWithRef<'nav'> & { items: readonly Item[] } & RootName;
/** The current item (the first with `current`, else the last) is text with aria-current="page", never a link. */
export function Breadcrumb<Item extends BreadcrumbItem = BreadcrumbItem>({ items, label, className, ...props }: BreadcrumbProps<Item>) {
  const link = useLinkRef<HTMLAnchorElement>('Breadcrumb', undefined);
  const flagged = items.findIndex(item => item.current); const currentIndex = flagged === -1 ? items.length - 1 : flagged;
  return <nav {...props} className={cx('hw-breadcrumb', className)} aria-label={rootLabel('Breadcrumb', props, label)}><ol>{items.map((item, index) => <li key={index}>{index === currentIndex ? <span aria-current="page">{item.label}</span> : item.href && !item.disabled ? <a ref={link} href={item.href}>{item.label}</a> : <span role={item.disabled ? 'link' : undefined} aria-disabled={item.disabled || undefined}>{item.label}</span>}</li>)}</ol></nav>;
}
