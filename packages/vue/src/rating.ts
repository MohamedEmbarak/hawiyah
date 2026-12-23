import { defineComponent, h, mergeProps, nextTick, ref } from "vue";
import type { PropType } from "vue";
import { normalizeRatingMax, normalizeRatingValue } from "@hawiyah/core";
import { getGroupControl, isDisabled, normalizeRatingStep, observeRatingPointer } from "@hawiyah/core/internal";
import { controlHandle, cssValue, decorationProps, followElement, optionalText, requiredMarker, textOf, useFailedSubmission, useField, useFormReset, useValue } from "./shared.js";

/** What Rating and RatingDisplay have in common. */
const lookProps = {
  /** The size of the stars; md without it. */
  size: String as PropType<"sm" | "md" | "lg">,
  /** The type of the stars; default without it. brand has the brand color. */
  variant: String as PropType<"default" | "brand">,
} as const;
export const Rating = defineComponent({
  name: "HwRating",
  inheritAttrs: false,
  props: {
    ...decorationProps,
    ...lookProps,
    modelValue: Number,
    defaultValue: { type: Number, default: 0 },
    max: { type: Number, default: 5 },
    disabled: Boolean,
    readonly: Boolean,
    /** 0.5 makes each half of a star a choice of its own. Without it only whole stars can be chosen. */
    step: { type: Number as PropType<1 | 0.5>, default: 1 },
    /** Accessible name of each star. */
    getRatingLabel: [String, Function] as PropType<string | ((value: number, max: number) => string)>,
    /** The word for a value, such as "Good", after the stars: for the star under the pointer, else for the answer. It is hidden
     * from assistive technology, which reads the name of each star. */
    getValueMessage: Function as PropType<(value: number, max: number) => string>,
  },
  emits: { "update:modelValue": (_value: number) => true },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const group = ref<HTMLFieldSetElement>();
    expose(controlHandle(group, getGroupControl));
    useFailedSubmission(group, field.failed);
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", v),
    );
    const answer = () => normalizeRatingStep(model.value.value, props.max, props.step);
    // The radios show the state: after a reset, after a choice that a controlled value did not follow, and after one that a
    // read-only rating refused, because a radio is chosen before its click event.
    const syncRadios = () => {
      const current = answer();
      group.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(input => {
        input.checked = Number(input.value) === current;
      });
    };
    useFormReset(element, () => model.set(props.defaultValue), syncRadios);
    // Only the word for the value reads it, so without one a movement of the pointer renders nothing.
    const pointed = ref<number>();
    followElement(group, root => {
      const pointer = observeRatingPointer(root as HTMLElement, value => { pointed.value = value; });
      return () => pointer.destroy();
    });
    const word = () => {
      const value = props.readonly || props.disabled ? answer() : pointed.value ?? answer();
      return value ? props.getValueMessage?.(value, normalizeRatingMax(props.max)) : "";
    };
    return () => {
      const count = normalizeRatingMax(props.max), current = answer();
      const { name, form, ...rest } = attrs;
      const choice = (value: number, half?: "start" | "end") =>
        h("label", { key: value, "data-half": half }, [
          h("input", {
            ref: value === (half ? 0.5 : 1) ? element : undefined,
            type: "radio",
            name: name ?? `${field.id.value}-rating`,
            form,
            value,
            checked: current === value,
            required: props.required,
            disabled: props.disabled,
            "aria-label": textOf("Rating", "getRatingLabel", props.getRatingLabel, [value, count]),
            "aria-disabled": props.readonly || undefined,
            onClick: (event: MouseEvent) => {
              if (props.readonly) {
                event.preventDefault();
                syncRadios();
              }
            },
            onKeydown: (event: KeyboardEvent) => {
              if (props.readonly && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) event.preventDefault();
            },
            onChange: (event: Event) => {
              if (!props.readonly && !isDisabled(event.currentTarget as HTMLInputElement))
                model.set(value);
              void nextTick(syncRadios);
            },
          }),
          h("span", { "aria-hidden": "true" }),
        ]);
      return h(
        "fieldset",
        mergeProps(rest, {
          ref: group,
          class: "hw-field hw-rating",
          disabled: props.disabled,
          "data-size": props.size,
          "data-variant": props.variant,
          "data-hw-readonly": props.readonly || undefined,
          "aria-describedby": field.controlAttrs.value["aria-describedby"],
          "aria-invalid": field.controlAttrs.value["aria-invalid"],
        }),
        [
          props.label && h("legend", { class: "hw-label" }, [props.label, props.required && requiredMarker()]),
          ...Array.from({ length: count }, (_, index) => props.step === 0.5
            ? h("span", { key: index + 1, class: "hw-rating-item" }, [choice(index + 0.5, "start"), choice(index + 1, "end")])
            : choice(index + 1)),
          props.getValueMessage && h("span", { class: "hw-rating-text", "aria-hidden": "true" }, word()),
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
/** Read-only aggregate score; Rating is the one for an answer. */
export const RatingDisplay = defineComponent({
  name: 'HwRatingDisplay', inheritAttrs: false,
  props: {
    ...lookProps,
    value: {type: Number, default: 0},
    max: {type: Number, default: 5}, showValue: {type: Boolean, default: true},
    getValueLabel: [String, Function] as PropType<string | ((value: number, max: number) => string)>,
    /** The text of the shown score. Without it that is the value, a slash and the maximum. */
    formatValue: Function as PropType<(value: number, max: number) => string>,
  },
  setup(props, {attrs}) {
    return () => {
      const total = normalizeRatingMax(props.max), score = normalizeRatingValue(props.value, total);
      return h('div', mergeProps(attrs, {class: 'hw-rating-display', 'data-size': props.size, 'data-variant': props.variant, role: 'img', 'aria-label': optionalText(attrs['aria-label']) ?? (optionalText(attrs['aria-labelledby']) ? undefined : textOf('RatingDisplay', 'getValueLabel', props.getValueLabel, [score, total]))}), [
        h('span', {class: 'hw-rating-stars', 'aria-hidden': 'true'}, Array.from({length: total}, (_, index) => h('span', {class: 'hw-rating-star', key: index}, [h('span', {class: 'hw-rating-fill', ...cssValue('--hw-rating-fill', `${Math.min(1, Math.max(0, score - index)) * 100}%`)})]))),
        props.showValue && h('span', {class: 'hw-rating-score', 'aria-hidden': 'true'}, props.formatValue ? props.formatValue(score, total) : `${score}/${total}`),
      ]);
    };
  },
});
