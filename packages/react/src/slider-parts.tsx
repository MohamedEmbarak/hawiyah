'use client';
import { useEffect, useRef } from 'react';
import type { ReactNode, RefObject } from 'react';
import { sameValue, type SliderMark } from '@hawiyah/core';
import { bindSlider, getSliderMarks, hasText, joinIds, type SliderBinding, type SliderScale } from '@hawiyah/core/internal';
import { cssValue } from './shared.js';

/** What Slider and RangeSlider have in common. */
export interface SliderScaleProps {
  /** The text at the start of the scale, below the track. It is not made from `min`. */
  minLabel?: ReactNode;
  /** The text at the end of the scale, below the track. */
  maxLabel?: ReactNode;
  /** Ticks below the track, each with or without a text. */
  marks?: readonly SliderMark[];
  /** Only the values of the marks can be chosen. `min` and `max` are then the outer marks, unless they are given. */
  snapToMarks?: boolean;
}
/** The two texts at the ends of the scale, which describe a thumb, as parts of the frame and as a list of ids. */
export const limitParts = ({ minLabel, maxLabel }: SliderScaleProps) => [hasText(minLabel) && 'min', hasText(maxLabel) && 'max'];
export const limitIds = (id: string, limits: SliderScaleProps) => joinIds(...limitParts(limits).map(part => part && `${id}-${part}`));
/** The marks and the two ends of the scale, below the track. `from` and `to` are the ends of the filled part. */
export function SliderLegend({ component, id, minLabel, maxLabel, marks, scale, from, to }: SliderScaleProps & { component: string; id: string; scale: SliderScale; from: number; to: number }) {
  return <>
    {marks && <div className="hw-slider-marks" aria-hidden="true">{getSliderMarks(component, marks, scale, from, to).map(({ value, label, place, active }) => <span key={value} className="hw-slider-mark" data-active={active || undefined} {...cssValue('--hw-slider-mark', place)}>{label && <span className="hw-slider-mark-label">{label}</span>}</span>)}</div>}
    {(hasText(minLabel) || hasText(maxLabel)) && <div className="hw-slider-limits">{hasText(minLabel) && <span className="hw-slider-min" id={`${id}-min`}>{minLabel}</span>}{hasText(maxLabel) && <span className="hw-slider-max" id={`${id}-max`}>{maxLabel}</span>}</div>}
  </>;
}
/** The text of a value for aria-valuetext: that of the application, else the label of the mark on which it stands. */
export const valueText = (value: number, formatValue: ((value: number) => string) | undefined, marks: readonly SliderMark[] | undefined) => formatValue ? formatValue(value) : marks?.find(mark => mark.value === value)?.label;
/** Listens to the reader on the input, or on the track of two, and reports a finished change with the value of the last render.
 * The listeners are native, because React calls its `onChange` at each `input` event and not at the `change` event. */
export function useSlider<T>(element: RefObject<HTMLElement | null>, scale: SliderScale, value: T, onCommit: ((value: T) => void) | undefined) {
  const latest = useRef({ scale, value, onCommit }); latest.current = { scale, value, onCommit };
  const binding = useRef<SliderBinding<T> | undefined>(undefined);
  useEffect(() => {
    if (!element.current) return;
    const own = binding.current = bindSlider<T>(element.current, { stops: () => latest.current.scale.stops, onFinish(from) { const { value, onCommit } = latest.current; if (!sameValue(from, value)) onCommit?.(value); } });
    return () => own.destroy();
  }, [element]);
  return binding;
}
