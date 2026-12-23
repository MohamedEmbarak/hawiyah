import { defineComponent, h, mergeProps, ref } from "vue";
import type { PropType } from "vue";
import { isDisabled } from "@hawiyah/core/internal";
import { controlAttributes, renderField, useFieldControl } from "./field.js";
import { controlHandle, showHeldText, useFormReset, useValue } from "./shared.js";
import { numberProps } from "./value-props.js";

export const Slider = defineComponent({
  name: "HwSlider",
  inheritAttrs: false,
  props: {
    ...numberProps, showValue: Boolean,
    /** 'sm' makes the row lower. The thumb and the track stay as they are. */
    size: String as PropType<"sm" | "md">,
  },
  emits: { "update:modelValue": (_value: number) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const element = ref<HTMLInputElement>();
    const field = useFieldControl(props, attrs, { element });
    // Empty value: the midpoint, as a native range input without a value.
    const target = () => props.defaultValue ?? (props.min + props.max) / 2;
    const model = useValue(
      () => props.modelValue,
      target(),
      (v) => emit("update:modelValue", v),
    );
    useFormReset(element, () => model.set(target()), () => {
      if (element.value) element.value.value = String(model.value.value);
    });
    const heldText = showHeldText(element, () => String(model.value.value));
    expose(controlHandle(element));
    return () => {
      const value = model.value.value;
      const text = props.formatValue ? props.formatValue(value) : undefined;
      const { readOnly } = field.value;
      return renderField(
        field.value,
        slots,
        [h(
          "input",
          mergeProps(attrs, controlAttributes(field.value), {
            ref: element,
            class: "hw-slider",
            "data-size": field.value.size,
            type: "range",
            min: props.min,
            max: props.max,
            step: props.step,
            value,
            // A range input always has a value: `required` shows the marker only, and HTML gives it no readonly.
            required: undefined,
            readonly: undefined,
            "aria-valuetext": text ?? attrs["aria-valuetext"],
            "aria-readonly": readOnly || undefined,
            onPointerdown: (event: PointerEvent) => {
              if (readOnly) event.preventDefault();
            },
            onKeydown: (event: KeyboardEvent) => {
              if (readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) event.preventDefault();
            },
            onInput: (event: Event) => {
              const input = event.target as HTMLInputElement;
              if (readOnly || isDisabled(input)) {
                input.value = String(model.value.value);
                return;
              }
              model.set(input.valueAsNumber);
            },
          }, heldText),
        ), props.showValue && h("output", { class: "hw-slider-value", for: field.value.id }, text ?? String(value))],
        { bare: true },
      );
    };
  },
});
