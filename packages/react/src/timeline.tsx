'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { cx, headingTag, rootLabel, text } from './shared.js';
import type { RootName } from './shared.js';

export interface TimelineItem { id: string; title: ReactNode; description?: ReactNode; dateTime?: string; dateLabel?: ReactNode; status?: 'complete' | 'current' | 'upcoming' }
/** `headingLevel` is the level of the item titles, 1 to 6 (default 3). */
export type TimelineProps = ComponentPropsWithRef<'ol'> & {
  items: readonly TimelineItem[]; headingLevel?: HeadingLevel;
  /** Visually hidden state text after the title of a complete item. */
  completeLabel?: string;
  /** Visually hidden state text after the title of an upcoming item. */
  upcomingLabel?: string;
} & RootName;
export function Timeline({ items, label, headingLevel, completeLabel, upcomingLabel, className, ...props }: TimelineProps) {
  const Heading = headingTag(headingLevel, 3);
  // Text equivalent of the state; the current item is announced by aria-current.
  const stateText = (status: TimelineItem['status']) => status === 'complete' ? text('Timeline', 'completeLabel', completeLabel) : status === 'upcoming' ? text('Timeline', 'upcomingLabel', upcomingLabel) : undefined;
  return <ol role="list" {...props} className={cx('hw-timeline', className)} aria-label={rootLabel('Timeline', props, label)}>{items.map(item => {
    const words = stateText(item.status);
    return <li key={item.id} className="hw-timeline-item" data-state={item.status} aria-current={item.status === 'current' ? 'step' : undefined}>
      <Heading>{item.title}{words && <span className="hw-sr-only" data-hw-timeline-status="">{` ${words}`}</span>}</Heading>
      {item.dateLabel && <time dateTime={item.dateTime}>{item.dateLabel}</time>}
      {item.description && <p>{item.description}</p>}
    </li>;
  })}</ol>;
}
