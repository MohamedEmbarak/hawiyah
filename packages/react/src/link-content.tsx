'use client';
import type { ReactNode } from 'react';
import type { IconName } from '@hawiyah/core';
import { Icon } from './icon.js';

/** Words for a screen reader after a text. The space keeps the two apart in the name that is read; one text node, so that
 * the server output holds no comment in between. */
export function HiddenWords({ children }: { children?: string }) { return children ? <span className="hw-sr-only">{` ${children}`}</span> : null; }
/** What an external link carries: a new tab, which cannot reach back to this page. */
export const externalAttributes = (external?: boolean) => external ? { target: '_blank', rel: 'noopener noreferrer' } as const : {};
/** The inside of a link of a navigation, the same in the header, the row of a section and the lists of pages: icon, label,
 * badge with its words, and last the words for a new tab. With words of its own the badge itself is not read. */
export function LinkContent({ icon, children, badge, badgeLabel, externalLabel }: { icon?: IconName; children: ReactNode; badge?: string; badgeLabel?: string; externalLabel?: string }) {
  return <>
    {icon && <Icon name={icon} />}{children}
    {badge && <span className="hw-badge hw-navigation-badge" data-size="sm" aria-hidden={badgeLabel ? 'true' : undefined}>{badge}</span>}{badge && <HiddenWords>{badgeLabel}</HiddenWords>}
    <HiddenWords>{externalLabel}</HiddenWords>
  </>;
}
