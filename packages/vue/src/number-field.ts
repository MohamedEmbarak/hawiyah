import { cloneVNode, defineComponent, h, mergeProps, nextTick, ref } from "vue";
import type { PropType, VNode } from "vue";
import { hasText, isNumberStepLimit, stepNumberInput } from "@hawiyah/core/internal";
import type { NumberStepRules } from "@hawiyah/core/internal";
import { Button } from "./button.js";
import { controlAttributes, fieldAppearanceProps, fieldDecorationProps, fieldStateProps, renderField, useFieldControl } from "./field.js";
import { controlHandle, needText, useFormReset, useValue } from "./shared.js";
import { Icon } from "./icon.js";

export const NumberField = defineComponent({
  name: "HwNumberField",
  inheritAttrs: false,
  props: {
    ...fieldDecorationProps,
    ...fieldAppearanceProps,
    /** The empty value is null: an empty field, or text that is not a number yet. */
    modelValue: { type: Number as PropType<number | null>, default: undefined },
    defaultValue: { type: Number as PropType<number | null>, default: null },
    ...fieldStateProps,
    /** Accessible names of the step buttons, which are rendered while both are given. */
    incrementLabel: String,
    decrementLabel: String,
  },
  emits: { "update:modelValue": (_value: number | null) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const element = ref<HTMLInputElement>();
    const field = useFieldControl(props, attrs, { element });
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
    expose(controlHandle(element));
    const step = (direction: "up" | "down", label: string) =>
      h(
        Button,
        {
          class: `hw-number-field-${direction === "up" ? "increment" : "decrement"}`,
          variant: "secondary",
          size: field.value.size,
          disabled: field.value.disabled,
          "aria-disabled": field.value.readOnly || isNumberStepLimit(held(), direction, attrs as NumberStepRules) || undefined,
          "aria-label": label,
          onClick: () => { if (element.value) stepNumberInput(element.value, direction); },
        },
        () => h(Icon, { name: direction === "up" ? "add-01" : "minus-sign", size: "md" }),
      );
    return () => {
      const steps = hasText(props.incrementLabel) || hasText(props.decrementLabel);
      const increment = steps ? needText("NumberField", "incrementLabel", props.incrementLabel, "decrementLabel is given") : undefined;
      const decrement = steps ? needText("NumberField", "decrementLabel", props.decrementLabel, "incrementLabel is given") : undefined;
      const control = h(
        "input",
        mergeProps(attrs, controlAttributes(field.value), {
          ref: element,
          class: "hw-input",
          "data-size": field.value.size,
          "data-variant": field.value.variant,
          type: "number",
          value: shown(),
          onInput: (event: Event) => {
            if (field.value.disabled || field.value.readOnly) return;
            model.set(read(event.target as HTMLInputElement));
            // A refused change leaves the bound value as it was, so no render writes it back.
            void nextTick(() => { if (element.value && read(element.value) !== held()) element.value.value = shown(); });
          },
        }),
      );
      const root = renderField(
        field.value,
        slots,
        increment && decrement ? h("div", { class: "hw-number-field-control" }, [step("down", decrement), control, step("up", increment)]) : control,
        { bare: true },
      ) as VNode;
      // The class of the component stands on its root: the field, else the row of the buttons, else the input.
      return cloneVNode(root, { class: "hw-number-field" });
    };
  },
});
