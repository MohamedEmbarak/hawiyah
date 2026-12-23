import { defineComponent, h, mergeProps, nextTick, ref } from "vue";
import type { PropType } from "vue";
import { normalizeRatingMax, normalizeRatingValue } from "@hawiyah/core";
import { isDisabled } from "@hawiyah/core/internal";
import { choiceAnswerProps, useChoiceClear } from "./choice-clear.js";
import { cssValue, optionalText, requiredMarker, sharedText, textOf, useFailedSubmission, useField, useFormReset, useRequiredMessage, useSettings, useValue } from "./shared.js";
import { numberProps } from "./value-props.js";

// A rating counts from 1 in whole stars.
const { formatValue: _ratingHasNoFormat, min: _ratingHasNoMin, step: _ratingHasNoStep, ...ratingNumberProps } = numberProps;
export const Rating = defineComponent({
  name: "HwRating",
  inheritAttrs: false,
  props: {
    ...ratingNumberProps,
    defaultValue: { type: Number, default: 0 },
    max: { type: Number, default: 5 },
    /** The name of each star, such as "3 of 5". */
    getRatingLabel: [String, Function] as PropType<string | ((value: number, max: number) => string)>,
    ...choiceAnswerProps,
  },
  emits: { "update:modelValue": (_value: number) => true },
  setup(props, { attrs, emit }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const group = ref<HTMLElement>(), settings = useSettings();
    useRequiredMessage(group, () => sharedText("Rating", "requiredMessage", props.requiredMessage, settings));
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
    const clear = useChoiceClear("Rating", group, props, () => { model.set(0); void nextTick(syncRadios); });
    return () => {
      const count = normalizeRatingMax(props.max);
      const current = Math.floor(normalizeRatingValue(model.value.value, count));
      // The radio buttons take the name and the form, not the fieldset.
      const { name, form, ...rest } = attrs, legend = `${field.id.value}-legend`, named = attrs["aria-label"] || attrs["aria-labelledby"];
      const labelledBy = props.label && !named ? legend : field.controlAttrs.value["aria-labelledby"] as string | undefined;
      return h(
        "fieldset",
        mergeProps({ role: "radiogroup" }, rest, {
          ref: group,
          class: "hw-field hw-rating",
          disabled: props.disabled,
          "data-hw-readonly": props.readonly || undefined,
          "aria-labelledby": labelledBy,
          "aria-required": props.required || undefined,
          "aria-describedby": field.controlAttrs.value["aria-describedby"],
          "aria-invalid": field.controlAttrs.value["aria-invalid"],
        }),
        [
          props.label && h("legend", { class: "hw-label", id: legend }, [props.label, props.required && requiredMarker()]),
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
                  name: name ?? `${field.id.value}-rating`,
                  form,
                  value: index + 1,
                  checked: current === index + 1,
                  required: props.required,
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
          clear({ shown: current > 0 && !props.disabled && !props.readonly, required: props.required, labelledBy }),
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
    getValueLabel: [String, Function] as PropType<string | ((value: number, max: number) => string)>,
  },
  setup(props, {attrs}) {
    return () => {
      const total = normalizeRatingMax(props.max), score = normalizeRatingValue(props.value, total);
      return h('div', mergeProps(attrs, {class: 'hw-rating-display', role: 'img', 'aria-label': optionalText(attrs['aria-label']) ?? (optionalText(attrs['aria-labelledby']) ? undefined : textOf('RatingDisplay', 'getValueLabel', props.getValueLabel, [score, total]))}), [
        h('span', {class: 'hw-rating-stars', 'aria-hidden': 'true'}, Array.from({length: total}, (_, index) => h('span', {class: 'hw-rating-star', key: index}, ['★', h('span', {class: 'hw-rating-fill', ...cssValue('--hw-rating-fill', `${Math.min(1, Math.max(0, score - index)) * 100}%`)})]))),
        props.showValue && h('span', {class: 'hw-rating-score', 'aria-hidden': 'true'}, `${score}/${total}`),
      ]);
    };
  },
});
