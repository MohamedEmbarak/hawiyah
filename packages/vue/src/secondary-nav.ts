import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { PropType } from 'vue';
import type { IconName } from '@hawiyah/core';
import { isNavigationLinkCurrent, reserveStickySpace, revealNavigationRow } from '@hawiyah/core/internal';
import { externalAttributes, linkContent } from './link-content.js';
import { hasContent, needText, rootLabel } from './shared.js';
import type { PortalNavLink } from './portal-header.js';

export interface SecondaryNavItem extends PortalNavLink { /** Decorative icon name from the Hawiyah icon stylesheet, shown in the mobile variant. */ icon?: IconName }
/** The slot `item` draws the inside of a link between its icon and its badge: text and artwork, with the words of the label. */
export const SecondaryNav = defineComponent({
  name: 'HwSecondaryNav', inheritAttrs: false,
  props: {
    /** `mobile` is the bar of a phone: an icon over each label. */
    variant: String as PropType<'default' | 'mobile'>,
    items: { type: Array as PropType<readonly SecondaryNavItem[]>, required: true }, label: String,
    /** `scroll` keeps the links in one row, `wrap` puts what does not fit into more rows. Without it the row scrolls below
     * 48rem and wraps from there. The mobile variant always has one row. */
    overflow: String as PropType<'wrap' | 'scroll'>,
    /** `bottom` keeps the mobile variant at the lower edge of the window below 48rem. It is the last child of the element that
     * holds the whole page. */
    placement: String as PropType<'static' | 'bottom'>,
    /** Words after a link of another site, for a screen reader, such as "(opens in a new tab)". Required when an item is external. */
    externalLabel: String,
  },
  setup(props, { attrs, slots }) {
    const nav = ref<HTMLElement>(); let release: (() => void) | undefined;
    const reveal = () => revealNavigationRow(nav.value), reserve = () => { release?.(); release = props.placement === 'bottom' && nav.value ? reserveStickySpace(nav.value) : undefined; };
    onMounted(() => { reveal(); reserve(); }); onBeforeUnmount(() => release?.());
    watch(computed(() => props.items.find(isNavigationLinkCurrent)?.href), reveal, { flush: 'post' }); watch(() => props.placement, reserve, { flush: 'post' });
    return () => {
      const mobile = props.variant === 'mobile';
      return h('nav', mergeProps(attrs, { ref: nav, class: 'hw-secondary-nav', 'aria-label': rootLabel('SecondaryNav', props.label, attrs), 'data-variant': props.variant, 'data-overflow': props.overflow, 'data-placement': props.placement }), h('ul', {}, props.items.map((item, index) => {
        const current = isNavigationLinkCurrent(item), drawn = slots.item?.({ item, index, level: 1, current });
        return h('li', { key: item.href }, h('a', { href: item.href, ...externalAttributes(item.external), 'aria-current': current ? 'page' : undefined }, linkContent(h('span', {}, hasContent(drawn) ? drawn : item.label), {
          icon: mobile ? item.icon : undefined, corner: mobile && (current ? 'primary' : 'neutral'), badge: item.badge, badgeLabel: item.badgeLabel,
          externalLabel: item.external ? needText('SecondaryNav', 'externalLabel', props.externalLabel, 'a link is external') : undefined,
        })));
      })));
    };
  },
});
