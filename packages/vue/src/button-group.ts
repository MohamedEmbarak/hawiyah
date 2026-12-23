import { defineComponent, h, mergeProps } from "vue";
import type { PropType } from "vue";
import { rootLabel } from "./shared.js";

export const ButtonGroup = defineComponent({
  name: "HwButtonGroup",
  inheritAttrs: false,
  props: { label: String, variant:String as PropType<'default'|'attached'>, orientation:String as PropType<'horizontal'|'vertical'> },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        "div",
        mergeProps(attrs, {
          class: "hw-button-group", "data-variant":props.variant ?? attrs["data-variant"], "data-orientation":props.orientation ?? attrs["data-orientation"],
          role: "group",
          "aria-label": rootLabel("ButtonGroup", props.label, attrs),
        }),
        slots.default?.(),
      );
  },
});
