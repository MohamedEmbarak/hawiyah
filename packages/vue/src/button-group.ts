import { defineComponent, h, mergeProps } from "vue";
import type { PropType, SlotsType } from "vue";
import { rootLabel } from "./shared.js";
import type { PlainSlot } from "./shared.js";

export const ButtonGroup = defineComponent({
  name: "HwButtonGroup",
  inheritAttrs: false,
  props: { label: String, variant:String as PropType<'default'|'attached'>, orientation:String as PropType<'horizontal'|'vertical'> },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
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
