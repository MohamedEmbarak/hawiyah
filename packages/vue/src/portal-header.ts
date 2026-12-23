import { defineComponent, h, mergeProps, onMounted, onBeforeUnmount, ref, useId } from "vue";
import type { PropType, SlotsType } from "vue";
import { getFragmentHref, getPortalBranchSummary } from "@hawiyah/core/internal";
import type { HeadingLevel } from "@hawiyah/core";
import { headingTag, needText, optionalText, useBrandName, useFragmentLinks, useValue } from "./shared.js";
import type { PlainSlot } from "./shared.js";

export interface PortalNavLink {
  label: string;
  href: string;
  current?: boolean;
}
export interface PortalNavItem extends PortalNavLink { groups?: readonly { label?: string; links: readonly PortalNavLink[] }[] }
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
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{ notice?: PlainSlot; brand?: PlainSlot; actions?: PlainSlot; default?: PlainSlot }>,
  setup(props, { attrs, slots, emit }) {
    const id = useId(); const open = useValue(() => props.open, props.defaultOpen, value => emit("update:open", value));
    const root = ref<HTMLElement>(); const trigger = ref<HTMLButtonElement>();
    const branch = ref<HTMLDetailsElement>(); const skip = ref<HTMLAnchorElement>(); const brand = ref<HTMLElement>();
    useFragmentLinks(() => [skip.value]);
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
    const link = (item: PortalNavLink, className?: string) => h('a', {
      href: item.href, class: className,
      'aria-current': item.current ? 'page' : undefined, onClick: close,
    }, item.label);
    function navigationItem(item: PortalNavItem) {
      const groups = item.groups?.filter(group => group.links.length);
      if (!groups?.length) return h('li', { key: item.href }, link(item));
      const childCurrent = groups.some(group => group.links.some(child => child.current));
      const current = item.current || childCurrent;
      return h('li', { key: item.href }, h('details', {
        class: 'hw-portal-branch', 'data-hw-portal-branch': '', 'data-current': current || undefined,
        'data-branch-href': item.href, open: Boolean(branch.value?.isConnected && branch.value.dataset.branchHref === item.href),
      }, [
        h('summary', { onClick(event: MouseEvent) {
          event.preventDefault();
          const details = (event.currentTarget as HTMLElement).parentElement as HTMLDetailsElement;
          branch.value = details === branch.value ? undefined : details;
          pressed = null;
        } }, item.label),
        h('div', { class: 'hw-portal-branch-panel' }, [
          link({...item, current: item.current && !childCurrent}, 'hw-link hw-portal-branch-overview'),
          ...groups.map(group => h('section', { class: 'hw-portal-branch-group' }, [
            group.label && h(headingTag(props.headingLevel, 2), group.label),
            h('ul', group.links.map(child => h('li', { key: child.href }, link(child, 'hw-link')))),
          ])),
        ]),
      ]));
    }
    return () =>
      h("header", mergeProps(attrs, { class: "hw-portal-header", ref: root,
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
        props.mainId && h('a', { ref: skip, class: 'hw-skip-link', href: getFragmentHref(props.mainId) }, needText("PortalHeader", "skipLabel", props.skipLabel, "mainId is set")),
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
        props.links.length > 0 && h('button', { ref: trigger, type: 'button', class: 'hw-button hw-portal-menu-toggle', 'aria-expanded': open.value.value, 'aria-controls': props.navigationId ?? `${id}-navigation`, onClick: () => { branch.value = undefined; open.set(!open.value.value); } }, [h('span', { class: 'hw-icon', 'data-icon': open.value.value ? 'cancel-01' : 'menu-01', 'aria-hidden': 'true' }), needText('PortalHeader', 'menuLabel', props.menuLabel)]),
        props.links.length > 0 && h(
          "nav",
          { id: props.navigationId ?? `${id}-navigation`, "aria-label": needText("PortalHeader", "navigationLabel", props.navigationLabel), 'data-open': String(open.value.value) },
          h('ul', props.links.map(navigationItem)),
        ),
        slots.actions &&
          h("div", { class: "hw-portal-header-actions" }, slots.actions()),
        slots.default?.(),
      ]);
  },
});
