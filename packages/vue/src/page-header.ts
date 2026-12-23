import { defineComponent, h, mergeProps, ref } from "vue";
import type { PropType, SlotsType } from "vue";
import { layoutStyles } from "@hawiyah/core";
import { focusContent } from "@hawiyah/core/internal";
import type { HeadingLevel } from "@hawiyah/core";
import { headingTag, needText } from "./shared.js";
import type { PlainSlot } from "./shared.js";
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
  slots: Object as SlotsType<{ breadcrumb?: PlainSlot; title?: PlainSlot; actions?: PlainSlot; default?: PlainSlot }>,
  setup(props, { attrs, slots, expose }) {
    const element = ref<HTMLElement>(), heading = ref<HTMLElement>();
    expose({ element, focus: (options?: FocusOptions) => { if (heading.value) focusContent(heading.value, options); } });
    return () =>
      h(
        "header",
        mergeProps(attrs, {
          ref: element,
          class: "hw-page-header",
          style: layoutStyles(props),
        }),
        [
          slots.breadcrumb?.(),
          h("div", { class: "hw-page-header-main" }, [
            h("div", {}, [
              h(headingTag(props.headingLevel, 1), { ref: heading }, slots.title?.() ?? needText("PageHeader", "title", props.title)),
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
