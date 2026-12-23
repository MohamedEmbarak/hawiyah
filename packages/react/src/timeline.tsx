'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { toneHasMeaning } from '@hawiyah/core/internal';
import { Badge } from './badge.js';
import type { BadgeProps } from './badge.js';
import { Icon } from './icon.js';
import { cx, headingTag, ownText, rootLabel, text } from './shared.js';
import type { RootName } from './shared.js';

export interface TimelineItem {
  id: string; title: ReactNode; description?: ReactNode; dateTime?: string; dateLabel?: ReactNode; status?: 'complete' | 'current' | 'upcoming';
  /** An icon in the marker. When one item has an icon, the marker of every item is a circle, with a dot where there is no icon. */
  icon?: IconName;
  /** The colour of the marker. Without it the status decides. A tone other than `neutral` and `primary` needs a `statusLabel`. */
  tone?: BadgeProps['tone'];
  /** The state of this item in words, in place of `completeLabel` or `upcomingLabel`. With a `tone` it is a badge after the
   * title, and otherwise visually hidden. */
  statusLabel?: string;
  /** The person or the office. It stands before the date. */
  byline?: ReactNode;
}
/** `headingLevel` is the level of the item titles, 1 to 6 (default 3). */
export type TimelineProps = ComponentPropsWithRef<'ol'> & {
  items: readonly TimelineItem[]; headingLevel?: HeadingLevel;
  /** `sm` for a side column or a card; `md` when not given. */
  size?: 'sm' | 'md';
  /** Visually hidden state text after the title of a complete item. */
  completeLabel?: string;
  /** Visually hidden state text after the title of an upcoming item. */
  upcomingLabel?: string;
} & RootName;
export function Timeline({ items, label, headingLevel, size, completeLabel, upcomingLabel, className, ...props }: TimelineProps) {
  const Heading = headingTag(headingLevel, 3), data = props as Record<string, unknown>, icons = items.some(item => item.icon);
  // Text equivalent of the state; the current item is announced by aria-current.
  const stateText = (status: TimelineItem['status']) => status === 'complete' ? text('Timeline', 'completeLabel', completeLabel) : status === 'upcoming' ? text('Timeline', 'upcomingLabel', upcomingLabel) : undefined;
  return <ol role="list" {...props} data-size={size ?? data['data-size']} data-markers={icons ? 'icon' : data['data-markers']} className={cx('hw-timeline', className)} aria-label={rootLabel('Timeline', props, label)}>{items.map(item => {
    const { tone, icon, byline } = item, own = toneHasMeaning(tone) ? text('Timeline', 'statusLabel', item.statusLabel, `an item has the tone "${tone}"`) : ownText('Timeline', 'statusLabel', item.statusLabel);
    const words = own ?? stateText(item.status);
    return <li key={item.id} className="hw-timeline-item" data-state={item.status} aria-current={item.status === 'current' ? 'step' : undefined}>
      {(icons || tone) && <span className="hw-timeline-marker" data-tone={tone} aria-hidden="true">{icon && <Icon name={icon} />}</span>}
      <Heading>{item.title}{own && tone ? <> <Badge tone={tone}>{own}</Badge></> : words && <span className="hw-sr-only" data-hw-timeline-status="">{` ${words}`}</span>}</Heading>
      {byline && <span className="hw-timeline-byline">{byline}</span>}
      {item.dateLabel && <>{byline && ' '}<time dateTime={item.dateTime}>{item.dateLabel}</time></>}
      {item.description && <p>{item.description}</p>}
    </li>;
  })}</ol>;
}
