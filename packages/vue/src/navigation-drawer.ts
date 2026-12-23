import { computed, defineComponent, h, provide, ref } from 'vue';
import type { PropType } from 'vue';
import type { HeadingLevel, NavigationItem } from '@hawiyah/core';
import { whenLinkFollowed } from '@hawiyah/core/internal';
import { Drawer } from './drawer.js';
import { navigationListEmits, navigationListProps, useNavigationList } from './navigation-list.js';
import { drawerOwner, headingTag, needText } from './shared.js';

/** One entry of NavigationDrawer and SideNavigation, as in core: a link, a group with `children`, a section or an action. */
export type NavigationDrawerItem = NavigationItem;
export const NavigationDrawer = defineComponent({
  name: 'HwNavigationDrawer', inheritAttrs: false,
  props: {
    title: { type: String, required: true }, items: { type: Array as PropType<readonly NavigationDrawerItem[]>, required: true },
    navigationLabel: { type: String, required: true }, closeLabel: String,
    open: { type: Boolean, default: undefined }, defaultOpen: Boolean, closeOnBackdrop: { type: Boolean, default: true },
    side: { type: String as PropType<'start' | 'end'>, default: 'start' }, description: String,
    /** White is for a dark or busy page behind the drawer, grey for a light one. */
    surface: String as PropType<'default' | 'muted'>,
    /** Level of the title, 1 to 6 (default 2). The headings of sections stand one level below it. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
    ...navigationListProps,
  },
  emits: { 'update:open': (_value: boolean) => true, ...navigationListEmits },
  setup(props, { attrs, slots, emit, expose }) {
    provide(drawerOwner, 'NavigationDrawer');
    const drawer = ref<{ show(trigger?: HTMLElement | Event): void; close(): void; element: HTMLDialogElement }>();
    expose({ show: (trigger?: HTMLElement | Event) => drawer.value?.show(trigger), close: () => drawer.value?.close(), element: computed(() => drawer.value?.element) });
    const list = useNavigationList('NavigationDrawer', props, { expanded: value => emit('update:expanded', value), action: id => emit('action', id) });
    return () => h(Drawer, { ...attrs,
      ref: drawer, title: props.title, description: props.description, headingLevel: props.headingLevel, open: props.open, defaultOpen: props.defaultOpen,
      closeLabel: props.closeLabel, closeOnBackdrop: props.closeOnBackdrop, side: props.side, class: ['hw-navigation-drawer', attrs.class], 'data-surface': props.surface,
      'onUpdate:open': (value: boolean) => emit('update:open', value),
    }, {
      trigger: slots.trigger, footer: slots.footer,
      default: ({ close }: { close: () => void }) => [
        slots.user && h('div', { class: 'hw-navigation-drawer-user' }, slots.user()),
        h('nav', { class: 'hw-navigation-drawer-nav', 'aria-label': needText('NavigationDrawer', 'navigationLabel', props.navigationLabel), onClick: (event: MouseEvent) => whenLinkFollowed(event, event.currentTarget as Element, close) }, [list.render(headingTag(props.headingLevel, 2, 1), slots.item)]),
      ],
    });
  },
});
