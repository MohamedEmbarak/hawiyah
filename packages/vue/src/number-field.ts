import { defineComponent, h, mergeProps, nextTick, ref } from "vue";
import type { PropType } from "vue";
import { hasText, isNumberStepLimit, stepNumberInput } from "@hawiyah/core/internal";
import type { NumberStepRules } from "@hawiyah/core/internal";
import { Button } from "./button.js";
import { decorate } from "./field.js";
import { Icon } from "./icon.js";
import { appearanceProps, decorationProps, isDecorated, needText, useFailedSubmission, useField, useFormReset, useValue } from "./shared.js";

export const NumberField = defineComponent({
  name: "HwNumberField",
  inheritAttrs: false,
  props: {
    ...decorationProps,
    ...appearanceProps,
    /** The empty value is null: an empty field, or text that is not a number yet. */
    modelValue: { type: Number as PropType<number | null>, default: undefined },
    defaultValue: { type: Number as PropType<number | null>, default: null },
    disabled: Boolean,
    readonly: Boolean,
    /** Accessible names of the step buttons, which are rendered while both are given. */
    incrementLabel: String,
    decrementLabel: String,
  },
  emits: { "update:modelValue": (_value: number | null) => true },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", v),
    );
    const held = () => model.value.value ?? null;
    const read = (input: HTMLInputElement) => (Number.isNaN(input.valueAsNumber) ? null : input.valueAsNumber);
    // Vue writes the value on every render. While the input already holds the number, its own text is kept: '1.0', '-' and '1e'.
    const shown = () => (element.value && read(element.value) === held() ? element.value.value : String(held() ?? ""));
    useFormReset(element, () => model.set(props.defaultValue), () => {
      if (element.value) element.value.value = shown();
    });
    expose({ element, focus: () => element.value?.focus() });
    const step = (direction: "up" | "down", label: string) =>
      h(
        Button,
        {
          class: `hw-number-field-${direction === "up" ? "increment" : "decrement"}`,
          variant: "secondary",
          size: props.size,
          disabled: props.disabled,
          "aria-disabled": props.readonly || isNumberStepLimit(held(), direction, attrs as NumberStepRules) || undefined,
          "aria-label": label,
          onClick: () => { if (element.value) stepNumberInput(element.value, direction); },
        },
        () => h(Icon, { name: direction === "up" ? "add-01" : "minus-sign", size: "md" }),
      );
    return () => {
      const steps = hasText(props.incrementLabel) || hasText(props.decrementLabel);
      const increment = steps ? needText("NumberField", "incrementLabel", props.incrementLabel, "decrementLabel is given") : undefined;
      const decrement = steps ? needText("NumberField", "decrementLabel", props.decrementLabel, "incrementLabel is given") : undefined;
      // The class of the component stands on its root: the field, else the row of the buttons, else the input.
      const own = "hw-number-field", decorated = isDecorated(), stepped = increment && decrement;
      const control = h(
        "input",
        mergeProps(attrs, field.controlAttrs.value, {
          ref: element,
          class: ["hw-input", !decorated && !stepped && own],
          "data-size": props.size,
          "data-variant": props.variant,
          type: "number",
          disabled: props.disabled,
          readonly: props.readonly,
          value: shown(),
          onInput: (event: Event) => {
            if (props.disabled || props.readonly) return;
            model.set(read(event.target as HTMLInputElement));
            // A refused change leaves the bound value as it was, so no render writes it back.
            void nextTick(() => { if (element.value && read(element.value) !== held()) element.value.value = shown(); });
          },
        }),
      );
      return decorate(
        props,
        field.id.value,
        stepped ? h("div", { class: ["hw-number-field-control", !decorated && own] }, [step("down", decrement), control, step("up", increment)]) : control,
        decorated ? own : undefined,
      );
    };
  },
});
