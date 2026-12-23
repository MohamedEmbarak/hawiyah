'use client';
import type { ComponentPropsWithRef, Key, ReactNode } from 'react';
import { cx } from './shared.js';

export interface DescriptionItem { term: ReactNode; description: ReactNode; key?: Key }
/** `variant` stacked (default) | horizontal | compact. */
export interface DescriptionListProps extends ComponentPropsWithRef<'dl'> { items: readonly DescriptionItem[]; variant?: 'stacked' | 'horizontal' | 'compact' }
export function DescriptionList({ items, variant, className, ...props }: DescriptionListProps) { return <dl {...props} data-variant={variant ?? (props as Record<string, unknown>)['data-variant']} className={cx('hw-description-list', className)}>{items.map((item, index) => <div key={item.key ?? index}><dt>{item.term}</dt><dd>{item.description}</dd></div>)}</dl>; }
