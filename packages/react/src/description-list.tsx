'use client';
import type { ComponentPropsWithRef, Key, ReactNode } from 'react';
import { cx } from './shared.js';

export interface DescriptionItem { term: ReactNode; description: ReactNode; key?: Key }
/** `variant` stacked (default) | horizontal | compact. */
export interface DescriptionListProps<Item extends DescriptionItem = DescriptionItem> extends ComponentPropsWithRef<'dl'> { items: readonly Item[]; variant?: 'stacked' | 'horizontal' | 'compact' }
export function DescriptionList<Item extends DescriptionItem = DescriptionItem>({ items, variant, className, ...props }: DescriptionListProps<Item>) { return <dl {...props} data-variant={variant ?? (props as Record<string, unknown>)['data-variant']} className={cx('hw-description-list', className)}>{items.map((item, index) => <div key={item.key ?? index}><dt>{item.term}</dt><dd>{item.description}</dd></div>)}</dl>; }
