'use client';
import { useEffect, useImperativeHandle, useRef } from 'react';
import type { ComponentPropsWithRef } from 'react';
import type { IconName } from '@hawiyah/core';
import { isNavigationLinkCurrent, reserveStickySpace, revealNavigationRow } from '@hawiyah/core/internal';
import { externalAttributes, LinkContent } from './link-content.js';
import type { PortalNavLink } from './portal-header.js';
import { cx, rootLabel, text } from './shared.js';
import type { RootName } from './shared.js';

export interface SecondaryNavItem extends PortalNavLink { /** Decorative icon name from the Hawiyah icon stylesheet, shown in the mobile variant. */ icon?: IconName }
export type SecondaryNavProps = ComponentPropsWithRef<'nav'> & RootName & {
  items: readonly SecondaryNavItem[];
  /** `mobile` is the bar of a phone: an icon over each label. */
  variant?: 'default' | 'mobile';
  /** `scroll` keeps the links in one row, `wrap` puts what does not fit into more rows. Without it the row scrolls below 48rem
   * and wraps from there. The mobile variant always has one row. */
  overflow?: 'wrap' | 'scroll';
  /** `bottom` keeps the mobile variant at the lower edge of the window below 48rem. It is the last child of the element that
   * holds the whole page. */
  placement?: 'static' | 'bottom';
  /** Words after a link of another site, for a screen reader, such as "(opens in a new tab)". Required when an item is external. */
  externalLabel?: string;
};
/** Ordinary page links: Tab navigates links, without tablist/menu keyboard semantics. */
export function SecondaryNav({ items, label, variant, overflow, placement, externalLabel, className, ref, ...props }: SecondaryNavProps) {
  const navigation = useRef<HTMLElement>(null), mobile = variant === 'mobile', current = items.find(isNavigationLinkCurrent)?.href;
  useImperativeHandle(ref, () => navigation.current!, []);
  useEffect(() => { revealNavigationRow(navigation.current); }, [current]);
  useEffect(() => placement === 'bottom' ? reserveStickySpace(navigation.current!) : undefined, [placement]);
  return <nav {...props} ref={navigation} className={cx('hw-secondary-nav', className)} aria-label={rootLabel('SecondaryNav', props, label)} data-variant={variant} data-overflow={overflow} data-placement={placement}><ul>{items.map((item, index) => {
    const active = isNavigationLinkCurrent(item);
    return <li key={index}><a href={item.href} {...externalAttributes(item.external)} aria-current={active ? 'page' : undefined}>
      <LinkContent icon={mobile ? item.icon : undefined} corner={mobile && (active ? 'primary' : 'neutral')} badge={item.badge} badgeLabel={item.badgeLabel} externalLabel={item.external ? text('SecondaryNav', 'externalLabel', externalLabel, 'a link is external') : undefined}><span>{item.label}</span></LinkContent>
    </a></li>;
  })}</ul></nav>;
}
