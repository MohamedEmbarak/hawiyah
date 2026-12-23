import { defineComponent, h, mergeProps, ref } from "vue";
import type { PropType } from "vue";
import { isDisabled } from "@hawiyah/core/internal";
import { Button } from "./button.js";
import { decorate } from "./field.js";
import { appearanceProps, needText, sharedText, showHeldText, useFailedSubmission, useField, useFormReset, useValue } from "./shared.js";
import { textProps } from "./value-props.js";

export const PasswordField = defineComponent({
  name: "HwPasswordField",
  inheritAttrs: false,
  props: {
    ...textProps,
    ...appearanceProps,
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
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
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
    expose({ element, focus: () => element.value?.focus() });
    return () =>
      decorate(
        props,
        field.id.value,
        h(
          "div",
          {
            class: "hw-password-control",
          },
          [
            h(
              "input",
              mergeProps(attrs, field.controlAttrs.value, {
                ref: element,
                class: "hw-input",
                "data-size": props.size,
                "data-variant": props.variant,
                type: shown.value.value ? "text" : "password",
                value: model.value.value,
                disabled: props.disabled,
                readonly: props.readonly,
                onInput: (event: Event) => {
                  if (!props.disabled && !props.readonly)
                    model.set((event.target as HTMLInputElement).value);
                },
              }, heldText),
            ),
            h(
                  Button,
                  {
                    variant: "ghost",
                    class: "hw-password-toggle",
                    size: props.size,
                    "data-toggle-variant": props.toggleVariant,
                    disabled: props.disabled,
                    "aria-label": shown.value.value
                      ? needText("PasswordField", "hideLabel", props.hideLabel)
                      : needText("PasswordField", "showLabel", props.showLabel),
                    "aria-pressed": shown.value.value,
                    "aria-controls": field.id.value,
                    onClick: () => {
                      if (element.value && !isDisabled(element.value)) shown.set(!shown.asked());
                    },
                  },
                  () => props.toggleVariant === 'text' ? (shown.value.value ? sharedText("PasswordField", "hideLabel", props.hideLabel) : sharedText("PasswordField", "showLabel", props.showLabel)) : h('span', { class: 'hw-password-icon', 'aria-hidden': 'true' }),
                )
          ],
        ),
        "hw-password-field",
      );
  },
});
