import { defineComponent, h, mergeProps, ref, watch } from "vue";
import { normalizePinInput } from "@hawiyah/core";
import { decorate } from "./field.js";
import { showHeldText, useField, useFormReset, useValue } from "./shared.js";
import { textProps } from "./value-props.js";

export const PinInput = defineComponent({
  name: "HwPinInput",
  inheritAttrs: false,
  props: { ...textProps, length: { type: Number, default: 6 } },
  emits: {
    "update:modelValue": (_value: string) => true,
    complete: (_value: string) => true,
  },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const normalizedLength = () => Math.max(1, Math.floor(props.length) || 6);
    const normalize = (value: string) => normalizePinInput(value, normalizedLength());
    // aria-invalid: focus left an incomplete code, or a submission failed on the input.
    const incomplete = ref(false);
    const failed = ref(false);
    const model = useValue(
      () => props.modelValue,
      normalize(props.defaultValue),
      (v) => emit("update:modelValue", v),
    );
    useFormReset(element, () => { incomplete.value = false; failed.value = false; model.set(normalize(props.defaultValue)); }, () => {
      if (element.value) element.value.value = normalize(model.value.value);
    });
    const heldText = showHeldText(element, () => normalize(model.value.value));
    watch(() => model.value.value, () => {
      const code = normalize(model.value.value);
      if (!code || code.length === normalizedLength()) incomplete.value = false;
      if (failed.value && element.value?.validity.valid) failed.value = false;
    }, { flush: "post" });
    expose({ element, focus: () => element.value?.focus() });
    return () => {
      const length = normalizedLength();
      return decorate(
        props,
        field.id.value,
        h(
          "input",
          mergeProps(attrs, field.controlAttrs.value, {
            ref: element,
            class: "hw-input hw-pin-input",
            type: "text",
            autocomplete: "one-time-code",
            inputmode: "numeric",
            pattern: `[0-9]{${length}}`,
            dir: "ltr",
            value: normalize(model.value.value),
            disabled: props.disabled,
            readonly: props.readonly,
            "aria-invalid": incomplete.value || failed.value ? true : field.controlAttrs.value["aria-invalid"],
            onInput: (event: Event) => {
              if (props.disabled || props.readonly) return;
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
            onInvalid: () => { failed.value = true; },
          }, heldText),
        ),
      );
    };
  },
});
