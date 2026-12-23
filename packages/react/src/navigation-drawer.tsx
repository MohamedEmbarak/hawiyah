'use client';
import type { ReactNode } from 'react';
import type { NavigationItem } from '@hawiyah/core';
import { whenLinkFollowed } from '@hawiyah/core/internal';
import { DialogPanel } from './dialog.js';
import type { DrawerProps } from './drawer.js';
import { NavigationList, useNavigationGroups } from './navigation-list.js';
import type { NavigationItemContent, NavigationListOptions } from './navigation-list.js';
import { cx, headingTag, text } from './shared.js';

/** One item model for NavigationDrawer and SideNavigation: a link, a group with `children`, a section or an action. */
export type NavigationDrawerItem = NavigationItem<NavigationItemContent>;
export interface NavigationDrawerProps extends Omit<DrawerProps, 'children' | 'side'>, NavigationListOptions {
  items: readonly NavigationDrawerItem[];
  /** Name of the navigation landmark. `closeLabel` names the close button. */
  navigationLabel: string;
  userContent?: ReactNode;
  side?: 'start' | 'end';
  /** White is for a dark or busy page behind the drawer, grey for a light one. */
  surface?: 'default' | 'muted';
}

/** Page navigation in an existing modal Drawer; groups are native disclosures. */
export function NavigationDrawer({ items, navigationLabel, userContent, side = 'start', surface, closeLabel, headingLevel, externalLabel, expanded, defaultExpanded, onExpandedChange, exclusive, onAction, className, ...props }: NavigationDrawerProps) {
  const name = text('NavigationDrawer', 'navigationLabel', navigationLabel);
  const groups = useNavigationGroups(items, { expanded, defaultExpanded, onExpandedChange, exclusive });
  return <DialogPanel {...props} component="NavigationDrawer" closeLabel={closeLabel} headingLevel={headingLevel} className={cx('hw-drawer', 'hw-navigation-drawer', className)} data-side={side} data-surface={surface}>
    {({ close }) => <>{userContent && <div className="hw-navigation-drawer-user">{userContent}</div>}
      <nav className="hw-navigation-drawer-nav" aria-label={name} onClick={event => whenLinkFollowed(event.nativeEvent, event.currentTarget, close)}>
        <NavigationList component="NavigationDrawer" items={items} groups={groups} Heading={headingTag(headingLevel, 2, 1)} externalLabel={() => text('NavigationDrawer', 'externalLabel', externalLabel, 'a link is external')} onAction={onAction} />
      </nav>
    </>}
  </DialogPanel>;
}
