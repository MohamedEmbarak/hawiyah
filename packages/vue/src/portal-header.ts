import { defineComponent, h, mergeProps, onMounted, onBeforeUnmount, ref, useId } from "vue";
import type { PropType, VNodeChild } from "vue";
import { getPortalBranchSummary, isNavigationLinkCurrent } from "@hawiyah/core/internal";
import type { HeadingLevel, NavigationLink } from "@hawiyah/core";
import { Icon } from "./icon.js";
import { externalAttributes, linkContent } from "./link-content.js";
import { hasContent, headingTag, needText, optionalText, useBrandName, useValue } from "./shared.js";
import { SkipLinkAnchor } from "./skip-link.js";

/** A link of the header or of a SecondaryNav. The badge stands at its end; `badgeLabel` is what a screen reader reads in its place. */
export interface PortalNavLink extends Pick<NavigationLink, 'label' | 'href' | 'current' | 'external' | 'badge' | 'badgeLabel'> {}
export interface PortalNavItem extends PortalNavLink { groups?: readonly { label?: string; links: readonly PortalNavLink[] }[] }
/** The slot `item` draws the inside of a link in an open branch, before its badge: text and artwork, with the words of the label. */
export const PortalHeader = defineComponent({
  name: "HwPortalHeader",
  inheritAttrs: false,
  props: {
    brand: String,
    brandLabel: String,
    homeHref: { type: String, default: "/" },
    links: {
      type: Array as PropType<readonly PortalNavItem[]>,
      default: () => [],
    },
    navigationLabel: { type: String, required: true },
    menuLabel: String,
    navigationId: String,
    mainId: String,
    skipLabel: String,
    /** Open state of the navigation below 48rem (v-model:open); `defaultOpen` is the uncontrolled start. */
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    /** Level of the group labels in a branch of the navigation, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
    /** Words after a link of another site, for a screen reader, such as "(opens in a new tab)". Required when a link is external. */
    externalLabel: String,
  },
  emits: { "update:open": (_value: boolean) => true },
  setup(props, { attrs, slots, emit }) {
    const id = useId(); const open = useValue(() => props.open, props.defaultOpen, value => emit("update:open", value));
    const root = ref<HTMLElement>(); const trigger = ref<HTMLButtonElement>();
    // `branchHref` is the address of the open branch: an element that shows another link after a change of the list is closed.
    const branch = ref<HTMLDetailsElement>(); const brand = ref<HTMLElement>(); let branchHref: string | undefined;
    useBrandName("PortalHeader", () => brand.value);
    const close = () => { branch.value = undefined; open.set(false); };
    // A press on a branch heading closes nothing by itself: the click on that heading opens it and closes
    // the others, so the heading does not move away between the press and the click.
    let pressed: HTMLElement | null = null;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      pressed = getPortalBranchSummary(event.target, root.value);
      if (pressed) return;
      if (!branch.value?.contains(target)) branch.value = undefined;
      if (!root.value?.contains(target)) open.set(false);
    };
    const cancel = () => { pressed = null; };
    onMounted(() => { root.value?.ownerDocument.addEventListener('pointerdown', outside); root.value?.ownerDocument.addEventListener('pointercancel', cancel); });
    onBeforeUnmount(() => { root.value?.ownerDocument.removeEventListener('pointerdown', outside); root.value?.ownerDocument.removeEventListener('pointercancel', cancel); });
    /** `place` is there for a link of a branch: its position in its group, which the slot receives. */
    const link = (item: PortalNavLink, className = 'hw-link', place?: number) => {
      const current = isNavigationLinkCurrent(item), drawn = place === undefined ? undefined : slots.item?.({ item, index: place, level: 2, current });
      return h('a', { href: item.href, ...externalAttributes(item.external), class: className, 'aria-current': current ? 'page' : undefined, onClick: close }, linkContent(hasContent(drawn) ? drawn as VNodeChild : item.label, {
        badge: item.badge, badgeLabel: item.badgeLabel, externalLabel: item.external ? needText('PortalHeader', 'externalLabel', props.externalLabel, 'a link is external') : undefined,
      }));
    };
    function navigationItem(item: PortalNavItem) {
      const groups = item.groups?.filter(group => group.links.length);
      if (!groups?.length) return h('li', { key: item.href }, link(item));
      const childCurrent = groups.some(group => group.links.some(isNavigationLinkCurrent));
      const current = isNavigationLinkCurrent(item) || childCurrent;
      return h('li', { key: item.href }, h('details', {
        class: 'hw-portal-branch', 'data-hw-portal-branch': '', 'data-current': current || undefined,
        open: Boolean(branch.value?.isConnected && branchHref === item.href),
      }, [
        h('summary', { onClick(event: MouseEvent) {
          event.preventDefault();
          const details = (event.currentTarget as HTMLElement).parentElement as HTMLDetailsElement;
          branchHref = item.href; branch.value = details === branch.value ? undefined : details;
          pressed = null;
        } }, linkContent(item.label, { badge: item.badge, badgeLabel: item.badgeLabel })),
        h('div', { class: 'hw-portal-branch-panel' }, [
          link({...item, current: item.current && !childCurrent}, 'hw-link hw-portal-branch-overview'),
          ...groups.map(group => h('section', { class: 'hw-portal-branch-group' }, [
            group.label && h(headingTag(props.headingLevel, 2), group.label),
            h('ul', group.links.map((child, index) => h('li', { key: child.href }, link(child, undefined, index)))),
          ])),
        ]),
      ]));
    }
    return () => {
      const skip = props.mainId ? needText("PortalHeader", "skipLabel", props.skipLabel, "mainId is set") : undefined;
      return h("header", mergeProps(attrs, { class: "hw-portal-header", ref: root,
        onKeydown: (event: KeyboardEvent) => {
          pressed = null;
          if (event.defaultPrevented || event.key !== 'Escape') return;
          if (branch.value?.isConnected) {
            event.preventDefault(); event.stopPropagation();
            const summary = branch.value.querySelector<HTMLElement>(':scope > summary');
            branch.value = undefined; summary?.focus();
          } else if (open.value.value) {
            event.preventDefault(); event.stopPropagation(); close(); trigger.value?.focus();
          }
        },
        onFocusout: (event: FocusEvent) => {
          const target = (event.relatedTarget ?? root.value?.ownerDocument.activeElement) as Node | null;
          if (!pressed?.contains(target) && !branch.value?.contains(target)) branch.value = undefined;
          if (!root.value?.contains(target)) open.set(false);
        },
      }), [
        props.mainId && h(SkipLinkAnchor, { targetId: props.mainId }, () => skip),
        // Application content (an official-site notice): no text contract, no role and no aria attribute.
        slots.notice && h("div", { class: "hw-portal-notice" }, slots.notice()),
        // The brand is application content: artwork in the brand slot, text in the brand prop, or both.
        h(
          props.homeHref ? "a" : "div",
          {
            ref: brand,
            href: props.homeHref || undefined,
            class: "hw-portal-brand",
            role: !props.homeHref && optionalText(props.brandLabel) ? "img" : undefined,
            "aria-label": optionalText(props.brandLabel),
          },
          [slots.brand?.(), optionalText(props.brand) && h("span", {}, props.brand)],
        ),
        props.links.length > 0 && h('button', { ref: trigger, type: 'button', class: 'hw-button hw-portal-menu-toggle', 'aria-expanded': open.value.value, 'aria-controls': props.navigationId ?? `${id}-navigation`, onClick: () => { branch.value = undefined; open.set(!open.asked()); } }, [h(Icon, { name: open.value.value ? 'cancel-01' : 'menu-01' }), needText('PortalHeader', 'menuLabel', props.menuLabel)]),
        props.links.length > 0 && h(
          "nav",
          { id: props.navigationId ?? `${id}-navigation`, "aria-label": needText("PortalHeader", "navigationLabel", props.navigationLabel), 'data-open': String(open.value.value) },
          h('ul', props.links.map(navigationItem)),
        ),
        slots.actions &&
          h("div", { class: "hw-portal-header-actions" }, slots.actions()),
        slots.default?.(),
      ]);
    };
  },
});
