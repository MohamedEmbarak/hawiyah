import { defineComponent, h, mergeProps, useId } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import type { HeadingLevel } from '@hawiyah/core';
import { hasExternalLink } from '@hawiyah/core/internal';
import { Breadcrumb } from './breadcrumb.js';
import type { BreadcrumbItem } from './breadcrumb.js';
import { PortalHeader } from './portal-header.js';
import { PortalFooter } from './portal-footer.js';
import { needText } from './shared.js';
import type { PortalFooterGroup, PortalFooterLink } from './portal-footer.js';
import type { PortalNavItem } from './portal-header.js';
import type { SecondaryNavItem } from './secondary-nav.js';
import { SecondaryNav } from './secondary-nav.js';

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
  externalLabel?: string; headingLevel?: HeadingLevel;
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
    skipLabel: String,
    menuLabel: String, navigationLabel: { type: String, required: true },
    secondaryLabel: String, breadcrumbLabel: String, footerLabel: String,
    /** Words after a link of another site in header, secondary navigation and footer, for a screen reader, such as "(opens in a
     * new tab)". Required when one of them has such a link. */
    externalLabel: String,
    footerProps: Object as PropType<PortalLayoutFooterProps>,
  },
  setup(props, { attrs, slots }) {
    const id = useId();
    /** The words for the external links of a part, asked for under the name of the layout. */
    const external = (words: string | undefined, ...lists: Parameters<typeof hasExternalLink>[0][]) => lists.some(hasExternalLink) ? needText('PortalLayout', 'externalLabel', words, 'a link is external') : undefined;
    return () => { const mainId = props.mainId ?? `${id}-main`; return h('div', mergeProps(attrs, { class: 'hw-portal-layout', dir: props.dir }), [
      h(PortalHeader, { ...props.headerProps, brand: props.brand, brandLabel: props.brandLabel, mainId, skipLabel: needText('PortalLayout', 'skipLabel', props.skipLabel), menuLabel: needText('PortalLayout', 'menuLabel', props.menuLabel), navigationLabel: props.navigationLabel, externalLabel: external(props.externalLabel, props.headerProps?.links) }, { brand: slots.brand, notice: slots.notice, actions: slots.actions }),
      props.secondaryNavigation.length > 0 && h(SecondaryNav, { items: props.secondaryNavigation, label: needText('PortalLayout', 'secondaryLabel', props.secondaryLabel, 'secondaryNavigation is given') as string, externalLabel: external(props.externalLabel, props.secondaryNavigation) }),
      h('main', { id: mainId, tabindex: -1, class: 'hw-portal-layout-main hw-container' }, [props.breadcrumbs.length > 0 && h(Breadcrumb, { items: props.breadcrumbs, label: needText('PortalLayout', 'breadcrumbLabel', props.breadcrumbLabel, 'breadcrumbs are given') as string }), slots.default?.()]),
      h(PortalFooter, { brand: props.brand, brandLabel: props.brandLabel, ...props.footerProps, externalLabel: external(props.footerProps?.externalLabel || props.externalLabel, props.footerProps?.links, props.footerProps?.groups, props.footerProps?.legalLinks), navigationLabel: props.footerProps?.links?.length ? needText('PortalLayout', 'footerLabel', props.footerLabel, 'footer links are given') : undefined }, { brand: slots.brand, support: slots.support, partners: slots.partners, default: slots.footer }),
    ]); };
  },
});
