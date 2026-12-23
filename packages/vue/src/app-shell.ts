import { defineComponent, h, mergeProps, ref, useId, watch } from "vue";
import type { PropType } from "vue";
import { layoutStyles } from "@hawiyah/core";
import type { AppShellSticky, LayoutElement } from "@hawiyah/core";
import { getFragmentHref, getLayoutAttributes, observeAppShell } from "@hawiyah/core/internal";
import { hasContent, needText, optionalText, useFragmentLinks } from "./shared.js";
import { layoutProps } from "./layout.js";

/** The frame of a page. The regions follow in the document as header, sidebar, main, aside and footer.
 *
 * The slot `sidebar` is a side area before the content: beside it from 64rem on, above it below that. Content with
 * `data-hw-hide-below="lg"`, such as a navigation that a NavigationDrawer holds there, takes the area with it. The slot
 * `aside` is a second one after the content: beside it from 80rem on, below it before that. */
export const AppShell = defineComponent({
  name: "HwAppShell",
  inheritAttrs: false,
  props: {
    ...layoutProps,
    as: { type: String as PropType<LayoutElement>, default: "div" },
    mainId: String,
    skipLabel: String,
    /** Name of the sidebar for a screen reader. Needed as soon as there is an aside as well. */
    sidebarLabel: String,
    /** Name of the aside for a screen reader. Needed with the slot `aside`. */
    asideLabel: String,
    /** Width of the aside, 20rem without it. It takes at most 30% of the shell. */
    asideWidth: String,
    /** What stays in view while the page scrolls: the header, the side areas (`sidebar`), or both (`all`). A side area then
     * scrolls by itself. Below 64rem and in a window lower than 30rem nothing stays. */
    sticky: String as PropType<AppShellSticky>,
  },
  setup(props, { attrs, slots }) {
    const defaultMainId = `hw-shell-${useId()}-main`;
    const skip = ref<HTMLAnchorElement>(), top = ref<HTMLElement>(), first = ref<HTMLElement>(), second = ref<HTMLElement>();
    useFragmentLinks(() => [skip.value]);
    watch([() => props.sticky, top, first, second] as const, ([sticky, header, ...sides], _before, onCleanup) => { onCleanup(observeAppShell(sticky, header, sides)); }, { flush: "post" });
    return () => {
      const mainId = props.mainId ?? defaultMainId, header = slots.header?.(), sidebar = slots.sidebar?.(), aside = slots.aside?.(), footer = slots.footer?.();
      const hasAside = hasContent(aside);
      return h(
        props.as,
        mergeProps({ class: "hw-app-shell", style: layoutStyles(props) }, attrs, getLayoutAttributes({ side: props.side, sticky: props.sticky, hideBelow: props.hideBelow, hideFrom: props.hideFrom, queryContainer: props.queryContainer })),
        [
          h("a", { ref: skip, class: "hw-skip-link", href: getFragmentHref(mainId) }, needText("AppShell", "skipLabel", props.skipLabel)),
          hasContent(header) && h("div", { ref: top, class: "hw-app-shell-header" }, header),
          h("div", { class: "hw-app-shell-body" }, [
            hasContent(sidebar) && h("aside", { ref: first, class: "hw-app-shell-sidebar", "aria-label": hasAside ? needText("AppShell", "sidebarLabel", props.sidebarLabel, "there is an aside as well") : optionalText(props.sidebarLabel) }, sidebar),
            h("main", { class: "hw-app-shell-main", id: mainId, tabindex: -1 }, slots.default?.()),
            hasAside && h("aside", { ref: second, class: "hw-app-shell-aside", "aria-label": needText("AppShell", "asideLabel", props.asideLabel, "there is an aside") }, aside),
          ]),
          hasContent(footer) && h("div", { class: "hw-app-shell-footer" }, footer),
        ],
      );
    };
  },
});
