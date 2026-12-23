import { defineComponent, h, mergeProps, useId } from "vue";
import { layoutStyles } from "@hawiyah/core";
import { needText } from "./shared.js";
import { layoutProps } from "./layout.js";
import { SkipLinkAnchor } from "./skip-link.js";

export const AppShell = defineComponent({
  name: "HwAppShell",
  inheritAttrs: false,
  props: {
    ...layoutProps,
    as: { type: String, default: "div" },
    mainId: String,
    skipLabel: String,
  },
  setup(props, { attrs, slots }) {
    const defaultMainId = `hw-shell-${useId()}-main`;
    return () => {
      const skip = needText('AppShell', 'skipLabel', props.skipLabel);
      return h(
        props.as,
        mergeProps(attrs, {
          class: "hw-app-shell",
          style: layoutStyles(props),
          "data-side": props.side,
          "data-collapse-at": props.collapseAt,
        }),
        [
          h(SkipLinkAnchor, { targetId: props.mainId ?? defaultMainId }, () => skip),
          slots.header &&
            h("div", { class: "hw-app-shell-header" }, slots.header()),
          slots.sidebar &&
            h("aside", { class: "hw-app-shell-sidebar" }, slots.sidebar()),
          h("main", { class: "hw-app-shell-main", id: props.mainId ?? defaultMainId, tabindex: -1 }, slots.default?.()),
          slots.footer &&
            h("div", { class: "hw-app-shell-footer" }, slots.footer()),
        ],
      );
    };
  },
});
