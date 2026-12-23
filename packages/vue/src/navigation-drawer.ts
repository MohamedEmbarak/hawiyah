import { computed, defineComponent, h, provide, ref } from 'vue';
import type { PropType, VNodeChild } from 'vue';
import { drawerLook, modalEmits } from './dialog-frame.js';
import { dialogProps } from './dialog.js';
import { Drawer } from './drawer.js';
import { Icon } from './icon.js';
import { drawerOwner, needText } from './shared.js';

import { getNavigationGroupEntries } from '@hawiyah/core';
import { getNavigationItemKind, isLinkNavigationHandled, isNavigationGroupOpen } from '@hawiyah/core/internal';
import type { NavigationItem } from '@hawiyah/core';

/** One entry of NavigationDrawer and SideNavigation: the fields of core NavigationItem. */
export interface NavigationDrawerItem extends NavigationItem { children?: readonly NavigationDrawerItem[] }
function label(item: NavigationDrawerItem): VNodeChild[] {
  return [item.icon && h(Icon, { name: item.icon }), h('span', { class: 'hw-navigation-drawer-label' }, item.label)];
}
/** The list of NavigationDrawer and SideNavigation (internal; not exported from the package entry). A group's open
 * attribute is the pure isNavigationGroupOpen value: Vue patches it only when that value changes, so the reader's toggles stand. */
export function navigationList(items: readonly NavigationDrawerItem[]): VNodeChild {
  return h('ul', {}, items.map(item => {
    const kind = getNavigationItemKind(item);
    return h('li', { key: item.id, 'data-hw-value': item.id }, [
      kind === 'disabled' ? h('span', { class: 'hw-navigation-drawer-row', 'aria-disabled': 'true' }, label(item))
        : kind === 'group' ? h('details', { class: 'hw-navigation-drawer-group', open: isNavigationGroupOpen(item) }, [h('summary', { class: 'hw-navigation-drawer-row' }, label(item)), navigationList(getNavigationGroupEntries(item))])
          : kind === 'link' ? h('a', { class: 'hw-navigation-drawer-row', href: item.href, 'aria-current': item.current ? 'page' : undefined }, label(item))
            : h('span', { class: 'hw-navigation-drawer-row' }, label(item)),
    ]);
  }));
}
export const NavigationDrawer = defineComponent({
  name: 'HwNavigationDrawer', inheritAttrs: false,
  props: {
    ...dialogProps, items: { type: Array as PropType<readonly NavigationDrawerItem[]>, required: true },
    navigationLabel: { type: String, required: true }, side: { type: String as PropType<'start' | 'end'>, default: 'start' }, surface: drawerLook.surface,
  },
  emits: modalEmits,
  setup(props, { attrs, slots, emit, expose }) {
    provide(drawerOwner, 'NavigationDrawer');
    const drawer = ref<{ show(trigger?: HTMLElement | Event): void; close(): void; element: HTMLDialogElement }>();
    expose({ show: (trigger?: HTMLElement | Event) => drawer.value?.show(trigger), close: () => drawer.value?.close(), element: computed(() => drawer.value?.element) });
    const own = () => { const { items: _items, navigationLabel: _label, ...drawerProps } = props; return drawerProps; };
    return () => h(Drawer, { ...attrs, ...own(), ref: drawer, class: ['hw-navigation-drawer', attrs.class],
      'onUpdate:open': (value: boolean) => emit('update:open', value), onOpenChangeComplete: (value: boolean) => emit('openChangeComplete', value),
    }, {
      trigger: slots.trigger, footer: slots.footer,
      default: ({ close }: { close: () => void }) => [
        slots.user && h('div', { class: 'hw-navigation-drawer-user' }, slots.user()),
        h('nav', { class: 'hw-navigation-drawer-nav', 'aria-label': needText('NavigationDrawer', 'navigationLabel', props.navigationLabel), onClick: (event: MouseEvent) => {
          const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
          if (!link || !(event.currentTarget as Element).contains(link) || link.closest('[aria-disabled="true"], [inert]')) return;
          if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
          // A timer, not a microtask: during a user click a microtask runs as soon as this listener returns, before listeners on ancestors.
          setTimeout(() => { if ((!event.defaultPrevented || isLinkNavigationHandled(event)) && link.isConnected) close(); });
        } }, [navigationList(props.items)]),
      ],
    });
  },
});
