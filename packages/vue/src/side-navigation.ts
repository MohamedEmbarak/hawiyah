import { computed, defineComponent, h, mergeProps, onMounted, ref, useId, watch } from 'vue';
import type { PropType } from 'vue';
import type { HeadingLevel } from '@hawiyah/core';
import { foldNavigation, getNavigationCurrentId, revealNavigationCurrent } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import type { NavigationDrawerItem } from './navigation-drawer.js';
import { navigationListEmits, navigationListProps, useNavigationList } from './navigation-list.js';
import { headingTag, needText, rootLabel, useValue } from './shared.js';

/** SideNavigation takes the NavigationDrawer item model, so one array feeds both components. */
export type SideNavigationItem = NavigationDrawerItem;
export const SideNavigation = defineComponent({
  name: 'HwSideNavigation', inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly NavigationDrawerItem[]>, required: true },
    /** Name of the landmark, and with `collapsible` the text of the button. An aria-label or aria-labelledby names it instead. */
    label: String,
    /** From 64rem the navigation sticks and scrolls inside its own box. */
    sticky: Boolean,
    /** White is for a dark or busy page around the navigation, grey for a light one. */
    surface: String as PropType<'default' | 'muted'>,
    /** Level of the headings of sections, 1 to 6 (default 2). */
    headingLevel: Number as PropType<HeadingLevel>,
    /** Below 64rem the list folds behind a button that shows `label`. From 64rem it always stands open. */
    collapsible: Boolean,
    /** Whether a collapsible navigation is unfolded. */
    open: { type: Boolean, default: undefined }, defaultOpen: Boolean,
    ...navigationListProps,
  },
  emits: { 'update:open': (_value: boolean) => true, ...navigationListEmits },
  setup(props, { attrs, slots, emit }) {
    const id = `hw-${useId()}`, nav = ref<HTMLElement>(), body = ref<HTMLElement>(), toggle = ref<HTMLButtonElement>();
    const list = useNavigationList('SideNavigation', props, { expanded: value => emit('update:expanded', value), action: item => emit('action', item) });
    const { value: open, asked, set } = useValue(() => props.open, props.defaultOpen, value => emit('update:open', value));
    // Browser only: the current link comes into view inside the navigation's own scroll box, after mount, when the current page
    // changes and when what hides it opens. In a low window header, list and footer scroll together, so the box is the nav itself.
    const reveal = () => { if (list.currentShown.value && !revealNavigationCurrent(body.value)) revealNavigationCurrent(nav.value); };
    onMounted(reveal);
    watch([computed(() => getNavigationCurrentId(props.items)), list.currentShown, open], reveal, { flush: 'post' });
    const fold = (event: Event) => { if (props.collapsible && open.value) foldNavigation(event, nav.value!, toggle.value, () => set(false)); };
    return () => {
      const { collapsible } = props, regions = Boolean(slots.header || slots.footer), heading = headingTag(props.headingLevel, 2);
      const part = (region: string) => ({ class: `hw-side-navigation-${region}`, id: collapsible ? `${id}-${region}` : undefined });
      return h('nav', mergeProps({ class: 'hw-side-navigation hw-navigation-drawer-nav' }, attrs, {
        ref: nav, 'aria-label': rootLabel('SideNavigation', props.label, attrs), 'data-sticky': props.sticky ? 'true' : undefined, 'data-surface': props.surface,
        ...(collapsible ? { 'data-collapsible': 'true', 'data-open': String(open.value), onClick: fold, onKeydown: fold } : {}),
      }), [
        collapsible && h('button', { ref: toggle, type: 'button', class: 'hw-button hw-side-navigation-toggle', 'data-variant': 'secondary', 'aria-expanded': open.value, 'aria-controls': [slots.header && `${id}-header`, `${id}-body`, slots.footer && `${id}-footer`].filter(Boolean).join(' '), onClick: () => set(!asked()) }, [h(Icon, { name: 'menu-01' }), needText('SideNavigation', 'label', props.label, 'collapsible is set')]),
        slots.header && h('div', part('header'), slots.header()),
        regions ? h('div', { ref: body, ...part('body') }, [list.render(heading, slots.item)]) : list.render(heading, slots.item, collapsible ? `${id}-body` : undefined),
        slots.footer && h('div', part('footer'), slots.footer()),
      ]);
    };
  },
});
