import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, useId, watchEffect, withDirectives } from "vue";
import type { PropType } from "vue";
import { checkSegmentOptions, moveGroupFocus, observeReadonlyChoice, toggleOption, warnIgnored } from "@hawiyah/core/internal";
import type { Option } from "@hawiyah/core";
import { Button } from "./button.js";
import { choiceAnswerProps, useChoiceClear } from "./choice-clear.js";
import { Icon } from "./icon.js";
import { hasContent, joinIds, needText, optionalText, requiredMarker, sharedText, useFailedSubmission, useFormReset, useRequiredMessage, useSettings, useValue, validity } from "./shared.js";
import { vTooltipBubble } from "./tooltip-trigger.js";

export const ToggleGroup = defineComponent({
  name: "HwToggleGroup",
  inheritAttrs: false,
  props: {
    /** The segments, in the order in which they stand and in which several values are reported. An option may carry fields
     * of its own: the slot and the event give the record back. */
    options: { type: Array as PropType<readonly Option[]>, required: true },
    /** Legend text; optional only when aria-label or aria-labelledby names the group. */
    label: String,
    hint: String,
    error: String,
    /** Single selection: every radio is required. Multiple: at least one option, with `requiredMessage`. */
    required: Boolean,
    /** `requiredMessage` is asked for when `multiple` and `required` are set. The other two belong to a single choice. */
    ...choiceAnswerProps,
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
    /** A segment shows its icon alone, and its label in a bubble while the pointer rests on it or it has the keyboard focus.
     * Every option then needs an icon. */
    iconOnly: Boolean,
    /** Equal columns over the whole width of the container. */
    fullWidth: Boolean,
    /** `vertical` puts the segments under each other. */
    orientation: { type: String as PropType<"horizontal" | "vertical">, default: "horizontal" },
  },
  emits: { "update:modelValue": (_value: string | string[], _option?: Option | Option[]) => true },
  setup(props, { attrs, emit, slots }) {
    const id = `hw-${useId()}`;
    const element = ref<HTMLInputElement>();
    const group = ref<HTMLFieldSetElement>();
    const failed = ref(false), settings = useSettings();
    useRequiredMessage(group, () => props.multiple ? undefined : sharedText("ToggleGroup", "requiredMessage", props.requiredMessage, settings));
    useFailedSubmission(group, failed);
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
      constraint.value?.setCustomValidity(validity("ToggleGroup", "requiredMessage", Boolean(!props.disabled && !submitted.value.length), props.requiredMessage, "multiple and required are set", settings));
    }, { flush: "post" });
    const reasonOf = (option: Option, index: number) => option.disabled && optionalText(option.disabledReason) ? `${id}-${index}-reason` : undefined;
    return () => {
      // A forwarded aria-label or aria-labelledby names the group; otherwise `label` is required text.
      const named = optionalText(attrs["aria-label"]) || optionalText(attrs["aria-labelledby"]);
      const legend = named ? optionalText(props.label) : needText("ToggleGroup", "label", props.label);
      const labelledBy = named ? attrs["aria-labelledby"] as string | undefined : legend && `${id}-legend`;
      checkSegmentOptions("ToggleGroup", props.options, props.iconOnly && !slots.item);
      if (props.multiple && optionalText(props.clearLabel)) warnIgnored("ToggleGroup", "clearLabel", "with multiple");
      return h(
        "fieldset",
        mergeProps(props.multiple ? {} : { role: "radiogroup" }, attrs, {
          class: "hw-toggle-group",ref:group,"data-hw-readonly":props.readonly || undefined,
          "data-variant": props.variant,
          "data-orientation": props.orientation,
          ...props.fullWidth ? { "data-full-width": "true" } : {},
          disabled: props.disabled,
          ...props.multiple ? {} : {
            "aria-required": props.required || undefined,
            "aria-orientation": props.orientation === "vertical" ? "vertical" : undefined,
            "aria-labelledby": labelledBy,
          },
          "aria-describedby": joinIds(attrs["aria-describedby"], props.hint && `${id}-hint`, props.error && `${id}-error`),
          "aria-invalid": props.error || failed.value ? true : attrs["aria-invalid"],
          onKeydown: (event: KeyboardEvent) => {
            if (props.multiple && group.value) moveGroupFocus(event, Array.from(group.value.querySelectorAll<HTMLElement>(".hw-toggle-group-list > button")));
          },
        }),
        [
          legend ? h("legend", { class: props.labelHidden ? "hw-label hw-sr-only" : "hw-label", id: `${id}-legend` }, [legend, props.required && requiredMarker()]) : null,
          props.multiple
            ? h("input", { ref: element, type: "hidden", form: props.form, disabled: true })
            : null,
          props.multiple && props.required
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
            const disabled = props.disabled || option.disabled;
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
                    focusableWhenDisabled: reason && !props.disabled ? true : undefined,
                    "aria-pressed": selected,
                    "aria-disabled": props.readonly || undefined,
                    onClick: () => {
                      if (disabled || props.readonly) return;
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
                    ...content(),
                  ],
                );
          })),
          ...props.options.map((option, index) => {
            const reason = reasonOf(option, index);
            return reason ? h("p", { key: `${option.value}-reason`, class: "hw-option-reason", id: reason }, option.disabledReason) : null;
          }),
          props.multiple ? null : clear({ shown: Boolean(model.value.value) && !props.disabled && !props.readonly, required: props.required, labelledBy }),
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
