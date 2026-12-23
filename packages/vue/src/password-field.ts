import { defineComponent, h, mergeProps, ref } from "vue";
import type { PropType } from "vue";
import { isDisabled } from "@hawiyah/core/internal";
import { Button } from "./button.js";
import { controlAttributes, fieldAppearanceProps, renderField, useFieldControl } from "./field.js";
import { inputIcon, inputIconProps } from "./input-box.js";
import { controlHandle, needText, sharedText, showHeldText, useFormReset, useValue } from "./shared.js";
import { textProps } from "./value-props.js";

export const PasswordField = defineComponent({
  name: "HwPasswordField",
  inheritAttrs: false,
  props: {
    ...textProps,
    ...fieldAppearanceProps,
    icon: inputIconProps.icon,
    showLabel: String,
    hideLabel: String,
    toggleVariant: { type: String as PropType<'icon' | 'text'>, default: 'icon' },
    /** Controlled visibility when not undefined (v-model:visible); `defaultVisible` is the uncontrolled start. */
    visible: { type: Boolean, default: undefined },
    defaultVisible: Boolean,
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:visible": (_visible: boolean) => true,
  },
  setup(props, { attrs, slots, emit, expose }) {
    const element = ref<HTMLInputElement>();
    const field = useFieldControl(props, attrs, { element });
    const shown = useValue(() => props.visible, props.defaultVisible, (value) => emit("update:visible", value));
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (value) => emit("update:modelValue", value),
    );
    useFormReset(element, () => { model.set(props.defaultValue); shown.set(false); }, () => {
      if (element.value) { element.value.value = model.value.value; element.value.type = shown.value.value ? "text" : "password"; }
    });
    const heldText = showHeldText(element, () => model.value.value);
    expose(controlHandle(element));
    return () =>
      renderField(
        field.value,
        slots,
        h(
          "div",
          {
            class: ["hw-password-control", "hw-password-field"],
          },
          [
            inputIcon(props.icon, "start"),
            h(
              "input",
              mergeProps(attrs, controlAttributes(field.value), {
                ref: element,
                class: "hw-input",
                "data-size": field.value.size,
                "data-variant": field.value.variant,
                type: shown.value.value ? "text" : "password",
                value: model.value.value,
                onInput: (event: Event) => {
                  if (!field.value.disabled && !field.value.readOnly)
                    model.set((event.target as HTMLInputElement).value);
                },
              }, heldText),
            ),
            h(
                  Button,
                  {
                    variant: "ghost",
                    class: "hw-password-toggle",
                    size: field.value.size,
                    "data-toggle-variant": props.toggleVariant,
                    disabled: field.value.disabled,
                    "aria-label": shown.value.value
                      ? needText("PasswordField", "hideLabel", props.hideLabel)
                      : needText("PasswordField", "showLabel", props.showLabel),
                    "aria-pressed": shown.value.value,
                    "aria-controls": field.value.id,
                    onClick: () => {
                      if (element.value && !isDisabled(element.value)) shown.set(!shown.asked());
                    },
                  },
                  () => props.toggleVariant === 'text' ? (shown.value.value ? sharedText("PasswordField", "hideLabel", props.hideLabel) : sharedText("PasswordField", "showLabel", props.showLabel)) : h('span', { class: 'hw-password-icon', 'aria-hidden': 'true' }),
                )
          ],
        ),
        { bare: true },
      );
  },
});
