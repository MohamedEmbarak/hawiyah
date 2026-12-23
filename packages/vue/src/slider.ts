import { computed, defineComponent, h, mergeProps, ref } from "vue";
import type { PropType } from "vue";
import { getRangeOrigin, getRangeProgress, getSliderScale, isDisabled } from "@hawiyah/core/internal";
import { controlAttributes, renderField, useFieldControl } from "./field.js";
import { controlHandle, cssValue, showHeldText, useFormReset, useValue } from "./shared.js";
import { limitParts, scaleProps, sliderLegend, useSlider, valueText } from "./slider-parts.js";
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
  setup(props, { attrs, slots, emit, expose }) {
    const element = ref<HTMLInputElement>();
    const field = useFieldControl(props, attrs, { element, more: () => limitParts(props) });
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
    expose(controlHandle(element));
    return () => {
      const value = model.value.value, { id, readOnly } = field.value, { min, max, step } = scale.value;
      const place = cssValue("--hw-slider-value", getRangeProgress(value, min, max));
      const origin = props.origin === undefined ? undefined : cssValue("--hw-slider-origin", getRangeOrigin(props.origin, min, max));
      return renderField(
        field.value,
        slots,
        [h(
          "input",
          mergeProps(attrs, controlAttributes(field.value), {
            ref: element,
            class: "hw-slider",
            type: "range",
            min,
            max,
            step,
            value,
            // A range input always has a value: `required` shows the marker only, and HTML gives it no readonly.
            required: undefined,
            readonly: undefined,
            "aria-valuetext": valueText(value, props.formatValue, props.marks) ?? attrs["aria-valuetext"],
            "aria-readonly": readOnly || undefined,
            onInput: (event: Event) => {
              const input = event.target as HTMLInputElement;
              if (readOnly || isDisabled(input)) {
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
        // Its own parts need the wrapper, also without a label, a hint and an error.
        { bare: !(props.showValue || props.marks || props.minLabel || props.maxLabel), root: { "data-value-placement": props.showValue ? props.valuePlacement : undefined } },
      );
    };
  },
});
