'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { cx, headingTag, rootLabel } from './shared.js';
import type { RootName } from './shared.js';

export interface TimelineItem { id: string; title: ReactNode; description?: ReactNode; dateTime?: string; dateLabel?: ReactNode; status?: 'complete' | 'current' | 'upcoming' }
/** `headingLevel` is the level of the item titles, 1 to 6 (default 3). */
export type TimelineProps<Item extends TimelineItem = TimelineItem> = ComponentPropsWithRef<'ol'> & { items: readonly Item[]; headingLevel?: HeadingLevel } & RootName;
export function Timeline<Item extends TimelineItem = TimelineItem>({ items, label, headingLevel, className, ...props }: TimelineProps<Item>) { const Heading = headingTag(headingLevel, 3); return <ol {...props} className={cx('hw-timeline', className)} aria-label={rootLabel('Timeline', props, label)}>{items.map(item => <li key={item.id} className="hw-timeline-item" data-state={item.status} aria-current={item.status === 'current' ? 'step' : undefined}><Heading>{item.title}</Heading>{item.dateLabel && <time dateTime={item.dateTime}>{item.dateLabel}</time>}{item.description && <p>{item.description}</p>}</li>)}</ol>; }
