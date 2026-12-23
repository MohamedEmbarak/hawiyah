// Internal: the authored list that NavigationDrawer and SideNavigation share.
import { sameValue } from '@hawiyah/core';
import type { CleanupScope } from '@hawiyah/core/internal';
import { emit, eventElement, remember } from './dom.js';

export interface NavigationListOptions {
  /** The open groups changed: the `data-hw-value` of their entries, in the order of the list. */
  onExpandedChange?: (expanded: string[]) => void;
  /** An authored `button.hw-navigation-drawer-row` was pressed: the `data-hw-value` of its entry. */
  onAction?: (id: string) => void;
}
/** The components whose event reports what happens in the list. */
type Owner = 'NavigationDrawer' | 'SideNavigation';
export interface NavigationListController {
  /** The `data-hw-value` of the entries whose groups are open, in the order of the list. */
  readonly expanded: string[];
  /** Opens exactly these groups. */
  setExpanded(ids: readonly string[]): void;
  /** Reads again which groups hold the current page, after the application moved aria-current. */
  refresh(): void;
}

/** An authored `open` is the expanded flag of a group, and `name`, shared by the groups of a level, keeps one of them open. A
 * group that holds the current link (a[href][aria-current="page"]) has data-current="true" and is opened; when that answer
 * changes it is opened, or returns to its authored state; otherwise the reader's own toggle stands. `shown` runs when the
 * reader opens a group around the current link. */
export function enhanceNavigationList(scope: CleanupScope, root: HTMLElement, navigation: HTMLElement, options: NavigationListOptions, shown?: () => void): NavigationListController {
  guardDisabledRows(scope, navigation);
  const states = new Map<HTMLDetailsElement, { authored: boolean; current?: boolean }>();
  const groups = () => [...navigation.querySelectorAll<HTMLDetailsElement>('details.hw-navigation-drawer-group')];
  const valueOf = (element: Element) => element.closest<HTMLElement>('[data-hw-value]')?.dataset.hwValue;
  const open = () => groups().filter(group => group.open);
  const read = () => open().map(valueOf).filter(value => value !== undefined);
  /** A browser that knows no `name` on details leaves the others of the level open. */
  const closePeers = (group: HTMLDetailsElement) => { const name = group.getAttribute('name'); if (name) for (const peer of open()) if (peer !== group && peer.getAttribute('name') === name) peer.open = false; };
  const follow = () => {
    const holders: HTMLDetailsElement[] = [];
    for (const group of groups()) {
      let state = states.get(group);
      if (!state) { remember(scope, group, ['open', 'data-current']); state = { authored: group.hasAttribute('open') }; states.set(group, state); }
      const current = !!group.querySelector('a[href][aria-current="page"]');
      if (current === state.current) continue;
      const first = state.current === undefined; state.current = current;
      if (current) holders.push(group); else { delete group.dataset.current; if (!first) group.open = state.authored; }
    }
    // Last, so that a group which returns to its authored state does not close the one around the current page.
    for (const group of holders) { group.open = true; group.dataset.current = 'true'; closePeers(group); }
  };
  follow();
  let expanded = read(); let before = new Set(open());
  /** Several groups may have changed together; the browser tells each of them apart, one after the other, and later. */
  const report = () => {
    const next = read(); before = new Set(open()); if (scope.destroyed || sameValue(next, expanded)) return false;
    expanded = next; emit<Owner>(root, { expanded: [...next] }); options.onExpandedChange?.([...next]);
    return true;
  };
  // The event does not bubble.
  scope.listen(navigation, 'toggle', event => {
    const group = event.target as HTMLDetailsElement; if (!group.matches('details.hw-navigation-drawer-group')) return;
    // An event can be older than the last change, so the groups themselves say which of them was opened.
    for (const opened of open()) if (opened.open && !before.has(opened)) closePeers(opened);
    if (report() && group.open && states.get(group)?.current) shown?.();
  }, true);
  scope.listen(navigation, 'click', event => {
    const button = eventElement(event)?.closest<HTMLButtonElement>('button.hw-navigation-drawer-row');
    const id = button && navigation.contains(button) && !button.closest('[aria-disabled="true"], [inert]') ? valueOf(button) : undefined;
    if (id !== undefined) { emit<Owner>(root, { action: id }); options.onAction?.(id); }
  });
  return {
    get expanded() { return [...expanded]; },
    setExpanded(ids) {
      if (scope.destroyed) return;
      for (const group of groups()) { const value = valueOf(group); if (value === undefined) continue; group.open = ids.includes(value); if (group.open) closePeers(group); }
      report();
    },
    refresh() { if (scope.destroyed) return; follow(); report(); },
  };
}

/** Disabled native links cannot be disabled with ARIA alone. Preserve their original attributes for cleanup, then remove them from navigation/tab order. */
function guardDisabledRows(scope: CleanupScope, navigation: HTMLElement): void {
  const interactive = 'a,summary,button,input,select,textarea,[tabindex]';
  for (const disabled of navigation.querySelectorAll<HTMLElement>('[aria-disabled="true"]')) {
    // Plain text is no stop of the keyboard already, and a tabindex would let the pointer focus it.
    for (const element of [...disabled.matches(interactive) ? [disabled] : [], ...disabled.querySelectorAll<HTMLElement>(interactive)]) {
      remember(scope, element, ['href', 'tabindex', 'inert']);
      element.removeAttribute('href'); element.tabIndex = -1;
      if (element !== disabled) element.setAttribute('inert', '');
    }
  }
}
