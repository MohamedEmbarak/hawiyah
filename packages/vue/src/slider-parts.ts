import { h, nextTick } from "vue";
import type { PropType, Ref, VNodeChild } from "vue";
import { sameValue } from "@hawiyah/core";
import type { SliderMark } from "@hawiyah/core";
import { bindSlider, getSliderMarks, hasText, joinIds } from "@hawiyah/core/internal";
import type { SliderBinding, SliderScale } from "@hawiyah/core/internal";
import { cssValue, followElement } from "./shared.js";

/** What Slider and RangeSlider have in common. */
export const scaleProps = {
  /** The text at the start of the scale, below the track. It is not made from `min`. */
  minLabel: String,
  /** The text at the end of the scale, below the track. */
  maxLabel: String,
  /** Ticks below the track, each with or without a text. */
  marks: Array as PropType<readonly SliderMark[]>,
  /** Only the values of the marks can be chosen. `min` and `max` are then the outer marks, unless they are given. */
  snapToMarks: Boolean,
} as const;
interface ScaleTexts { minLabel?: string; maxLabel?: string; marks?: readonly SliderMark[] }

/** The two texts at the ends of the scale, which describe a thumb, as parts of the frame and as a list of ids. */
export const limitParts = ({ minLabel, maxLabel }: ScaleTexts) => [hasText(minLabel) && "min", hasText(maxLabel) && "max"];
export const limitIds = (id: string, texts: ScaleTexts) => joinIds(...limitParts(texts).map(part => part && `${id}-${part}`));
/** The marks and the two ends of the scale, below the track. `from` and `to` are the ends of the filled part. */
export function sliderLegend(component: string, id: string, { minLabel, maxLabel, marks }: ScaleTexts, scale: SliderScale, from: number, to: number): VNodeChild[] {
  return [
    marks && h("div", { class: "hw-slider-marks", "aria-hidden": "true" }, getSliderMarks(component, marks, scale, from, to).map(({ value, label, place, active }) =>
      h("span", { key: value, class: "hw-slider-mark", "data-active": active ? "true" : undefined, ...cssValue("--hw-slider-mark", place) }, label ? [h("span", { class: "hw-slider-mark-label" }, label)] : []))),
    (hasText(minLabel) || hasText(maxLabel)) && h("div", { class: "hw-slider-limits" }, [
      hasText(minLabel) && h("span", { class: "hw-slider-min", id: `${id}-min` }, minLabel),
      hasText(maxLabel) && h("span", { class: "hw-slider-max", id: `${id}-max` }, maxLabel),
    ]),
  ];
}
/** The text of a value for aria-valuetext: that of the application, else the label of the mark on which it stands. */
export const valueText = (value: number, formatValue: ((value: number) => string) | undefined, marks: readonly SliderMark[] | undefined) =>
  formatValue ? formatValue(value) : marks?.find(mark => mark.value === value)?.label;
/** Listens to the reader on the input, or on the track of two, and reports a finished change. The value counts that is shown
 * after the next render: the application may have refused the one that the reader chose. */
export function useSlider<T>(element: Ref<HTMLElement | undefined>, scale: () => SliderScale, shown: () => T, commit: (value: T) => void) {
  let binding: SliderBinding<T> | undefined;
  followElement(element, current => {
    const own = binding = bindSlider<T>(current as HTMLElement, { stops: () => scale().stops, onFinish(from) { void nextTick(() => { const value = shown(); if (!sameValue(from, value)) commit(value); }); } });
    return () => own.destroy();
  });
  return { step: (held: T) => binding?.step(held) };
}
