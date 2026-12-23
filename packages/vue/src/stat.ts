import { defineComponent, h, mergeProps } from "vue";
import type { PropType, SlotsType } from "vue";
import type { PlainSlot } from "./shared.js";

export const Stat = defineComponent({
  name: "HwStat",
  inheritAttrs: false,
  props: {
    label: { type: String, required: true },
    value: [String, Number],
    description: String,
    trend: String,
    tone: String as PropType<"neutral" | "success" | "danger">,
    variant: String as PropType<"plain">,
    trendTone: String as PropType<"success" | "danger">,
  },
  slots: Object as SlotsType<{ value?: PlainSlot; trend?: PlainSlot; default?: PlainSlot }>,
  setup(props, { attrs, slots }) {
    // #value and #trend replace what is displayed; numbers are printed as given.
    return () =>
      h("div", mergeProps(attrs, { class: "hw-stat", "data-tone": props.tone ?? attrs["data-tone"], "data-variant": props.variant ?? attrs["data-variant"] }), [
        h("span", { class: "hw-stat-label" }, props.label),
        h(
          "strong",
          { class: "hw-stat-value" },
          slots.value?.() ?? (props.value === undefined ? undefined : String(props.value)),
        ),
        props.description &&
          h("p", { class: "hw-stat-description" }, props.description),
        (slots.trend || props.trend) && h("span", { class: "hw-stat-trend", "data-tone": props.trendTone }, slots.trend?.() ?? props.trend),
        slots.default?.(),
      ]);
  },
});
