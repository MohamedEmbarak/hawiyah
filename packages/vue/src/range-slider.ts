import { defineComponent, h, mergeProps, nextTick, ref } from "vue";
import type { PropType } from "vue";
import { clampRange, isDisabled } from "@hawiyah/core/internal";
import { needText, ownText, requiredMarker, useFailedSubmission, useField, useFormReset, useValue } from "./shared.js";
import { numberProps } from "./value-props.js";

export const RangeSlider = defineComponent({
  name: "HwRangeSlider",
  inheritAttrs: false,
  props: {
    ...numberProps,
    /** 'sm' makes each row lower. The thumbs and the tracks stay as they are. */
    size: { type: String as PropType<"sm" | "md">, default: "md" },
    modelValue: Array as unknown as PropType<readonly [number, number]>,
    /** No declared default: the empty value is [min, max]. */
    defaultValue: {
      type: Array as unknown as PropType<readonly [number, number]>,
      default: undefined,
    },
    lowerLabel: { type: String, required: true },
    upperLabel: { type: String, required: true },
    /** Visible text of the whole range; without it no output is rendered. In a string `{lower}` and `{upper}` are the
     * values as `formatValue` prints them. */
    getRangeLabel: [String, Function] as PropType<string | ((lower: number, upper: number) => string)>,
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
      const rangeLabel = ownText("RangeSlider", "getRangeLabel", props.getRangeLabel) as ((lower: number | string, upper: number | string) => string) | undefined;
      const printed = (value: number) => typeof props.getRangeLabel === "string" ? props.formatValue?.(value) ?? value : value;
      return h(
        "fieldset",
        mergeProps(attrs, {
          ref: group,
          class: "hw-field hw-range-slider",
          "data-size": props.size,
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
          rangeLabel &&
            h("output", { class: "hw-range-slider-value", for: `${field.id.value}-lower ${field.id.value}-upper` }, rangeLabel(printed(values[0]), printed(values[1]))),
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
