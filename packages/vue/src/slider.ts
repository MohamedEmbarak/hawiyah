import { cloneVNode, computed, defineComponent, h, isVNode, mergeProps, ref } from "vue";
import type { PropType } from "vue";
import { getRangeOrigin, getRangeProgress, getSliderScale, isDisabled } from "@hawiyah/core/internal";
import { decorate } from "./field.js";
import { cssValue, showHeldText, useFailedSubmission, useField, useFormReset, useValue } from "./shared.js";
import { limitIds, scaleProps, sliderLegend, useSlider, valueText } from "./slider-parts.js";
import { numberProps } from "./value-props.js";

export const Slider = defineComponent({
  name: "HwSlider",
  inheritAttrs: false,
  props: {
    ...numberProps,
    ...scaleProps,
    /** Shows the value. */
    showValue: Boolean,
    /** Where the value stands: at the end of the line of the label, or over the thumb. */
    valuePlacement: { type: String as PropType<"label" | "thumb">, default: "label" },
    /** The value at which the filled part begins, such as 0 on a scale from -10 to 10. Without it that is `min`. */
    origin: Number,
  },
  emits: {
    "update:modelValue": (_value: number) => true,
    /** Once when the reader has finished a change: at the release of the pointer, and after each key. */
    commit: (_value: number) => true,
  },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs, false, id => limitIds(id, props));
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
    const scale = computed(() => getSliderScale(props));
    const target = () => props.defaultValue ?? scale.value.start;
    const model = useValue(
      () => props.modelValue,
      target(),
      (v) => emit("update:modelValue", v),
    );
    useFormReset(element, () => model.set(target()), () => {
      if (element.value) element.value.value = String(model.value.value);
    });
    const heldText = showHeldText(element, () => String(model.value.value));
    const slider = useSlider(element, () => scale.value, () => model.value.value, (value) => emit("commit", value));
    expose({ element, focus: () => element.value?.focus() });
    return () => {
      const value = model.value.value, id = field.id.value, { min, max, step } = scale.value;
      const place = cssValue("--hw-slider-value", getRangeProgress(value, min, max));
      const origin = props.origin === undefined ? undefined : cssValue("--hw-slider-origin", getRangeOrigin(props.origin, min, max));
      const frame = decorate(
        props,
        id,
        [h(
          "input",
          mergeProps(attrs, field.controlAttrs.value, {
            ref: element,
            class: "hw-slider",
            type: "range",
            min,
            max,
            step,
            value,
            // A range input always has a value: `required` shows the marker only.
            required: undefined,
            "aria-valuetext": valueText(value, props.formatValue, props.marks) ?? attrs["aria-valuetext"],
            disabled: props.disabled,
            "aria-readonly": props.readonly || undefined,
            onInput: (event: Event) => {
              const input = event.target as HTMLInputElement;
              if (props.readonly || isDisabled(input)) {
                input.value = String(model.value.value);
                return;
              }
              slider.step(model.value.value);
              const next = scale.value.nearest(input.valueAsNumber);
              input.value = String(next);
              model.set(next);
            },
          }, heldText, place, origin ?? {}),
        ), ...sliderLegend("Slider", id, props, scale.value, props.origin ?? min, value),
        props.showValue && h("output", { class: "hw-slider-value", for: id, "aria-live": "off", ...place }, props.formatValue ? props.formatValue(value) : String(value))],
        undefined,
        id,
        // Its parts need the frame, also without a label, a hint and an error.
        props.showValue || props.marks || props.minLabel || props.maxLabel ? "" : undefined,
      );
      return props.showValue && isVNode(frame) ? cloneVNode(frame, { "data-value-placement": props.valuePlacement }) : frame;
    };
  },
});
