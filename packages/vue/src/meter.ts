import { defineComponent, h, mergeProps } from "vue";
import { rootLabel } from "./shared.js";

export const Meter = defineComponent({
  name: "HwMeter",
  inheritAttrs: false,
  props: {
    label: String,
    value: { type: Number, default: 0 },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    low: Number,
    high: Number,
    optimum: Number,
  },
  setup(props, { attrs }) {
    return () =>
      h(
        "meter",
        mergeProps(attrs, {
          class: "hw-meter",
          "aria-label": rootLabel("Meter", props.label, attrs),
          value: props.value,
          min: props.min,
          max: props.max,
          low: props.low,
          high: props.high,
          optimum: props.optimum,
        }),
      );
  },
});
