import { defineComponent, h, mergeProps, ref } from "vue";
import type { PropType, SlotsType } from "vue";
import type { HeadingLevel } from "@hawiyah/core";
import { Icon } from "./icon.js";
import { headingTag, needText, optionalText, useBrandName } from "./shared.js";
import type { PlainSlot } from "./shared.js";
import type { PortalNavLink } from "./portal-header.js";

export interface PortalFooterLink extends PortalNavLink { external?: boolean }
export interface PortalFooterGroup { title: string; links: readonly PortalFooterLink[] }
export const PortalFooter = defineComponent({
  name: "HwPortalFooter", inheritAttrs: false,
  props: {
    brand: String, brandLabel: String, description: String, copyright: String,
    links: { type: Array as PropType<readonly PortalFooterLink[]>, default: () => [] },
    groups: { type: Array as PropType<readonly PortalFooterGroup[]>, default: () => [] },
    legalLinks: { type: Array as PropType<readonly PortalFooterLink[]>, default: () => [] },
    navigationLabel: String,
    legalLinksLabel: String,
    supportLabel: String,
    externalLabel: String,
    /** Level of the headings of the link lists and of the support section, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
  },
  slots: Object as SlotsType<{ brand?: PlainSlot; support?: PlainSlot; partners?: PlainSlot; default?: PlainSlot }>,
  setup(props, { attrs, slots }) {
    const brand = ref<HTMLElement>();
    useBrandName("PortalFooter", () => brand.value);
    const linkList = (items: readonly PortalFooterLink[]) => h('ul', {class:'hw-portal-footer-links'}, items.map((link,index) => { const external = link.external ? needText('PortalFooter','externalLabel',props.externalLabel) : undefined; return h('li', {key:index}, h('a', {class:'hw-link',href:link.href,target:link.external?'_blank':undefined,rel:link.external?'noopener noreferrer':undefined}, [link.label,link.external && h(Icon,{class:'hw-portal-footer-external',name:'link-square-02',size:'sm'}),external && h('span',{class:'hw-sr-only'},' '+external)])); }));
    return () => h('footer',mergeProps(attrs,{class:'hw-portal-footer'}),[
      h('div',{class:'hw-portal-footer-main'},[
        (optionalText(props.brand) || props.description || slots.brand) && h('div',{class:'hw-portal-footer-brand'},[(slots.brand || optionalText(props.brand)) && h('div',{ref:brand,class:'hw-portal-footer-brand-marks',role:optionalText(props.brandLabel)?'group':undefined,'aria-label':optionalText(props.brandLabel)},[slots.brand?.(),optionalText(props.brand) && h('strong',{},props.brand)]),props.description && h('p',{},props.description)]),
        props.links.length > 0 && h('nav',{class:'hw-portal-footer-group','aria-label':needText('PortalFooter','navigationLabel',props.navigationLabel,'links are given')},[optionalText(props.navigationLabel) && h(headingTag(props.headingLevel,2),{},props.navigationLabel),linkList(props.links)]),
        ...props.groups.filter(group=>group.links.length>0).map((group,index)=>h('nav',{class:'hw-portal-footer-group','aria-label':group.title,key:index},[h(headingTag(props.headingLevel,2),{},group.title),linkList(group.links)])),
        slots.support && h('section',{class:'hw-portal-footer-support','aria-label':needText('PortalFooter','supportLabel',props.supportLabel,'support content is given')},[optionalText(props.supportLabel) && h(headingTag(props.headingLevel,2),{},props.supportLabel),h('div',{class:'hw-portal-footer-support-content'},slots.support())]),
        slots.default && h('div',{class:'hw-portal-footer-extra'},slots.default()),
      ]),
      (props.copyright || props.legalLinks.length || slots.partners) && h('div',{class:'hw-portal-footer-bottom'},[
        props.copyright && h('small',{},props.copyright),
        props.legalLinks.length>0 && h('nav',{class:'hw-portal-footer-legal','aria-label':needText('PortalFooter','legalLinksLabel',props.legalLinksLabel,'legalLinks are given')},linkList(props.legalLinks)),
        slots.partners && h('div',{class:'hw-portal-footer-partners'},slots.partners()),
      ]),
    ]);
  },
});
