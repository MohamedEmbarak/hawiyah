import { defineComponent, h, mergeProps } from 'vue';
import type { PropType } from 'vue';
import type { IconName } from '@hawiyah/core';
import { Icon } from './icon.js';
import { rootLabel } from './shared.js';
import type { PortalNavLink } from './portal-header.js';

export interface SecondaryNavItem extends PortalNavLink { icon?: IconName }
export const SecondaryNav = defineComponent({
  name: 'HwSecondaryNav', inheritAttrs: false,
  props: { variant: { type: String as PropType<'default' | 'mobile'>, default: 'default' }, items: { type: Array as PropType<readonly SecondaryNavItem[]>, required: true }, label: String },
  setup(props, { attrs }) { return () => h('nav', mergeProps(attrs, { class: 'hw-secondary-nav', 'aria-label': rootLabel('SecondaryNav', props.label, attrs), 'data-variant': props.variant }), h('ul', {}, props.items.map(item => h('li', { key: item.href }, h('a', { href: item.href, 'aria-current': item.current ? 'page' : undefined }, [props.variant === 'mobile' && item.icon && h(Icon, { name: item.icon }), h('span', {}, item.label)]))))); },
});
