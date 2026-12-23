import { computed, defineComponent, h, mergeProps, ref, watch } from "vue";
import { normalizePinInput } from "@hawiyah/core";
import { reportViolation } from "@hawiyah/core/internal";
import { controlAttributes, renderField, useFieldControl } from "./field.js";
import { showHeldText, useFormReset, useValue } from "./shared.js";
import { textProps } from "./value-props.js";

export const PinInput = defineComponent({
  name: "HwPinInput",
  inheritAttrs: false,
  props: { ...textProps, length: { type: Number, default: 6 } },
  emits: {
    "update:modelValue": (_value: string) => true,
    complete: (_value: string) => true,
  },
  setup(props, { attrs, slots, emit, expose }) {
    const element = ref<HTMLInputElement>();
    const normalizedLength = () => Math.max(1, Math.floor(props.length) || 6);
    const normalize = (value: string) => normalizePinInput(value, normalizedLength());
    // Focus left an incomplete code.
    const incomplete = ref(false);
    const frame = useFieldControl(props, attrs, { element });
    const field = computed(() => incomplete.value ? reportViolation(frame.value) : frame.value);
    const model = useValue(
      () => props.modelValue,
      normalize(props.defaultValue),
      (v) => emit("update:modelValue", v),
    );
    useFormReset(element, () => { incomplete.value = false; model.set(normalize(props.defaultValue)); }, () => {
      if (element.value) element.value.value = normalize(model.value.value);
    });
    const heldText = showHeldText(element, () => normalize(model.value.value));
    watch(() => model.value.value, () => {
      const code = normalize(model.value.value);
      if (!code || code.length === normalizedLength()) incomplete.value = false;
    }, { flush: "post" });
    expose({ element, focus: () => element.value?.focus() });
    return () => {
      const length = normalizedLength();
      return renderField(
        field.value,
        slots,
        h(
          "input",
          mergeProps(attrs, controlAttributes(field.value), {
            ref: element,
            class: "hw-input hw-pin-input",
            type: "text",
            autocomplete: "one-time-code",
            inputmode: "numeric",
            pattern: `[0-9]{${length}}`,
            dir: "ltr",
            value: normalize(model.value.value),
            onInput: (event: Event) => {
              if (field.value.disabled || field.value.readOnly) return;
              const input = event.target as HTMLInputElement;
              const previous = normalize(model.value.value);
              // Normalise first, then limit: separators in a pasted code cost no digit.
              const value = normalizePinInput(input.value, length, previous, (event as InputEvent).inputType);
              input.value = value;
              if (value === previous) return;
              model.set(value);
              if (value.length === length) emit("complete", value);
            },
            onBlur: () => {
              const code = normalize(model.value.value);
              incomplete.value = code.length > 0 && code.length < length;
            },
          }, heldText),
        ),
        { bare: true },
      );
    };
  },
});
