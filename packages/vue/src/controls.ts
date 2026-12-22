import { computed, defineComponent, h, mergeProps, nextTick, onUpdated, ref, watch, watchEffect } from "vue";
import type { PropType, VNode } from "vue";
import { evaluateFileSelection, filterOptions, normalizePinInput, normalizeRatingMax, normalizeRatingValue, prepareRemovalFocus } from "@hawiyah/core";
import type { Option } from "@hawiyah/core";
import { clampRange, hasText, isDisabled, isFileDrag, isNumberStepLimit, setOwnValidity, stepNumberInput } from "@hawiyah/core/internal";
import type { NumberStepRules } from "@hawiyah/core/internal";
import { Button, decorate } from "./forms.js";
import { appearanceProps, decorationProps, hasContent, joinIds, needText, optionalText, requiredMarker, showHeldText, textOf, useFailedSubmission, useField, useFormReset, useValue, validity } from "./shared.js";

const textProps = {
  ...decorationProps,
  modelValue: String,
  defaultValue: { type: String, default: "" },
  disabled: Boolean,
  readonly: Boolean,
} as const;
const numberProps = {
  ...decorationProps,
  modelValue: Number,
  /** No declared default: the empty value is the component's own (Slider (min + max) / 2). */
  defaultValue: { type: Number, default: undefined },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  disabled: Boolean,
  readonly: Boolean,
  /** Text of a value for assistive technology (aria-valuetext) and for the shown value; no adapter formats numbers itself. */
  formatValue: Function as PropType<(value: number) => string>,
} as const;
// A rating counts from 1 in whole stars.
const { formatValue: _ratingHasNoFormat, min: _ratingHasNoMin, step: _ratingHasNoStep, ...ratingNumberProps } = numberProps;
const arrayProps = {
  ...decorationProps,
  modelValue: Array as PropType<readonly string[]>,
  defaultValue: {
    type: Array as PropType<readonly string[]>,
    default: () => [],
  },
  disabled: Boolean,
  readonly: Boolean,
} as const;
/** An addon element exists only with content: a slot whose v-if is false renders nothing. */
const inputAddon = (content: VNode[] | undefined) => hasContent(content) ? h("span", { class: "hw-input-addon" }, content) : null;
export const InputGroup = defineComponent({
  name: "HwInputGroup",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () =>
      h("div", mergeProps(attrs, { class: "hw-input-group" }), [
        inputAddon(slots.start?.()),
        slots.default?.(),
        inputAddon(slots.end?.()),
      ]);
  },
});
export const PasswordField = defineComponent({
  name: "HwPasswordField",
  inheritAttrs: false,
  props: {
    ...textProps,
    ...appearanceProps,
    showLabel: { type: String, required: true },
    hideLabel: { type: String, required: true },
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
            class: ["hw-password-control", "hw-password-field"],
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
                  () => props.toggleVariant === 'text' ? (shown.value.value ? optionalText(props.hideLabel) : optionalText(props.showLabel)) : h('span', { class: 'hw-password-icon', 'aria-hidden': 'true' }),
                )
          ],
        ),
      );
  },
});
export {SearchField} from './search-field.js';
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
        () => h("span", { class: "hw-icon", "data-icon": direction === "up" ? "add-01" : "minus-sign", "data-size": "md", "aria-hidden": "true" }),
      );
    return () => {
      const steps = hasText(props.incrementLabel) || hasText(props.decrementLabel);
      const increment = steps ? needText("NumberField", "incrementLabel", props.incrementLabel, "decrementLabel is given") : undefined;
      const decrement = steps ? needText("NumberField", "decrementLabel", props.decrementLabel, "incrementLabel is given") : undefined;
      const control = h(
        "input",
        mergeProps(attrs, field.controlAttrs.value, {
          ref: element,
          class: "hw-input hw-number-field",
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
        increment && decrement ? h("div", { class: "hw-number-field-control" }, [step("down", decrement), control, step("up", increment)]) : control,
      );
    };
  },
});
export const Slider = defineComponent({
  name: "HwSlider",
  inheritAttrs: false,
  props: { ...numberProps, showValue: Boolean },
  emits: { "update:modelValue": (_value: number) => true },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
    // Empty value: the midpoint, as a native range input without a value.
    const target = () => props.defaultValue ?? (props.min + props.max) / 2;
    const model = useValue(
      () => props.modelValue,
      target(),
      (v) => emit("update:modelValue", v),
    );
    useFormReset(element, () => model.set(target()), () => {
      if (element.value) element.value.value = String(model.value.value);
    });
    const heldText = showHeldText(element, () => String(model.value.value));
    expose({ element, focus: () => element.value?.focus() });
    return () => {
      const value = model.value.value;
      const text = props.formatValue ? props.formatValue(value) : undefined;
      return decorate(
        props,
        field.id.value,
        [h(
          "input",
          mergeProps(attrs, field.controlAttrs.value, {
            ref: element,
            class: "hw-slider",
            type: "range",
            min: props.min,
            max: props.max,
            step: props.step,
            value,
            // A range input always has a value: `required` shows the marker only.
            required: undefined,
            "aria-valuetext": text ?? attrs["aria-valuetext"],
            disabled: props.disabled,
            "aria-readonly": props.readonly || undefined,
            onPointerdown: (event: PointerEvent) => {
              if (props.readonly) event.preventDefault();
            },
            onKeydown: (event: KeyboardEvent) => {
              if (props.readonly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) event.preventDefault();
            },
            onInput: (event: Event) => {
              const input = event.target as HTMLInputElement;
              if (props.readonly || isDisabled(input)) {
                input.value = String(model.value.value);
                return;
              }
              model.set(input.valueAsNumber);
            },
          }, heldText),
        ), props.showValue && h("output", { class: "hw-slider-value", for: field.id.value }, text ?? String(value))],
      );
    };
  },
});
export const RangeSlider = defineComponent({
  name: "HwRangeSlider",
  inheritAttrs: false,
  props: {
    ...numberProps,
    modelValue: Array as unknown as PropType<readonly [number, number]>,
    /** No declared default: the empty value is [min, max]. */
    defaultValue: {
      type: Array as unknown as PropType<readonly [number, number]>,
      default: undefined,
    },
    lowerLabel: { type: String, required: true },
    upperLabel: { type: String, required: true },
    /** Visible text of the whole range; without it no output is rendered. */
    getRangeLabel: Function as PropType<(lower: number, upper: number) => string>,
    name: String,
    lowerName: String,
    upperName: String,
    form: String,
  },
  emits: { "update:modelValue": (_value: [number, number]) => true },
  setup(props, { attrs, emit }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const upper = ref<HTMLInputElement>();
    const group = ref<HTMLElement>();
    useFailedSubmission(group, field.failed);
    const target = (): readonly [number, number] => props.defaultValue ?? [props.min, props.max];
    const model = useValue(
      () => props.modelValue,
      target(),
      (v) => emit("update:modelValue", [...v]),
    );
    // The thumbs show the value: after a reset, and after a change that a controlled value did not follow.
    const show = () => {
      const lower = element.value, high = upper.value;
      if (!lower || !high) return;
      const values = clampRange([...model.value.value], props.min, props.max, "lower");
      // Widen the bounds first so that neither thumb is clamped by the other's stale value.
      lower.max = String(props.max); high.min = String(props.min);
      lower.value = String(values[0]); high.value = String(values[1]);
      lower.max = String(values[1]); high.min = String(values[0]);
    };
    useFormReset(element, () => model.set(target()), show);
    return () => {
      const values = clampRange(
        [...model.value.value],
        props.min,
        props.max,
        "lower",
      );
      return h(
        "fieldset",
        mergeProps(attrs, {
          ref: group,
          class: "hw-field hw-range-slider",
          disabled: props.disabled,
          "aria-describedby": field.controlAttrs.value["aria-describedby"],
          "aria-invalid": field.controlAttrs.value["aria-invalid"],
        }),
        [
          props.label && h("legend", { class: "hw-label" }, [props.label, props.required && requiredMarker()]),
          ...(["lower", "upper"] as const).map((side, index) =>
            h("label", { class: "hw-label" }, [
              side === "lower" ? needText("RangeSlider", "lowerLabel", props.lowerLabel) : needText("RangeSlider", "upperLabel", props.upperLabel),
              h("input", {
                ref: index === 0 ? element : upper,
                id: `${field.id.value}-${side}`,
                type: "range",
                class: "hw-slider",
                name: side === "lower" ? props.lowerName ?? props.name : props.upperName ?? props.name,
                form: props.form,
                "aria-valuetext": props.formatValue?.(values[index]!),
                min: index === 0 ? props.min : values[0],
                max: index === 0 ? values[1] : props.max,
                step: props.step,
                value: values[index],
                disabled: props.disabled,
                "aria-readonly": props.readonly || undefined,
                onPointerdown: (event: PointerEvent) => {
                  if (props.readonly) event.preventDefault();
                },
                onKeydown: (event: KeyboardEvent) => {
                  if (props.readonly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key))
                    event.preventDefault();
                },
                onInput: (event: Event) => {
                  const input = event.target as HTMLInputElement;
                  if (props.readonly || isDisabled(input)) {
                    input.value = String(values[index]);
                    return;
                  }
                  const next = clampRange([...model.asked()], props.min, props.max, "lower");
                  next[index] = input.valueAsNumber;
                  model.set(clampRange(next, props.min, props.max, side));
                  void nextTick(show);
                },
              }),
            ]),
          ),
          props.getRangeLabel &&
            h("output", { class: "hw-range-slider-value", for: `${field.id.value}-lower ${field.id.value}-upper` }, props.getRangeLabel(values[0], values[1])),
          props.hint &&
            h(
              "p",
              { id: `${field.id.value}-hint`, class: "hw-hint" },
              props.hint,
            ),
          props.error &&
            h(
              "p",
              { id: `${field.id.value}-error`, class: "hw-error" },
              props.error,
            ),
        ],
      );
    };
  },
});
export const Rating = defineComponent({
  name: "HwRating",
  inheritAttrs: false,
  props: {
    ...ratingNumberProps,
    defaultValue: { type: Number, default: 0 },
    max: { type: Number, default: 5 },
    getRatingLabel: { type: Function as PropType<(value: number, max: number) => string>, required: true },
  },
  emits: { "update:modelValue": (_value: number) => true },
  setup(props, { attrs, emit }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const group = ref<HTMLElement>();
    useFailedSubmission(group, field.failed);
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", v),
    );
    // The radios show the state: after a reset, and after a choice that a controlled value did not follow.
    const syncRadios = () => {
      const current = Math.floor(normalizeRatingValue(model.value.value, normalizeRatingMax(props.max)));
      element.value?.closest("fieldset")?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(input => {
        input.checked = Number(input.value) === current;
      });
    };
    useFormReset(element, () => model.set(props.defaultValue), syncRadios);
    return () => {
      const count = normalizeRatingMax(props.max);
      const current = Math.floor(normalizeRatingValue(model.value.value, count));
      return h(
        "fieldset",
        mergeProps(attrs, {
          ref: group,
          class: "hw-field hw-rating",
          disabled: props.disabled,
          "data-hw-readonly": props.readonly || undefined,
          "aria-describedby": field.controlAttrs.value["aria-describedby"],
          "aria-invalid": field.controlAttrs.value["aria-invalid"],
        }),
        [
          props.label && h("legend", { class: "hw-label" }, [props.label, props.required && requiredMarker()]),
          ...Array.from({ length: count }, (_, index) =>
            h(
              "label",
              {
                "data-selected": index < current ? "true" : undefined,
              },
              [
                h("input", {
                  ref: index === 0 ? element : undefined,
                  type: "radio",
                  name: attrs.name ?? `${field.id.value}-rating`,
                  form: attrs.form,
                  value: index + 1,
                  checked: current === index + 1,
                  required: props.required,
                  disabled: props.disabled,
                  "aria-label": textOf("Rating", "getRatingLabel", props.getRatingLabel, [index + 1, count]),
                  "aria-disabled": props.readonly || undefined,
                  onClick: (event: MouseEvent) => {
                    if (props.readonly) {
                      event.preventDefault();
                      // Radios activate before click; restore the whole native group when cancellation rolls back only the target.
                      element.value?.closest('fieldset')?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(input => {
                        input.checked = Number(input.value) === current;
                      });
                    }
                  },
                  onKeydown: (event: KeyboardEvent) => {
                    if (props.readonly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
                  },
                  onChange: (event: Event) => {
                    if (!props.readonly && !isDisabled(event.currentTarget as HTMLInputElement))
                      model.set(index + 1);
                    void nextTick(syncRadios);
                  },
                }),
                h("span", { "aria-hidden": "true" }, "★"),
              ],
            ),
          ),
          props.hint &&
            h(
              "p",
              { id: `${field.id.value}-hint`, class: "hw-hint" },
              props.hint,
            ),
          props.error &&
            h(
              "p",
              { id: `${field.id.value}-error`, class: "hw-error" },
              props.error,
            ),
        ],
      );
    };
  },
});
/** Read-only aggregate score; Rating remains an integer radio input. */
export const RatingDisplay = defineComponent({
  name: 'HwRatingDisplay', inheritAttrs: false,
  props: {
    value: {type: Number, default: 0},
    max: {type: Number, default: 5}, showValue: {type: Boolean, default: true},
    getValueLabel: Function as PropType<(value: number, max: number) => string>,
  },
  setup(props, {attrs}) {
    return () => {
      const total = normalizeRatingMax(props.max), score = normalizeRatingValue(props.value, total);
      return h('div', mergeProps(attrs, {class: 'hw-rating-display', role: 'img', 'aria-label': optionalText(attrs['aria-label']) ?? (optionalText(attrs['aria-labelledby']) ? undefined : textOf('RatingDisplay', 'getValueLabel', props.getValueLabel, [score, total]))}), [
        h('span', {class: 'hw-rating-stars', 'aria-hidden': 'true'}, Array.from({length: total}, (_, index) => h('span', {class: 'hw-rating-star', key: index}, ['★', h('span', {class: 'hw-rating-fill', style: {'--hw-rating-fill': `${Math.min(1, Math.max(0, score - index)) * 100}%`}})]))),
        props.showValue && h('span', {class: 'hw-rating-score', 'aria-hidden': 'true'}, `${score}/${total}`),
      ]);
    };
  },
});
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
    // Focus left an incomplete code.
    const incomplete = ref(false);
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
    useFailedSubmission(element, field.failed);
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
            "aria-invalid": incomplete.value ? true : field.controlAttrs.value["aria-invalid"],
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
          }, heldText),
        ),
      );
    };
  },
});
export const TagInput = defineComponent({
  name: "HwTagInput",
  inheritAttrs: false,
  props: {
    ...arrayProps,
    requiredMessage: String,
    getRemoveLabel: { type: Function as PropType<(tag: string) => string>, required: true },
  },
  emits: { "update:modelValue": (_value: string[]) => true },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const box = ref<HTMLElement>();
    useFailedSubmission(element, field.failed);
    const query = ref("");
    let composing = false;
    const blocked = () => props.disabled || props.readonly || !!element.value && isDisabled(element.value);
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", [...v]),
    );
    useFormReset(element, () => {
      query.value = "";
      model.set(props.defaultValue);
    }, () => {
      if (element.value) element.value.value = "";
    });
    // A value of its own: a render for another reason leaves a custom validity of the application in place.
    const missing = computed(() => Boolean(field.controlAttrs.value.required && !model.value.value.length));
    watchEffect(() => setOwnValidity(element.value, validity("TagInput", "requiredMessage", missing.value, props.requiredMessage, "required is set")), { flush: "post" });
    expose({ element, focus: () => element.value?.focus() });
    const remove = (value: string) => {
      if (!blocked()) model.set(model.asked().filter((item) => item !== value));
    };
    // After every render: the application may take the tag away only after a confirmation.
    let removing: (() => void) | undefined;
    onUpdated(() => removing?.());
    return () => {
      const { name, form, ...rest } = attrs;
      return decorate(
        props,
        field.id.value,
        h("div", { class: "hw-tag-input", ref: box }, [
          h(
            "ul",
            { role: "list" },
            model.value.value.map((value) =>
              h("li", { class: "hw-chip", key: value }, [
                value,
                h(
                  "button",
                  {
                    type: "button",
                    disabled: props.disabled || props.readonly,
                    "aria-label": textOf("TagInput", "getRemoveLabel", props.getRemoveLabel, [value]),
                    onClick: (event: MouseEvent) => {
                      if (blocked()) return;
                      // Focus moves to the remove button now at the same place, else the previous one, else the input.
                      if (box.value) removing = prepareRemovalFocus(box.value, event.currentTarget as HTMLElement, { item: ".hw-chip", control: "button", fallback: element.value });
                      remove(value);
                    },
                  },
                  h('span', { class: 'hw-icon', 'data-icon': 'cancel-01', 'data-size': 'md', 'aria-hidden': 'true' }),
                ),
                h("input", {
                  type: "hidden",
                  name,
                  form,
                  value,
                  disabled: props.disabled,
                }),
              ]),
            ),
          ),
          h(
            "input",
            mergeProps(rest, field.controlAttrs.value, {
              ref: element,
              form,
              type: "text",
              class: "hw-input",
              value: query.value,
              required: undefined,
              "aria-required": field.controlAttrs.value.required || undefined,
              disabled: props.disabled,
              readonly: props.readonly,
              onInput: (event: Event) => {
                query.value = (event.target as HTMLInputElement).value;
              },
              onCompositionstart: () => { composing = true; },
              onCompositionend: () => { composing = false; },
              onKeydown: (event: KeyboardEvent) => {
                if (event.defaultPrevented || blocked() || composing || event.isComposing || event.ctrlKey || event.altKey || event.metaKey)
                  return;
                if ((event.key === "Enter" || event.key === ",") && query.value.trim()) {
                  event.preventDefault();
                  const value = query.value.trim();
                  if (value && !model.asked().includes(value))
                    model.set([...model.asked(), value]);
                  query.value = "";
                } else if (event.key === "Backspace" && !query.value) {
                  // Focus stays in the text input.
                  const last = model.asked().at(-1);
                  if (last) { event.preventDefault(); remove(last); }
                }
              },
            }),
          ),
        ]),
      );
    };
  },
});
export const MultiSelect = defineComponent({
  name: "HwMultiSelect",
  inheritAttrs: false,
  props: {
    ...arrayProps,
    options: { type: Array as PropType<readonly Option[]>, required: true },
    /** Visible label of the filter input. */
    searchLabel: { type: String, required: true },
    emptyMessage: { type: String, required: true },
    /** Announced politely after the reader filters: the number of options shown. */
    getResultsMessage: { type: Function as PropType<(count: number) => string>, required: true },
    /** Optional status with the number of selected options, present from the first render. */
    getSelectedMessage: Function as PropType<(count: number) => string>,
    requiredMessage: String,
  },
  emits: { "update:modelValue": (_value: string[]) => true },
  setup(props, { attrs, emit }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
    const query = ref("");
    // The results status stays empty until the reader filters, and again after a reset.
    const announce = ref(false);
    // Renders the option rows anew after a reset, so that their checked state is the held value again.
    const resetCount = ref(0);
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", [...v]),
    );
    // Keep caller state intact; only known, enabled choices count or submit.
    const available = (value: string) => props.options.some(option => option.value === value && !option.disabled);
    const selected = computed(() => model.value.value.filter(available));
    useFormReset(element, () => {
      query.value = "";
      announce.value = false;
      model.set(props.defaultValue);
    }, () => {
      if (element.value) element.value.value = "";
      resetCount.value++;
    });
    // A value of its own: a render for another reason leaves a custom validity of the application in place.
    const missing = computed(() => Boolean(field.controlAttrs.value.required && !props.disabled && !selected.value.length));
    watchEffect(() => setOwnValidity(element.value, validity("MultiSelect", "requiredMessage", missing.value, props.requiredMessage, "required is set")), { flush: "post" });
    return () => {
      const options = filterOptions(props.options, query.value);
      const { "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, name, form, ...inputAttrs } = attrs;
      const legend = optionalText(ariaLabel) || optionalText(ariaLabelledby) ? optionalText(props.label) : needText("MultiSelect", "label", props.label);
      const searchLabel = needText("MultiSelect", "searchLabel", props.searchLabel);
      const invalid = field.controlAttrs.value["aria-invalid"];
      return h(
        "fieldset",
        {
          class: "hw-field hw-multi-select",
          disabled: props.disabled,
          "aria-label": ariaLabel,
          "aria-labelledby": ariaLabelledby,
          "aria-describedby": field.controlAttrs.value["aria-describedby"],
          "aria-invalid": invalid,
          "data-hw-readonly": props.readonly ? "true" : undefined,
        },
        [
          legend && h("legend", { class: "hw-label" }, [legend, field.controlAttrs.value.required && requiredMarker()]),
          searchLabel && h("label", { class: "hw-label", for: field.id.value }, searchLabel),
          h(
            "input",
            mergeProps(inputAttrs, {
              ref: element,
              id: field.id.value,
              // The filter input owns the custom validity, so it belongs to the same form as the values.
              form,
              type: "search",
              class: "hw-input",
              "aria-required": field.controlAttrs.value.required || undefined,
              "aria-describedby": field.controlAttrs.value["aria-describedby"],
              "aria-invalid": invalid,
              disabled: props.disabled,
              value: query.value,
              onInput: (event: Event) => {
                query.value = (event.target as HTMLInputElement).value;
                announce.value = true;
              },
            }),
          ),
          h(
            "div",
            { class: "hw-multi-select-options", key: resetCount.value },
            [
              ...options.map((option) =>
                h("label", { class: "hw-choice", key: option.value }, [
                  h("input", {
                    type: "checkbox",
                    class: "hw-checkbox",
                    value: option.value,
                    checked: selected.value.includes(option.value),
                    disabled: props.disabled || option.disabled,
                    "aria-disabled": props.readonly || undefined,
                    onClick: (event: MouseEvent) => {
                      if (props.readonly) event.preventDefault();
                    },
                    onChange: (event: Event) => {
                      if (props.disabled || props.readonly || option.disabled)
                        return;
                      const box = event.target as HTMLInputElement, kept = model.asked().filter(available);
                      model.set(
                        box.checked
                          ? [...kept, option.value]
                          : kept.filter(
                              (value) => value !== option.value,
                            ),
                      );
                      // A choice that a controlled value did not follow is taken back.
                      void nextTick(() => { box.checked = selected.value.includes(option.value); });
                    },
                  }),
                  option.label,
                ]),
              ),
              !options.length && h("p", { class: "hw-hint" }, needText("MultiSelect", "emptyMessage", props.emptyMessage)),
            ],
          ),
          h("span", { class: "hw-sr-only", role: "status", "aria-live": "polite", "aria-atomic": "true" },
            announce.value ? textOf("MultiSelect", "getResultsMessage", props.getResultsMessage, [options.length]) : ""),
          props.getSelectedMessage &&
            h("p", { class: "hw-multi-select-selected", role: "status" }, optionalText(props.getSelectedMessage(selected.value.length))),
          ...selected.value.map((value) =>
            h("input", {
              type: "hidden",
              name,
              form,
              value,
              disabled: props.disabled,
            }),
          ),
          props.hint &&
            h(
              "p",
              { id: `${field.id.value}-hint`, class: "hw-hint" },
              props.hint,
            ),
          props.error &&
            h(
              "p",
              { id: `${field.id.value}-error`, class: "hw-error" },
              props.error,
            ),
        ],
      );
    };
  },
});
export const FileDropzone = defineComponent({
  name: "HwFileDropzone",
  inheritAttrs: false,
  props: {
    ...decorationProps,
    disabled: Boolean,
    readonly: Boolean,
    accept: String,
    multiple: Boolean,
    /** Largest accepted file in bytes. */
    maxSize: Number,
    dropLabel: { type: String, required: true },
    getSelectedMessage: Function as PropType<(files: readonly File[]) => string>,
    /** Error text for a rejected batch; required when accept or maxSize is set. */
    getRejectedMessage: Function as PropType<(rejected: readonly File[]) => string>,
  },
  emits: {
    "update:files": (_files: File[]) => true,
    reject: (_files: File[]) => true,
  },
  setup(props, { attrs, emit, slots, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
    const root = ref<HTMLElement>();
    const dragging = ref(false);
    const selection = ref<File[]>([]);
    // The files of the last rejected batch; the rejection applies until an accepted batch or a reset.
    const rejected = ref<File[]>([]);
    useFormReset(element, () => {
      if (selection.value.length) emit("update:files", []);
      selection.value = [];
      rejected.value = [];
    });
    expose({ element, focus: () => element.value?.focus() });
    const unavailable = () => props.disabled || props.readonly || !element.value || isDisabled(element.value);
    const select = (list: FileList | null, drop = false) => {
      if (unavailable() || !list) return;
      const files = Array.from(list);
      // A batch replaces the selection; a batch with any rejected file leaves the dropzone empty.
      const result = evaluateFileSelection(files, { accept: props.accept, multiple: props.multiple, maxSize: props.maxSize });
      if (result.rejected.length) {
        if (element.value) element.value.value = "";
        // The rejection is reported before the emptied selection, in every adapter.
        const held = selection.value.length > 0;
        selection.value = [];
        rejected.value = result.rejected;
        emit("reject", result.rejected);
        if (held) emit("update:files", []);
        return;
      }
      if (drop && element.value) {
        // A browser that refuses the assignment keeps the previous selection and nothing is notified.
        try { element.value.files = list; } catch { return; }
        if (element.value.files?.length !== files.length) return;
      }
      const changed = selection.value.length > 0 || files.length > 0;
      selection.value = files;
      rejected.value = [];
      if (changed) emit("update:files", files);
    };
    return () => {
      const id = field.id.value;
      const dropLabel = needText("FileDropzone", "dropLabel", props.dropLabel);
      const restricted = Boolean(props.accept) || props.maxSize != null;
      if (restricted) needText("FileDropzone", "getRejectedMessage", props.getRejectedMessage, "accept or maxSize is set");
      const message = props.error || !rejected.value.length ? undefined
        : textOf("FileDropzone", "getRejectedMessage", props.getRejectedMessage, [rejected.value], restricted ? "accept or maxSize is set" : "a selection was rejected");
      const errorText = props.error || message;
      const own = new Set([`${id}-hint`, `${id}-error`]);
      const inherited = String(field.controlAttrs.value["aria-describedby"] ?? "").split(/\s+/).filter(part => part && !own.has(part));
      const required = field.controlAttrs.value.required;
      return h(
        "div",
        {
          ref: root,
          class: "hw-field hw-file-dropzone",
          "data-state": dragging.value ? "dragging" : rejected.value.length ? "error" : undefined,
          "data-hw-readonly": props.readonly ? "true" : undefined,
          onDragover: (event: DragEvent) => {
            if (!isFileDrag(event.dataTransfer)) return;
            event.preventDefault();
            const blocked = unavailable();
            if (event.dataTransfer) event.dataTransfer.dropEffect = blocked ? "none" : "copy";
            dragging.value = !blocked;
          },
          onDragleave: (event: DragEvent) => {
            if (!root.value?.contains(event.relatedTarget as Node | null)) dragging.value = false;
          },
          onDrop: (event: DragEvent) => {
            event.preventDefault();
            dragging.value = false;
            select(event.dataTransfer?.files ?? null, true);
          },
        },
        [
          // The instruction describes the input; the field label (label, a parent Field or ARIA attributes) names it.
          !field.controlAttrs.value["aria-labelledby"] && !optionalText(attrs["aria-label"]) && needText("FileDropzone", "label", props.label) && null,
          props.label && h("label", { class: "hw-label", id: `${id}-label`, for: id }, [props.label, required && requiredMarker()]),
          dropLabel && h("p", { id: `${id}-instruction`, class: "hw-file-dropzone-instruction" }, dropLabel),
          h(
            "input",
            mergeProps(attrs, field.controlAttrs.value, {
              ref: element,
              class: "hw-input",
              type: "file",
              "aria-describedby": joinIds(...inherited, dropLabel && `${id}-instruction`, props.hint && `${id}-hint`, errorText && `${id}-error`),
              "aria-invalid": props.error || rejected.value.length ? true : field.controlAttrs.value["aria-invalid"],
              accept: props.accept,
              multiple: props.multiple,
              disabled: props.disabled,
              "aria-disabled": props.readonly ? "true" : attrs["aria-disabled"],
              onClick: (event: MouseEvent) => {
                if (props.readonly) event.preventDefault();
              },
              onKeydown: (event: KeyboardEvent) => {
                if (props.readonly && (event.key === " " || event.key === "Enter")) event.preventDefault();
              },
              onChange: (event: Event) =>
                select((event.target as HTMLInputElement).files),
            }),
          ),
          props.getSelectedMessage && h("p", { role: "status" }, selection.value.length ? textOf("FileDropzone", "getSelectedMessage", props.getSelectedMessage, [selection.value]) : undefined),
          slots.default?.(),
          props.hint && h("p", { class: "hw-hint", id: `${id}-hint` }, props.hint),
          errorText && h("p", { class: "hw-error", id: `${id}-error`, role: message ? "alert" : undefined }, errorText),
        ],
      );
    };
  },
});
