import type { PropType } from "vue";
import { decorationProps } from "./shared.js";

export const textProps = {
  ...decorationProps,
  modelValue: String,
  defaultValue: { type: String, default: "" },
  disabled: Boolean,
  readonly: Boolean,
} as const;
export const numberProps = {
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
export const arrayProps = {
  ...decorationProps,
  modelValue: Array as PropType<readonly string[]>,
  defaultValue: {
    type: Array as PropType<readonly string[]>,
    default: () => [],
  },
  disabled: Boolean,
  readonly: Boolean,
} as const;
