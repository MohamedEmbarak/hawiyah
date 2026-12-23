import { defineComponent, h, mergeProps, ref, useId } from "vue";
import type { PropType } from "vue";
import { layoutStyles } from "@hawiyah/core";
import type { HeadingLevel } from "@hawiyah/core";
import { getLayoutAttributes } from "@hawiyah/core/internal";
import { controlHandle, hasContent, headingTag, needText } from "./shared.js";
import { layoutProps } from "./layout.js";

/** The head of a page. The slots: breadcrumb, title, meta (state and facts between the title and the description), actions
 * (at the end of the row of the title, the main action first; below 40rem under the description) and default (tabs, filters
 * or a search after that row). The exposed focus() focuses the title: call it after a change of the route, so that the new
 * page is read from its start. The component never takes the focus by itself. */
export const PageHeader = defineComponent({
  name: "HwPageHeader",
  inheritAttrs: false,
  props: {
    ...layoutProps,
    title: String,
    description: String,
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 1 },
    /** Below 40rem: "stack" puts the actions below each other, each over the whole width; "wrap" unless it is given. */
    narrowLayout: String as PropType<"wrap" | "stack">,
  },
  setup(props, { attrs, slots, expose }) {
    const generated = `hw-${useId()}`, element = ref<HTMLElement>(), titleNode = ref<HTMLElement>();
    expose(controlHandle(element, () => titleNode.value));
    return () => {
      const own = slots.title?.(), title = hasContent(own) ? own : needText("PageHeader", "title", props.title);
      const meta = slots.meta?.(), actions = slots.actions?.();
      return h(
        "header",
        mergeProps({ class: "hw-page-header", style: layoutStyles(props) }, attrs, {
          ref: element,
          "data-narrow-layout": props.narrowLayout === "stack" ? "stack" : undefined,
          ...getLayoutAttributes({ hideBelow: props.hideBelow, hideFrom: props.hideFrom, queryContainer: props.queryContainer }),
        }),
        [
          slots.breadcrumb?.(),
          h("div", { class: "hw-page-header-main" }, [
            h("div", {}, [
              title && h(headingTag(props.headingLevel, 1), { ref: titleNode, class: "hw-page-header-title", id: `${attrs.id ?? generated}-title`, tabindex: -1 }, title),
              hasContent(meta) && h("div", { class: "hw-page-header-meta" }, meta),
              props.description && h("p", {}, props.description),
            ]),
            hasContent(actions) && h("div", { class: "hw-page-header-actions" }, actions),
          ]),
          slots.default?.(),
        ],
      );
    };
  },
});
