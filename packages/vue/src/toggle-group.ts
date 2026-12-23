import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, useId, watchEffect } from "vue";
import type { PropType } from "vue";
import { getGroupControl, observeReadonlyChoice } from "@hawiyah/core/internal";
import type { Option } from "@hawiyah/core";
import { Button } from "./button.js";
import { controlHandle, joinIds, needText, optionalText, requiredMarker, useFailedSubmission, useFormReset, useSettings, useValue, validity } from "./shared.js";

export const ToggleGroup = defineComponent({
  name: "HwToggleGroup",
  inheritAttrs: false,
  props: {
    options: { type: Array as PropType<readonly Option[]>, required: true },
    /** Legend text; optional only when aria-label or aria-labelledby names the group. */
    label: String,
    hint: String,
    error: String,
    /** Single selection: every radio is required. Multiple: at least one option, with `requiredMessage`. */
    required: Boolean,
    /** Custom validity message while a required multiple group has no option. */
    requiredMessage: String,
    name: String,
    form: String,
    modelValue: [String, Array] as PropType<string | readonly string[]>,
    /** No declared default: the empty value is '' in single mode and [] in multiple mode. */
    defaultValue: [String, Array] as PropType<string | readonly string[]>,
    multiple: Boolean,
    disabled: Boolean,
    readonly: Boolean,
    /** Hides the legend visually; it stays the accessible name of the group. */
    labelHidden: Boolean,
    variant: {
      type: String as PropType<"segmented" | "outline">,
      default: "segmented",
    },
  },
  emits: { "update:modelValue": (_value: string | string[]) => true },
  setup(props, { attrs, emit, expose }) {
    const id = `hw-${useId()}`;
    const element = ref<HTMLInputElement>();
    const group = ref<HTMLFieldSetElement>();
    expose(controlHandle(group, getGroupControl));
    const failed = ref(false);
    useFailedSubmission(group, failed);
    let guards: ReturnType<typeof observeReadonlyChoice>[]=[];
    const bindGuards=()=>{guards.forEach(guard=>guard.destroy());guards=Array.from(group.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [],observeReadonlyChoice);};
    onMounted(bindGuards);onUpdated(bindGuards);onBeforeUnmount(()=>guards.forEach(guard=>guard.destroy()));
    const empty = (): string | readonly string[] => props.multiple ? [] : "";
    const model = useValue(
      () => props.modelValue,
      props.defaultValue ?? empty(),
      (v) => emit("update:modelValue", typeof v === "string" ? v : [...v]),
    );
    // The radios show the state: after a reset, and after a choice that a controlled value did not follow.
    const syncRadios = () => {
      group.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(radio => {
        radio.checked = radio.value === model.value.value;
      });
    };
    useFormReset(element, () => model.set(props.defaultValue ?? empty()), syncRadios);
    const submitted = computed(() => Array.isArray(model.value.value) ? model.value.value.filter(value => props.options.some(option => option.value === value && !option.disabled)) : []);
    // Toggle buttons take no part in constraint validation: a checkbox carries the constraint of a required multiple group.
    const constraint = ref<HTMLInputElement>(), settings = useSettings();
    watchEffect(() => {
      constraint.value?.setCustomValidity(validity("ToggleGroup", "requiredMessage", Boolean(!props.disabled && !submitted.value.length), props.requiredMessage, "multiple and required are set", settings));
      if (constraint.value && failed.value && constraint.value.validity.valid) failed.value = false;
    }, { flush: "post" });
    return () => {
      // A forwarded aria-label or aria-labelledby names the group; otherwise `label` is required text.
      const legend = optionalText(attrs["aria-label"]) || optionalText(attrs["aria-labelledby"])
        ? optionalText(props.label) : needText("ToggleGroup", "label", props.label);
      return h(
        "fieldset",
        mergeProps(attrs, {
          class: "hw-toggle-group",ref:group,"data-hw-readonly":props.readonly || undefined,
          "data-variant": props.variant,
          disabled: props.disabled,
          "aria-describedby": joinIds(attrs["aria-describedby"], props.hint && `${id}-hint`, props.error && `${id}-error`),
          "aria-invalid": props.error || failed.value ? true : attrs["aria-invalid"],
        }),
        [
          legend ? h("legend", { class: props.labelHidden ? "hw-label hw-sr-only" : "hw-label" }, [legend, props.required && requiredMarker()]) : null,
          props.multiple
            ? h("input", { ref: element, type: "hidden", form: props.form, disabled: true })
            : null,
          props.multiple && props.required
            ? h("input", {
                ref: constraint, type: "checkbox", class: "hw-sr-only", tabindex: -1, "aria-hidden": "true", form: props.form,
                onInvalid: () => { failed.value = true; },
                onFocus: () => group.value?.querySelector<HTMLElement>("button:not(:disabled)")?.focus(),
              })
            : null,
          ...props.options.map((option, index) => {
            const selected = props.multiple
              ? Array.isArray(model.value.value) &&
                model.value.value.includes(option.value)
              : model.value.value === option.value;
            const disabled = props.disabled || option.disabled;
            return props.multiple
              ? h(
                  Button,
                  {
                    key: option.value,
                    variant: "secondary",
                    disabled,
                    "aria-pressed": selected,
                    "aria-disabled": props.readonly || undefined,
                    onClick: () => {
                      if (disabled || props.readonly) return;
                      const values = Array.isArray(model.value.value)
                        ? model.value.value
                        : [];
                      model.set(
                        selected
                          ? values.filter((value) => value !== option.value)
                          : [...values, option.value],
                      );
                    },
                  },
                  () => option.label,
                )
              : h(
                  "label",
                  { key: option.value },
                  [
                    h("input", {
                      ref: index === 0 ? element : undefined,
                      type: "radio",
                      name: props.name ?? id,
                      form: props.form,
                      value: option.value,
                      required: props.required || undefined,
                      checked: selected,readOnly:props.readonly,"aria-disabled":props.readonly || undefined,
                      disabled,
                      onClick: (event: MouseEvent) => {
                        if (props.readonly) event.preventDefault();
                      },
                      onChange: () => {
                        if (!disabled && !props.readonly) {
                          model.set(option.value);
                          void nextTick(syncRadios);
                        }
                      },
                    }),
                    option.label,
                  ],
                );
          }),
          props.hint && h("p", { class: "hw-hint", id: `${id}-hint` }, props.hint),
          props.error && h("p", { class: "hw-error", id: `${id}-error` }, props.error),
          ...(props.multiple
            ? submitted.value.map((value) =>
                h("input", {
                  type: "hidden",
                  name: props.name,
                  form: props.form,
                  value,
                  disabled: props.disabled,
                }),
              )
            : []),
        ],
      );
    };
  },
});
