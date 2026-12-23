'use client';
import type { ReactNode } from 'react';
import type { IconName } from '@hawiyah/core';
import { Icon } from './icon.js';

/** Words for a screen reader after a text. The space keeps the two apart in the name that is read; one text node, so that
 * the server output holds no comment in between. */
export function HiddenWords({ children }: { children?: string }) { return children ? <span className="hw-sr-only">{` ${children}`}</span> : null; }
/** What an external link carries: a new tab, which cannot reach back to this page. */
export const externalAttributes = (external?: boolean) => external ? { target: '_blank', rel: 'noopener noreferrer' } as const : {};
export interface LinkContentProps {
  icon?: IconName; children: ReactNode; badge?: string; badgeLabel?: string; externalLabel?: string;
  /** The badge stands on the corner of the icon, as in a bar at the bottom of a phone, in the tone of the entry. */
  corner?: 'neutral' | 'primary' | false;
}
/** The inside of a link of a navigation, the same in the header, the row of a section and the lists of pages: icon, label,
 * badge with its words, and last the words for a new tab. With words of its own the badge itself is not read. */
export function LinkContent({ icon, children, badge, badgeLabel, externalLabel, corner }: LinkContentProps) {
  const hidden = badgeLabel ? 'true' : undefined, marked = corner && icon && badge;
  return <>
    {marked ? <span className="hw-navigation-icon"><Icon name={icon} /><span className="hw-indicator-mark" data-tone={corner} aria-hidden={hidden}>{badge}</span></span> : icon && <Icon name={icon} />}{children}
    {badge && !marked && <span className="hw-badge hw-navigation-badge" data-size="sm" aria-hidden={hidden}>{badge}</span>}{badge && <HiddenWords>{badgeLabel}</HiddenWords>}
    <HiddenWords>{externalLabel}</HiddenWords>
  </>;
}
