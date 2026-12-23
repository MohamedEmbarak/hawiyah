// The list that NavigationDrawer and SideNavigation share. Internal: not exported from index.ts.
import { computed, getCurrentInstance, h, nextTick, onMounted, onUpdated, useId, watch } from 'vue';
import type { PropType, Slot, VNodeChild } from 'vue';
import { getNavigationGroupEntries } from '@hawiyah/core';
import type { NavigationItem } from '@hawiyah/core';
import { checkNavigationActions, followNavigationGroups, getNavigationEntries, getNavigationGroups, getNavigationItemKind, getOpenNavigationGroups, isNavigationCurrentShown, isNavigationGroupCurrent, isNavigationLinkCurrent, toggleNavigationGroup } from '@hawiyah/core/internal';
import { externalAttributes, linkContent } from './link-content.js';
import { hasContent, needText, useValue } from './shared.js';

type Row = Exclude<NavigationItem, { type: 'section' }>;

export const navigationListProps = {
  /** Ids of the open groups. The navigation then shows exactly these and asks for each change. */
  expanded: Array as PropType<readonly string[]>,
  /** Ids of the groups that are open at the start. Without it these are the groups with `expanded` and those around the
   * current page, and they follow it when it moves. */
  defaultExpanded: Array as PropType<readonly string[]>,
  /** At most one group of each level is open: opening one closes the others in the same change. */
  exclusive: Boolean,
  /** Words after a link of another site, for a screen reader, such as "(opens in a new tab)". Required when an entry is external. */
  externalLabel: String,
} as const;
export const navigationListEmits = {
  'update:expanded': (_expanded: string[]) => true,
  /** A press on an entry of the type `action`, with its id. */
  action: (_id: string) => true,
};
export interface NavigationListOptions { items: readonly NavigationItem[]; expanded?: readonly string[]; defaultExpanded?: readonly string[]; exclusive?: boolean; externalLabel?: string }

/** The list with the state of its groups. A component that can hide the list calls this outside of it, so that the state
 * stays. `render` draws the list; the slot `item` draws the inside of an entry between its icon and its badge. */
export function useNavigationList(component: string, props: NavigationListOptions, emit: { expanded(value: string[]): void; action(id: string): void }) {
  const id = `hw-${useId()}`, instance = getCurrentInstance()!;
  const groups = computed(() => getNavigationGroups(props.items));
  const model = useValue<readonly string[]>(() => props.expanded, props.defaultExpanded ?? getOpenNavigationGroups(groups.value, undefined, props.exclusive), value => emit.expanded([...value]));
  watch(groups, (next, before) => model.set(followNavigationGroups(next, before, model.asked(), (props.expanded ?? props.defaultExpanded) !== undefined, props.exclusive)));
  const open = computed(() => getOpenNavigationGroups(groups.value, model.value.value, props.exclusive));
  const currentShown = computed(() => isNavigationCurrentShown(groups.value, open.value));
  /** Without `next` the group is opened or closed: a second press in the same task turns the first one back. */
  const toggle = (group: string, next = !getOpenNavigationGroups(groups.value, model.asked(), props.exclusive).includes(group)) => model.set(toggleNavigationGroup(groups.value, model.asked(), group, next, props.exclusive));
  /** The browser opens a group by itself, for example when it finds text in it. An application that keeps its value changes no
   * prop, so no render closes the group again. */
  const toggled = (group: string, { currentTarget }: Event) => {
    const details = currentTarget as HTMLDetailsElement;
    if (details.open === open.value.includes(group)) return;
    toggle(group, details.open);
    void nextTick(() => { details.open = open.value.includes(group); });
  };
  const checkActions = () => { if (!instance.vnode.props?.onAction) checkNavigationActions(component, props.items, 'action'); };
  onMounted(checkActions); onUpdated(checkActions);

  /** `parent` is the group around the entries, `path` their position for ids, `level` counts the groups around them from 1. */
  interface Place { parent: string; path: string; inSection: boolean; level: number }
  function content(item: Row, index: number, { level }: Place, slot: Slot | undefined, externalLabel?: string): VNodeChild[] {
    const drawn = slot?.({ item, index, level, current: isNavigationGroupCurrent(item) }), own = hasContent(drawn);
    const label = h('span', { class: 'hw-navigation-drawer-label', lang: 'lang' in item ? item.lang : undefined }, own ? drawn : item.label);
    return linkContent(item.description && !own ? h('span', { class: 'hw-navigation-drawer-copy' }, [label, h('span', { class: 'hw-navigation-drawer-description' }, item.description)]) : label, { icon: item.icon, badge: item.badge, badgeLabel: item.badgeLabel, externalLabel });
  }
  function entries(items: readonly NavigationItem[], place: Place, heading: string, slot: Slot | undefined, attributes?: Record<string, unknown>): VNodeChild {
    return h('ul', attributes ?? {}, getNavigationEntries(items, place.inSection).map((item, index) => {
      if (item.type === 'section') {
        const headingId = item.label ? `${id}-${place.path}-${index}` : undefined;
        return h('li', { key: item.id, class: 'hw-navigation-section', 'data-hw-value': item.id }, [headingId && h(heading, { class: 'hw-navigation-section-heading', id: headingId }, item.label), entries(item.children, { ...place, path: `${place.path}-${index}`, inSection: true }, heading, slot, { 'aria-labelledby': headingId })]);
      }
      const kind = getNavigationItemKind(item), row = (externalLabel?: string) => content(item, index, place, slot, externalLabel), shown = open.value.includes(item.id);
      return h('li', { key: item.id, 'data-hw-value': item.id }, [
        item.type === 'action' && kind === 'action' ? h('button', { type: 'button', class: 'hw-navigation-drawer-row', onClick: () => emit.action(item.id) }, row())
          : item.type !== 'action' && kind === 'group' ? h('details', { class: 'hw-navigation-drawer-group', name: props.exclusive ? `${id}-${place.parent}` : undefined, open: shown, 'data-current': isNavigationGroupCurrent(item) ? 'true' : undefined, onToggle: (event: Event) => toggled(item.id, event) }, [
            h('summary', { class: 'hw-navigation-drawer-row', onClick: (event: MouseEvent) => { event.preventDefault(); toggle(item.id); } }, row()),
            entries(getNavigationGroupEntries<NavigationItem>(item), { ...place, parent: item.id, path: `${place.path}-${index}`, level: place.level + 1 }, heading, slot),
          ])
            : item.type !== 'action' && kind === 'link' ? h('a', { class: 'hw-navigation-drawer-row', href: item.href, ...externalAttributes(item.external), 'aria-current': isNavigationLinkCurrent(item) ? 'page' : undefined }, row(item.external ? needText(component, 'externalLabel', props.externalLabel, 'a link is external') : undefined))
              : h('span', { class: 'hw-navigation-drawer-row', 'aria-disabled': kind === 'disabled' ? 'true' : undefined }, row()),
      ]);
    }));
  }
  const render = (heading: string, slot?: Slot, listId?: string) => entries(props.items, { parent: '', path: 'section', inSection: false, level: 1 }, heading, slot, listId ? { id: listId } : undefined);
  return { render, currentShown };
}
