import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watchEffect } from "vue";
import type { PropType } from "vue";
import { getGroupControl, observeReadonlyChoice } from "@hawiyah/core/internal";
import type { Option } from "@hawiyah/core";
import { Button } from "./button.js";
import { fieldDecorationProps, fieldStateProps, renderGroup, useFieldControl } from "./field.js";
import { controlHandle, useFormReset, useSettings, useValue, validity } from "./shared.js";

export const ToggleGroup = defineComponent({
  name: "HwToggleGroup",
  inheritAttrs: false,
  props: {
    /** `label` is the legend text; optional only when aria-label, aria-labelledby or a Field names the group. With `required`
     * every radio of a single selection is required, and a multiple one needs at least one option, with `requiredMessage`. */
    ...fieldDecorationProps,
    ...fieldStateProps,
    options: { type: Array as PropType<readonly Option[]>, required: true },
    /** Custom validity message while a required multiple group has no option. */
    requiredMessage: String,
    name: String,
    form: String,
    modelValue: [String, Array] as PropType<string | readonly string[]>,
    /** No declared default: the empty value is '' in single mode and [] in multiple mode. */
    defaultValue: [String, Array] as PropType<string | readonly string[]>,
    multiple: Boolean,
    /** Hides the legend visually; it stays the accessible name of the group. */
    labelHidden: Boolean,
    variant: {
      type: String as PropType<"segmented" | "outline">,
      default: "segmented",
    },
  },
  emits: { "update:modelValue": (_value: string | string[]) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const element = ref<HTMLInputElement>();
    const group = ref<HTMLFieldSetElement>();
    expose(controlHandle(group, getGroupControl));
    const field = useFieldControl(props, attrs, { element: group, component: "ToggleGroup", group: true });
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
      constraint.value?.setCustomValidity(validity("ToggleGroup", "requiredMessage", Boolean(!field.value.disabled && !submitted.value.length), props.requiredMessage, "multiple and required are set", settings));
    }, { flush: "post" });
    return () => {
      const { id, givenId, required, readOnly } = field.value;
      return renderGroup(
        field.value,
        slots,
        [
          props.multiple
            ? h("input", { ref: element, type: "hidden", form: props.form, disabled: true })
            : null,
          props.multiple && required
            ? h("input", {
                ref: constraint, type: "checkbox", class: "hw-sr-only", tabindex: -1, "aria-hidden": "true", form: props.form,
                onFocus: () => group.value?.querySelector<HTMLElement>("button:not(:disabled)")?.focus(),
              })
            : null,
          ...props.options.map((option, index) => {
            const selected = props.multiple
              ? Array.isArray(model.value.value) &&
                model.value.value.includes(option.value)
              : model.value.value === option.value;
            const disabled = field.value.disabled || option.disabled;
            return props.multiple
              ? h(
                  Button,
                  {
                    key: option.value,
                    variant: "secondary",
                    disabled,
                    "aria-pressed": selected,
                    "aria-disabled": readOnly || undefined,
                    onClick: () => {
                      if (disabled || readOnly) return;
                      const held = model.asked(), values = Array.isArray(held) ? held : [];
                      model.set(
                        values.includes(option.value)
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
                      required: required || undefined,
                      checked: selected,readOnly,"aria-disabled":readOnly || undefined,
                      disabled,
                      onClick: (event: MouseEvent) => {
                        if (readOnly) event.preventDefault();
                      },
                      onChange: () => {
                        if (!disabled && !readOnly) {
                          model.set(option.value);
                          void nextTick(syncRadios);
                        }
                      },
                    }),
                    option.label,
                  ],
                );
          }),
        ],
        {
          root: mergeProps(attrs, { id: givenId, class: "hw-toggle-group", ref: group, "data-hw-readonly": readOnly || undefined, "data-variant": props.variant }),
          labelHidden: props.labelHidden,
          end: props.multiple
            ? submitted.value.map((value) =>
                h("input", {
                  type: "hidden",
                  name: props.name,
                  form: props.form,
                  value,
                  disabled: field.value.disabled,
                }),
              )
            : [],
        },
      );
    };
  },
});
