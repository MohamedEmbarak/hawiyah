import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watchEffect, withDirectives } from "vue";
import type { PropType } from "vue";
import { checkSegmentOptions, getGroupControl, moveGroupFocus, observeReadonlyChoice, toggleOption, warnIgnored } from "@hawiyah/core/internal";
import type { Option } from "@hawiyah/core";
import { Button } from "./button.js";
import { choiceAnswerProps, useChoiceClear } from "./choice-clear.js";
import { fieldDecorationProps, fieldStateProps, renderGroup, useFieldControl } from "./field.js";
import { Icon } from "./icon.js";
import { controlHandle, hasContent, optionalText, sharedText, useFormReset, useRequiredMessage, useSettings, useValue, validity } from "./shared.js";
import { vTooltipBubble } from "./tooltip-trigger.js";

export const ToggleGroup = defineComponent({
  name: "HwToggleGroup",
  inheritAttrs: false,
  props: {
    /** `label` is the legend text; optional only when aria-label, aria-labelledby or a Field names the group. With `required`
     * every radio of a single selection is required, and a multiple one needs at least one option, with `requiredMessage`. */
    ...fieldDecorationProps,
    ...fieldStateProps,
    /** The segments, in the order in which they stand and in which several values are reported. An option may carry fields
     * of its own: the slot and the event give the record back. */
    options: { type: Array as PropType<readonly Option[]>, required: true },
    /** `requiredMessage` is asked for when `multiple` and `required` are set. The other two belong to a single choice. */
    ...choiceAnswerProps,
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
    /** A segment shows its icon alone, and its label in a bubble while the pointer rests on it or it has the keyboard focus.
     * Every option then needs an icon. */
    iconOnly: Boolean,
    /** Equal columns over the whole width of the container. */
    fullWidth: Boolean,
    /** `vertical` puts the segments under each other. */
    orientation: { type: String as PropType<"horizontal" | "vertical">, default: "horizontal" },
  },
  emits: { "update:modelValue": (_value: string | string[], _option?: Option | Option[]) => true },
  setup(props, { attrs, emit, slots, expose }) {
    const element = ref<HTMLInputElement>();
    const group = ref<HTMLFieldSetElement>();
    const settings = useSettings();
    expose(controlHandle(group, getGroupControl));
    useRequiredMessage(group, () => props.multiple ? undefined : sharedText("ToggleGroup", "requiredMessage", props.requiredMessage, settings));
    const field = useFieldControl(props, attrs, { element: group, component: "ToggleGroup", group: () => props.multiple || "radiogroup" });
    let guards: ReturnType<typeof observeReadonlyChoice>[]=[];
    const bindGuards=()=>{guards.forEach(guard=>guard.destroy());guards=Array.from(group.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [],observeReadonlyChoice);};
    onMounted(bindGuards);onUpdated(bindGuards);onBeforeUnmount(()=>guards.forEach(guard=>guard.destroy()));
    const empty = (): string | readonly string[] => props.multiple ? [] : "";
    const model = useValue(
      () => props.modelValue,
      props.defaultValue ?? empty(),
      (next) => {
        if (typeof next === "string") emit("update:modelValue", next, props.options.find(option => option.value === next));
        else emit("update:modelValue", [...next], props.options.filter(option => next.includes(option.value)));
      },
    );
    // The radios show the state: after a reset, and after a choice that a controlled value did not follow.
    const syncRadios = () => {
      group.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(radio => {
        radio.checked = radio.value === model.value.value;
      });
    };
    useFormReset(element, () => model.set(props.defaultValue ?? empty()), syncRadios);
    const clear = useChoiceClear("ToggleGroup", group, props, () => model.set(""));
    const submitted = computed(() => Array.isArray(model.value.value) ? model.value.value.filter(value => props.options.some(option => option.value === value && !option.disabled)) : []);
    // Toggle buttons take no part in constraint validation: a checkbox carries the constraint of a required multiple group.
    const constraint = ref<HTMLInputElement>();
    watchEffect(() => {
      constraint.value?.setCustomValidity(validity("ToggleGroup", "requiredMessage", Boolean(!field.value.disabled && !submitted.value.length), props.requiredMessage, "multiple and required are set", settings));
    }, { flush: "post" });
    const reasonOf = (option: Option, index: number) => option.disabled && optionalText(option.disabledReason) ? `${field.value.id}-${index}-reason` : undefined;
    return () => {
      const { id, givenId, labelId, required, readOnly } = field.value;
      checkSegmentOptions("ToggleGroup", props.options, props.iconOnly && !slots.item);
      if (props.multiple && optionalText(props.clearLabel)) warnIgnored("ToggleGroup", "clearLabel", "with multiple");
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
          h("div", { class: "hw-toggle-group-list" }, props.options.map((option, index) => {
            const selected = props.multiple
              ? Array.isArray(model.value.value) &&
                model.value.value.includes(option.value)
              : model.value.value === option.value;
            const disabled = field.value.disabled || option.disabled;
            const own = slots.item?.({ item: option, index }), drawn = own && hasContent(own);
            const alone = props.iconOnly && Boolean(drawn || option.icon);
            const reason = reasonOf(option, index);
            const aria = {
              "aria-label": drawn && !alone ? option.label : undefined,
              "aria-labelledby": alone ? `${id}-${index}-name` : undefined,
              "aria-describedby": reason,
            };
            const content = () => [
              ...drawn ? own : [option.icon ? h(Icon, { name: option.icon }) : null, alone ? null : option.label],
              alone ? withDirectives(h("span", { class: "hw-tooltip", role: "tooltip", id: `${id}-${index}-name`, hidden: true }, option.label), [[vTooltipBubble]]) : null,
            ];
            return props.multiple
              ? h(
                  Button,
                  {
                    key: option.value,
                    variant: "secondary",
                    size: "md",
                    ...aria,
                    "data-disabled": disabled ? "true" : undefined,
                    disabled,
                    focusableWhenDisabled: reason && !field.value.disabled ? true : undefined,
                    "aria-pressed": selected,
                    "aria-disabled": readOnly || undefined,
                    onClick: () => {
                      if (disabled || readOnly) return;
                      const held = model.asked(), values = Array.isArray(held) ? held : [];
                      model.set(toggleOption(props.options, values, option.value, !values.includes(option.value)));
                    },
                  },
                  content,
                )
              : h(
                  "label",
                  { key: option.value, "data-selected": selected ? "true" : undefined, "data-disabled": disabled ? "true" : undefined },
                  [
                    h("input", {
                      ref: index === 0 ? element : undefined,
                      type: "radio",
                      ...aria,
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
                    ...content(),
                  ],
                );
          })),
          ...props.options.map((option, index) => {
            const reason = reasonOf(option, index);
            return reason ? h("p", { key: `${option.value}-reason`, class: "hw-option-reason", id: reason }, option.disabledReason) : null;
          }),
          props.multiple ? null : clear({ shown: Boolean(model.value.value) && !field.value.disabled && !readOnly, required, labelledBy: labelId }),
        ],
        {
          root: mergeProps(attrs, {
            id: givenId, class: "hw-toggle-group", ref: group, "data-hw-readonly": readOnly || undefined,
            "data-variant": props.variant,
            "data-orientation": props.orientation,
            ...props.fullWidth ? { "data-full-width": "true" } : {},
            ...!props.multiple && props.orientation === "vertical" ? { "aria-orientation": "vertical" } : {},
            onKeydown: (event: KeyboardEvent) => {
              if (props.multiple && group.value) moveGroupFocus(event, Array.from(group.value.querySelectorAll<HTMLElement>(".hw-toggle-group-list > button")));
            },
          }),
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
