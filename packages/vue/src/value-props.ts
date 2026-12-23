import type { PropType } from "vue";
import { fieldDecorationProps, fieldStateProps } from "./field.js";

export const textProps = {
  ...fieldDecorationProps,
  modelValue: String,
  defaultValue: { type: String, default: "" },
  ...fieldStateProps,
} as const;
export const numberProps = {
  ...fieldDecorationProps,
  modelValue: Number,
  /** No declared default: the empty value is the component's own (Slider: the middle of the scale). */
  defaultValue: { type: Number, default: undefined },
  /** 0 without it. */
  min: Number,
  /** 100 without it. */
  max: Number,
  step: [Number, String] as PropType<number | "any">,
  ...fieldStateProps,
  /** Text of a value for assistive technology (aria-valuetext) and for the shown value; no adapter formats numbers itself. */
  formatValue: Function as PropType<(value: number) => string>,
} as const;
export const arrayProps = {
  ...fieldDecorationProps,
  modelValue: Array as PropType<readonly string[]>,
  defaultValue: {
    type: Array as PropType<readonly string[]>,
    default: () => [],
  },
  ...fieldStateProps,
} as const;
