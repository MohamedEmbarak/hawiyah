import { defineComponent, h, mergeProps, ref } from "vue";
import type { PropType } from "vue";
import { isDisabled } from "@hawiyah/core/internal";
import { decorate } from "./field.js";
import { showHeldText, useFailedSubmission, useField, useFormReset, useValue } from "./shared.js";
import { numberProps } from "./value-props.js";

export const Slider = defineComponent({
  name: "HwSlider",
  inheritAttrs: false,
  props: {
    ...numberProps, showValue: Boolean,
    /** 'sm' makes the row lower. The thumb and the track stay as they are. */
    size: { type: String as PropType<"sm" | "md">, default: "md" },
  },
  emits: { "update:modelValue": (_value: number) => true },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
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
    expose({ element, focus: () => element.value?.focus() });
    return () => {
      const value = model.value.value;
      const text = props.formatValue ? props.formatValue(value) : undefined;
      return decorate(
        props,
        field.id.value,
        [h(
          "input",
          mergeProps(attrs, field.controlAttrs.value, {
            ref: element,
            class: "hw-slider",
            "data-size": props.size,
            type: "range",
            min: props.min,
            max: props.max,
            step: props.step,
            value,
            // A range input always has a value: `required` shows the marker only.
            required: undefined,
            "aria-valuetext": text ?? attrs["aria-valuetext"],
            disabled: props.disabled,
            "aria-readonly": props.readonly || undefined,
            onPointerdown: (event: PointerEvent) => {
              if (props.readonly) event.preventDefault();
            },
            onKeydown: (event: KeyboardEvent) => {
              if (props.readonly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) event.preventDefault();
            },
            onInput: (event: Event) => {
              const input = event.target as HTMLInputElement;
              if (props.readonly || isDisabled(input)) {
                input.value = String(model.value.value);
                return;
              }
              model.set(input.valueAsNumber);
            },
          }, heldText),
        ), props.showValue && h("output", { class: "hw-slider-value", for: field.id.value }, text ?? String(value))],
      );
    };
  },
});
