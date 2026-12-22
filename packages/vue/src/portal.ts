import { defineComponent, h, mergeProps, useId } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import type { HeadingLevel } from '@hawiyah/core';
import { Breadcrumb } from './display.js';
import type { BreadcrumbItem } from './display.js';
import { PortalHeader, PortalFooter } from './patterns.js';
import { needText, rootLabel } from './shared.js';
import type { PortalFooterGroup, PortalFooterLink, PortalNavItem, PortalNavLink } from './patterns.js';

export interface SecondaryNavItem extends PortalNavLink { icon?: string }
export const SecondaryNav = defineComponent({
  name: 'HwSecondaryNav', inheritAttrs: false,
  props: { variant: { type: String as PropType<'default' | 'mobile'>, default: 'default' }, items: { type: Array as PropType<readonly SecondaryNavItem[]>, required: true }, label: String },
  setup(props, { attrs }) { return () => h('nav', mergeProps(attrs, { class: 'hw-secondary-nav', 'aria-label': rootLabel('SecondaryNav', props.label, attrs), 'data-variant': props.variant }), h('ul', {}, props.items.map(item => h('li', { key: item.href }, h('a', { href: item.href, 'aria-current': item.current ? 'page' : undefined }, [props.variant === 'mobile' && item.icon && h('span', {class:'hw-icon', 'data-icon':item.icon, 'aria-hidden':'true'}), h('span', {}, item.label)]))))); },
});
/** The header of PortalLayout takes the props of PortalHeader; the brand, its name and the texts below are those of the
 * layout, and the notice and the actions are slots. */
export interface PortalLayoutHeaderProps extends HTMLAttributes {
  homeHref?: string; links?: readonly PortalNavItem[]; navigationId?: string;
  open?: boolean; defaultOpen?: boolean; 'onUpdate:open'?: (open: boolean) => void;
  headingLevel?: HeadingLevel;
}
/** The footer of PortalLayout takes the props of PortalFooter; `footerLabel` of the layout names `links`, and the support,
 * partners and further content are the slots support, partners and footer. */
export interface PortalLayoutFooterProps extends HTMLAttributes {
  brand?: string; brandLabel?: string; description?: string; copyright?: string;
  links?: readonly PortalFooterLink[]; groups?: readonly PortalFooterGroup[];
  legalLinks?: readonly PortalFooterLink[]; legalLinksLabel?: string; supportLabel?: string;
  externalLabel: string; headingLevel?: HeadingLevel;
}
export const PortalLayout = defineComponent({
  name: 'HwPortalLayout', inheritAttrs: false,
  props: {
    brand: String, brandLabel: String,
    headerProps: Object as PropType<PortalLayoutHeaderProps>,
    secondaryNavigation: { type: Array as PropType<readonly SecondaryNavItem[]>, default: () => [] },
    breadcrumbs: { type: Array as PropType<readonly BreadcrumbItem[]>, default: () => [] },
    mainId: String,
    dir: String as PropType<'rtl' | 'ltr' | 'auto'>,
    skipLabel: { type: String, required: true },
    menuLabel: { type: String, required: true }, navigationLabel: { type: String, required: true },
    secondaryLabel: String, breadcrumbLabel: String, footerLabel: String,
    footerProps: { type: Object as PropType<PortalLayoutFooterProps>, required: true },
  },
  setup(props, { attrs, slots }) {
    const id = useId();
    return () => { const mainId = props.mainId ?? `${id}-main`; return h('div', mergeProps(attrs, { class: 'hw-portal-layout', dir: props.dir }), [
      h(PortalHeader, { ...props.headerProps, brand: props.brand, brandLabel: props.brandLabel, mainId, skipLabel: props.skipLabel, menuLabel: props.menuLabel, navigationLabel: props.navigationLabel }, { brand: slots.brand, notice: slots.notice, actions: slots.actions }),
      props.secondaryNavigation.length > 0 && h(SecondaryNav, { items: props.secondaryNavigation, label: needText('PortalLayout', 'secondaryLabel', props.secondaryLabel, 'secondaryNavigation is given') as string }),
      h('main', { id: mainId, tabindex: -1, class: 'hw-portal-layout-main hw-container' }, [props.breadcrumbs.length > 0 && h(Breadcrumb, { items: props.breadcrumbs, label: needText('PortalLayout', 'breadcrumbLabel', props.breadcrumbLabel, 'breadcrumbs are given') as string }), slots.default?.()]),
      h(PortalFooter, { brand: props.brand, brandLabel: props.brandLabel, ...props.footerProps, externalLabel: needText('PortalLayout', 'footerProps.externalLabel', props.footerProps?.externalLabel) as string, navigationLabel: props.footerProps?.links?.length ? needText('PortalLayout', 'footerLabel', props.footerLabel, 'footer links are given') : undefined }, { brand: slots.brand, support: slots.support, partners: slots.partners, default: slots.footer }),
    ]); };
  },
});
