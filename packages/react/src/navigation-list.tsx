'use client';
// The list that NavigationDrawer and SideNavigation share. Internal: not exported from index.ts.
import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { getNavigationGroupEntries } from '@hawiyah/core';
import type { NavigationItem } from '@hawiyah/core';
import { checkNavigationActions, followNavigationGroups, getNavigationEntries, getNavigationGroups, getNavigationItemKind, getOpenNavigationGroups, isNavigationCurrentShown, isNavigationGroupCurrent, isNavigationLinkCurrent, toggleNavigationGroup } from '@hawiyah/core/internal';
import { externalAttributes, LinkContent } from './link-content.js';
import { useControllable, useNativeToggle } from './shared.js';

/** What an entry holds as nodes. */
export interface NavigationItemContent {
  /** A second line under the label. On a disabled entry it is the place for the reason. */
  description?: ReactNode;
  /** Shown in place of the label and the description, between the icon and the badge: text and artwork, no link and no
   * button. It holds the words of `label`, which stays the name of the entry wherever a string is needed. */
  content?: ReactNode;
}
type Item = NavigationItem<NavigationItemContent>;
type Row = Exclude<Item, { type: 'section' }>;

export interface NavigationGroupsOptions {
  /** Ids of the open groups. The navigation then shows exactly these and asks for each change. */
  expanded?: readonly string[];
  /** Ids of the groups that are open at the start. Without it these are the groups with `expanded` and those around the
   * current page, and they follow it when it moves. */
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: string[]) => void;
  /** At most one group of each level is open: opening one closes the others in the same change. */
  exclusive?: boolean;
}
export interface NavigationListOptions extends NavigationGroupsOptions {
  /** A press on an entry of the type `action`, with its id. */
  onAction?: (id: string) => void;
  /** Words after a link of another site, for a screen reader, such as "(opens in a new tab)". Required when an entry is external. */
  externalLabel?: string;
}

/** The open groups of a list. A component that can hide the list holds them outside it, so that they stay. */
export function useNavigationGroups(items: readonly Item[], { expanded, defaultExpanded, onExpandedChange, exclusive }: NavigationGroupsOptions) {
  const groups = getNavigationGroups(items), named = (expanded ?? defaultExpanded) !== undefined;
  const [held, setHeld] = useControllable(expanded, defaultExpanded ?? getOpenNavigationGroups(groups, undefined, exclusive), next => onExpandedChange?.([...next]));
  const before = useRef(groups);
  // Before the browser paints: the page never shows its own entry inside a group that is about to open.
  useLayoutEffect(() => {
    const previous = before.current; before.current = groups;
    setHeld(current => followNavigationGroups(groups, previous, current, named, exclusive));
  });
  const open = getOpenNavigationGroups(groups, held, exclusive);
  /** Without `next` the group is opened or closed: a second press in the same task turns the first one back. */
  const toggle = (id: string, next?: boolean) => setHeld(current => toggleNavigationGroup(groups, current, id, next ?? !getOpenNavigationGroups(groups, current, exclusive).includes(id), exclusive));
  return { open, exclusive, currentShown: isNavigationCurrentShown(groups, open), toggle };
}
interface Shared extends Pick<ReturnType<typeof useNavigationGroups>, 'open' | 'exclusive' | 'toggle'> { id: string; Heading: 'h2'; externalLabel: () => string | undefined; onAction?: (id: string) => void }
/** Where a list stands: the group around it, its position for ids, and whether a section holds it. */
interface Place { parent: string; path: string; inSection: boolean }

function RowContent({ item, externalLabel }: { item: Row; externalLabel?: string }) {
  const { content = null, description } = item, label = <span className="hw-navigation-drawer-label" lang={'lang' in item ? item.lang : undefined}>{content ?? item.label}</span>;
  return <LinkContent icon={item.icon} badge={item.badge} badgeLabel={item.badgeLabel} externalLabel={externalLabel}>
    {description && content === null ? <span className="hw-navigation-drawer-copy">{label}<span className="hw-navigation-drawer-description">{description}</span></span> : label}
  </LinkContent>;
}
function Group({ item, shared, place }: { item: Exclude<Row, { type: 'action' }>; shared: Shared; place: Place }) {
  const open = shared.open.includes(item.id), native = useNativeToggle(open, next => shared.toggle(item.id, next));
  return <details className="hw-navigation-drawer-group" name={shared.exclusive ? `${shared.id}-${place.parent}` : undefined} open={open} data-current={isNavigationGroupCurrent(item) ? 'true' : undefined} onToggle={native}>
    <summary className="hw-navigation-drawer-row" onClick={event => { event.preventDefault(); shared.toggle(item.id); }}><RowContent item={item} /></summary>
    <Entries items={getNavigationGroupEntries<Item>(item)} shared={shared} place={{ ...place, parent: item.id }} />
  </details>;
}
function Entry({ item, shared, place }: { item: Item; shared: Shared; place: Place }) {
  if (item.type === 'section') {
    const { Heading } = shared, heading = item.label ? `${shared.id}-${place.path}` : undefined;
    return <li className="hw-navigation-section" data-hw-value={item.id}>{heading && <Heading className="hw-navigation-section-heading" id={heading}>{item.label}</Heading>}<Entries items={item.children} shared={shared} place={{ ...place, inSection: true }} labelledBy={heading} /></li>;
  }
  const kind = getNavigationItemKind(item);
  if (item.type === 'action' && kind === 'action') return <li data-hw-value={item.id}><button type="button" className="hw-navigation-drawer-row" onClick={() => shared.onAction?.(item.id)}><RowContent item={item} /></button></li>;
  if (item.type !== 'action' && kind === 'group') return <li data-hw-value={item.id}><Group item={item} shared={shared} place={place} /></li>;
  if (item.type !== 'action' && kind === 'link') return <li data-hw-value={item.id}><a className="hw-navigation-drawer-row" href={item.href} {...externalAttributes(item.external)} aria-current={isNavigationLinkCurrent(item) ? 'page' : undefined}><RowContent item={item} externalLabel={item.external ? shared.externalLabel() : undefined} /></a></li>;
  return <li data-hw-value={item.id}><span className="hw-navigation-drawer-row" aria-disabled={kind === 'disabled' ? 'true' : undefined}><RowContent item={item} /></span></li>;
}
function Entries({ items, shared, place, labelledBy, id }: { items: readonly Item[]; shared: Shared; place: Place; labelledBy?: string; id?: string }) {
  return <ul id={id} aria-labelledby={labelledBy}>{getNavigationEntries(items, place.inSection).map((item, index) => <Entry key={item.id} item={item} shared={shared} place={{ ...place, path: `${place.path}-${index}` }} />)}</ul>;
}
export function NavigationList({ component, items, groups, id, Heading, externalLabel, onAction }: {
  /** The component that reports what the application left out. */
  component: string;
  items: readonly Item[]; groups: ReturnType<typeof useNavigationGroups>; id?: string; Heading: 'h2'; externalLabel: () => string | undefined; onAction?: (id: string) => void;
}) {
  const generated = useId(), heard = Boolean(onAction);
  useEffect(() => { if (!heard) checkNavigationActions(component, items, 'onAction'); }, [component, items, heard]);
  return <Entries id={id} items={items} shared={{ ...groups, id: generated, Heading, externalLabel, onAction }} place={{ parent: '', path: 'section', inSection: false }} />;
}
