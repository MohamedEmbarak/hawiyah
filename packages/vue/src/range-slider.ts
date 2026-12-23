import { computed, defineComponent, h, mergeProps, nextTick, ref } from "vue";
import type { PropType } from "vue";
import { clampRange, getRangeProgress, getSliderScale, isDisabled, moveRangeThumb } from "@hawiyah/core/internal";
import { controlHandle, cssValue, needText, ownText, requiredMarker, useFailedSubmission, useField, useFormReset, useValue } from "./shared.js";
import { limitIds, scaleProps, sliderLegend, useSlider, valueText } from "./slider-parts.js";
import { numberProps } from "./value-props.js";

export const RangeSlider = defineComponent({
  name: "HwRangeSlider",
  inheritAttrs: false,
  props: {
    ...numberProps,
    ...scaleProps,
    modelValue: Array as unknown as PropType<readonly [number, number]>,
    /** No declared default: the empty value is the whole scale. */
    defaultValue: {
      type: Array as unknown as PropType<readonly [number, number]>,
      default: undefined,
    },
    lowerLabel: { type: String, required: true },
    upperLabel: { type: String, required: true },
    /** The smallest distance between the two values, in the unit of the value. A thumb stops there and never pushes the other one. */
    minDistance: Number,
    /** Shows each value beside the label of its thumb. */
    showValue: Boolean,
    /** Visible text of the whole range; without it no output is rendered. In a string `{lower}` and `{upper}` are the
     * values as `formatValue` prints them. */
    getRangeLabel: [String, Function] as PropType<string | ((lower: number, upper: number) => string)>,
    name: String,
    lowerName: String,
    upperName: String,
    form: String,
  },
  emits: {
    "update:modelValue": (_value: [number, number]) => true,
    /** Once when the reader has finished a change: at the release of the pointer, and after each key. */
    commit: (_value: [number, number]) => true,
  },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const upper = ref<HTMLInputElement>();
    const track = ref<HTMLElement>();
    const group = ref<HTMLFieldSetElement>();
    expose(controlHandle(group, () => element.value));
    useFailedSubmission(group, field.failed);
    const scale = computed(() => getSliderScale(props));
    const target = (): readonly [number, number] => props.defaultValue ?? [scale.value.nearest(scale.value.min), scale.value.nearest(scale.value.max)];
    const model = useValue(
      () => props.modelValue,
      target(),
      (v) => emit("update:modelValue", [...v]),
    );
    const shown = () => clampRange(model.value.value, scale.value.min, scale.value.max, "lower");
    // The thumbs show the value: after a reset, and after a change that a controlled value did not follow.
    const show = () => {
      const [low, high] = shown();
      if (element.value) element.value.value = String(low);
      if (upper.value) upper.value.value = String(high);
    };
    useFormReset(element, () => model.set(target()), show);
    const slider = useSlider(track, () => scale.value, shown, (value) => emit("commit", value));
    return () => {
      const values = shown(), id = field.id.value, { min, max, step } = scale.value;
      const [start, end] = values.map((value) => getRangeProgress(value, min, max)) as [number, number];
      const rangeLabel = ownText("RangeSlider", "getRangeLabel", props.getRangeLabel) as ((lower: number | string, upper: number | string) => string) | undefined;
      const printed = (value: number) => typeof props.getRangeLabel === "string" ? props.formatValue?.(value) ?? value : value;
      const names = [needText("RangeSlider", "lowerLabel", props.lowerLabel), needText("RangeSlider", "upperLabel", props.upperLabel)];
      const sides = ["lower", "upper"] as const;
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
          h("div", { class: "hw-range-slider-labels" }, sides.map((side, index) => h("span", { key: side }, [
            h("label", { class: "hw-label", for: `${id}-${side}` }, names[index]),
            props.showValue && h("output", { class: "hw-slider-value", for: `${id}-${side}`, "aria-live": "off" }, props.formatValue ? props.formatValue(values[index]!) : String(values[index])),
          ]))),
          h("div", mergeProps({
            ref: track,
            class: "hw-range-slider-track",
            "data-joined": "true",
            "data-equal": start === end ? "true" : undefined,
            "data-readonly": props.readonly ? "true" : undefined,
          }, cssValue("--hw-range-start", start), cssValue("--hw-range-end", end)), sides.map((side, index) => h("input", {
            key: side,
            ref: index === 0 ? element : upper,
            id: `${id}-${side}`,
            type: "range",
            class: "hw-slider",
            name: side === "lower" ? props.lowerName ?? props.name : props.upperName ?? props.name,
            form: props.form,
            "aria-describedby": limitIds(id, props),
            "aria-valuetext": valueText(values[index]!, props.formatValue, props.marks),
            min,
            max,
            step,
            value: values[index],
            disabled: props.disabled,
            "aria-readonly": props.readonly || undefined,
            onInput: (event: Event) => {
              const input = event.target as HTMLInputElement;
              if (props.readonly || isDisabled(input)) {
                input.value = String(values[index]);
                return;
              }
              slider.step(shown());
              const next = moveRangeThumb(model.asked(), side, input.valueAsNumber, scale.value, props.minDistance);
              input.value = String(next[index]);
              model.set(next);
              void nextTick(show);
            },
          }))),
          ...sliderLegend("RangeSlider", id, props, scale.value, values[0], values[1]),
          rangeLabel &&
            h("output", { class: "hw-range-slider-value", for: `${id}-lower ${id}-upper`, "aria-live": "off" }, rangeLabel(printed(values[0]), printed(values[1]))),
          props.hint &&
            h(
              "p",
              { id: `${id}-hint`, class: "hw-hint" },
              props.hint,
            ),
          props.error &&
            h(
              "p",
              { id: `${id}-error`, class: "hw-error" },
              props.error,
            ),
        ],
      );
    };
  },
});
