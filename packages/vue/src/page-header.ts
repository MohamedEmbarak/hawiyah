import { defineComponent, h, mergeProps } from "vue";
import type { PropType } from "vue";
import { layoutStyles } from "@hawiyah/core";
import type { HeadingLevel } from "@hawiyah/core";
import { headingTag, needText } from "./shared.js";
import { layoutProps } from "./layout.js";

export const PageHeader = defineComponent({
  name: "HwPageHeader",
  inheritAttrs: false,
  props: {
    ...layoutProps,
    title: String,
    description: String,
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 1 },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        "header",
        mergeProps(attrs, {
          class: "hw-page-header",
          style: layoutStyles(props),
        }),
        [
          slots.breadcrumb?.(),
          h("div", { class: "hw-page-header-main" }, [
            h("div", {}, [
              h(headingTag(props.headingLevel, 1), {}, slots.title?.() ?? needText("PageHeader", "title", props.title)),
              props.description && h("p", {}, props.description),
            ]),
            slots.actions &&
              h("div", { class: "hw-page-header-actions" }, slots.actions()),
          ]),
          slots.default?.(),
        ],
      );
  },
});
