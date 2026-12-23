import { defineComponent, h, mergeProps, ref, useId } from "vue";
import type { PropType } from "vue";
import { layoutStyles } from "@hawiyah/core";
import type { LayoutElement } from "@hawiyah/core";
import { getFragmentHref, getLayoutAttributes } from "@hawiyah/core/internal";
import { needText, useFragmentLinks } from "./shared.js";
import { layoutProps } from "./layout.js";

export const AppShell = defineComponent({
  name: "HwAppShell",
  inheritAttrs: false,
  props: {
    ...layoutProps,
    as: { type: String as PropType<LayoutElement>, default: "div" },
    mainId: String,
    skipLabel: String,
  },
  setup(props, { attrs, slots }) {
    const defaultMainId = `hw-shell-${useId()}-main`;
    const skip = ref<HTMLAnchorElement>();
    useFragmentLinks(() => [skip.value]);
    return () =>
      h(
        props.as,
        mergeProps({ class: "hw-app-shell", style: layoutStyles(props) }, attrs, getLayoutAttributes({ side: props.side, hideBelow: props.hideBelow, hideFrom: props.hideFrom, queryContainer: props.queryContainer })),
        [
          h('a', { ref: skip, class: 'hw-skip-link', href: getFragmentHref(props.mainId ?? defaultMainId) }, needText('AppShell', 'skipLabel', props.skipLabel)),
          slots.header &&
            h("div", { class: "hw-app-shell-header" }, slots.header()),
          slots.sidebar &&
            h("aside", { class: "hw-app-shell-sidebar" }, slots.sidebar()),
          h("main", { class: "hw-app-shell-main", id: props.mainId ?? defaultMainId, tabindex: -1 }, slots.default?.()),
          slots.footer &&
            h("div", { class: "hw-app-shell-footer" }, slots.footer()),
        ],
      );
  },
});
