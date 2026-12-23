import { h } from 'vue';
import type { VNode, VNodeChild } from 'vue';
import type { IconName } from '@hawiyah/core';
import { Icon } from './icon.js';

/** Words for a screen reader after a text. The space keeps the two apart in the name that is read. */
export const hiddenWords = (words: string | undefined): VNode | undefined => words ? h('span', { class: 'hw-sr-only' }, ` ${words}`) : undefined;
/** What an external link carries: a new tab, which cannot reach back to this page. */
export const externalAttributes = (external?: boolean) => external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
export interface LinkContentOptions {
  icon?: IconName; badge?: string; badgeLabel?: string; externalLabel?: string;
  /** The badge stands on the corner of the icon, as in a bar at the bottom of a phone, in the tone of the entry. */
  corner?: 'neutral' | 'primary' | false;
}
/** The inside of a link of a navigation, the same in the header, the row of a section and the lists of pages: icon, label,
 * badge with its words, and last the words for a new tab. With words of its own the badge itself is not read. */
export function linkContent(label: VNodeChild, { icon, badge, badgeLabel, externalLabel, corner }: LinkContentOptions): VNodeChild[] {
  const hidden = badgeLabel ? 'true' : undefined, marked = corner && icon && badge;
  return [
    marked ? h('span', { class: 'hw-navigation-icon' }, [h(Icon, { name: icon }), h('span', { class: 'hw-indicator-mark', 'data-tone': corner, 'aria-hidden': hidden }, badge)]) : icon && h(Icon, { name: icon }), label,
    badge && !marked && h('span', { class: 'hw-badge hw-navigation-badge', 'data-size': 'sm', 'aria-hidden': hidden }, badge), badge && hiddenWords(badgeLabel),
    hiddenWords(externalLabel),
  ];
}
