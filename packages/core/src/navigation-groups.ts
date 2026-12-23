// The open groups of a list of pages as one state: the ids of the groups that stand open, in the order of the list. The
// adapters hold the state; the rules by which it changes live here.
import { getNavigationEntries, getNavigationItemKind, isNavigationGroupCurrent, isNavigationGroupOpen, type AnyNavigationItem } from './navigation-list.js';
import { warnInDevelopment } from './text.js';

export interface NavigationGroup {
  id: string;
  /** The group it stands in, and '' on the first level. A section is no level of its own. */
  parent: string;
  /** A link inside it is the current page. */
  current: boolean;
  /** It stands open by itself: it holds the current page, or its item says `expanded`. */
  open: boolean;
}

/** Every group of a list, in document order. */
export function getNavigationGroups(items: readonly AnyNavigationItem[], parent = '', inSection = false): NavigationGroup[] {
  return getNavigationEntries(items, inSection).flatMap(item => {
    if (item.type === 'section') return getNavigationGroups(item.children, parent, true);
    if (item.type === 'action' || getNavigationItemKind(item) !== 'group') return [];
    return [{ id: item.id, parent, current: isNavigationGroupCurrent(item), open: isNavigationGroupOpen(item) }, ...getNavigationGroups(item.children!, item.id, inSection)];
  });
}

/** The groups that are shown open: those that the application or the reader opened, or, before either did, those that stand
 * open by themselves. With `exclusive` one of each level, the one with the current page before the first, because details
 * elements that share a name close each other. */
export function getOpenNavigationGroups(groups: readonly NavigationGroup[], expanded: readonly string[] | undefined, exclusive = false): readonly string[] {
  const open = expanded ?? groups.filter(group => group.open).map(group => group.id);
  if (!exclusive) return open;
  const accepted = groups.filter(group => open.includes(group.id));
  return accepted.filter(group => { const peers = accepted.filter(peer => peer.parent === group.parent); return group === (peers.find(peer => peer.current) ?? peers[0]); }).map(group => group.id);
}

/** The open groups after one was opened or closed. With `exclusive` the one that opens closes the others of its level.
 * An id that the list does not hold stays, behind the others: its group may arrive later. */
export function toggleNavigationGroup(groups: readonly NavigationGroup[], expanded: readonly string[], id: string, open: boolean, exclusive = false): string[] {
  const parent = groups.find(group => group.id === id)?.parent;
  const closed = new Set(open && exclusive ? groups.filter(group => group.parent === parent).map(group => group.id) : [id]);
  const next = new Set(expanded.filter(other => !closed.has(other)));
  if (open) next.add(id);
  const listed = groups.filter(group => next.has(group.id)).map(group => group.id);
  return [...listed, ...[...next].filter(other => !listed.includes(other))];
}

/** The open groups after the list changed from `before` to `groups`: a group that came to hold the current page opens.
 * Where the application names the open groups itself (`named`) nothing else changes; otherwise a group also closes when the
 * page leaves it and follows its item's `expanded`. What the reader opened or closed stands in between. */
export function followNavigationGroups(groups: readonly NavigationGroup[], before: readonly NavigationGroup[], expanded: readonly string[], named: boolean, exclusive = false): readonly string[] {
  const known = new Map(before.map(group => [group.id, group]));
  return groups.reduce<readonly string[]>((held, group) => {
    const was = known.get(group.id);
    if (named ? !group.current || was?.current : group.open === (was?.open ?? false)) return held;
    return toggleNavigationGroup(groups, held, group.id, named || group.open, exclusive);
  }, expanded);
}

/** Whether every group around the current link stands open, so that the link can be brought into view. */
export function isNavigationCurrentShown(groups: readonly NavigationGroup[], expanded: readonly string[]): boolean {
  return groups.every(group => !group.current || expanded.includes(group.id));
}

/** Reports once in development that an action of the list does nothing, because the application does not listen to `event`. */
export function checkNavigationActions(component: string, items: readonly AnyNavigationItem[], event: string): void {
  const find = (entries: readonly AnyNavigationItem[]): string | undefined => {
    for (const item of entries) {
      if (item.type !== 'section' && item.disabled) continue;
      const found = item.type === 'action' ? item.id : find(item.children ?? []);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  const id = find(items);
  if (id !== undefined) warnInDevelopment(`${component}\u0000action`, `Hawiyah: ${component} shows the action "${id}", but the application does not listen to ${event}, so a press does nothing.`);
}
