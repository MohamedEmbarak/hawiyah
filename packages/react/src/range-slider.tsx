'use client';
import { useId, useRef } from 'react';
import type { ComponentPropsWithRef, CSSProperties } from 'react';
import { clampRange, getRangeProgress, getSliderScale, isDisabled, moveRangeThumb, type RangeThumb } from '@hawiyah/core/internal';
import { cssValue, cx, descriptionIds, ownText, requiredMarker, text, useControllable, useControlRef, useFailedSubmission } from './shared.js';
import type { FieldDecoration } from './shared.js';
import { useFormReset } from './expanded-shared.js';
import { limitIds, SliderLegend, useSlider, valueText, type SliderScaleProps } from './slider-parts.js';

export interface RangeSliderProps extends Omit<ComponentPropsWithRef<'fieldset'>, 'onChange' | 'defaultValue'>, FieldDecoration, SliderScaleProps {
  value?: readonly [number, number];
  /** The values at the start and after a reset. Without them that is the whole scale. */
  defaultValue?: readonly [number, number];
  /** Called with each pair of values while a thumb moves. */
  onValueChange?: (value: [number, number]) => void;
  /** Called once when the reader has finished a change: at the release of the pointer, and after each key. */
  onCommit?: (value: [number, number]) => void;
  min?: number; max?: number; step?: number;
  /** The smallest distance between the two values, in the unit of the value. A thumb stops there and never pushes the other one. */
  minDistance?: number;
  lowerLabel: string; upperLabel: string;
  name?: string; lowerName?: string; upperName?: string; form?: string; readOnly?: boolean; required?: boolean;
  /** Shows each value beside the label of its thumb. */
  showValue?: boolean;
  /** The text of one value, for the shown one and for assistive technology. */
  formatValue?: (value: number) => string;
  /** Visible output of both values. In a string `{lower}` and `{upper}` are the values as `formatValue` prints them. */
  getRangeLabel?: string | ((lower: number, upper: number) => string);
}
export function RangeSlider({ value, defaultValue, onValueChange, onCommit, min, max, step, minDistance, lowerLabel, upperLabel, minLabel, maxLabel, marks, snapToMarks, name, lowerName, upperName, form, readOnly, required, showValue, formatValue, getRangeLabel, label, hint, error, className, disabled, ref, ...props }: RangeSliderProps) {
  const [group, assign] = useControlRef(ref); const failed = useFailedSubmission(group);
  const id = useId(), first = useRef<HTMLInputElement | null>(null), track = useRef<HTMLDivElement | null>(null);
  const scale = getSliderScale({ min, max, step, marks, snapToMarks }), initial = defaultValue ?? [scale.nearest(scale.min), scale.nearest(scale.max)] as const;
  const [stored, setStored] = useControllable<readonly [number, number]>(value, initial, next => onValueChange?.([next[0], next[1]]));
  const current = clampRange(stored, scale.min, scale.max, 'lower'), [start, end] = current.map(each => getRangeProgress(each, scale.min, scale.max)) as [number, number];
  useFormReset(first, () => setStored(initial));
  const slider = useSlider(track, scale, current, onCommit);
  const rangeLabel = ownText('RangeSlider', 'getRangeLabel', getRangeLabel) as ((lower: number | string, upper: number | string) => string) | undefined;
  const printed = (own: number) => typeof getRangeLabel === 'string' ? formatValue?.(own) ?? own : own;
  const thumbs = [{ side: 'lower', own: current[0], name: text('RangeSlider', 'lowerLabel', lowerLabel) }, { side: 'upper', own: current[1], name: text('RangeSlider', 'upperLabel', upperLabel) }] as const;
  const change = (side: RangeThumb, own: number, control: HTMLInputElement) => {
    if (readOnly || isDisabled(control)) { control.value = String(own); return; }
    const wanted = control.valueAsNumber;
    slider.current?.step(current); setStored(held => moveRangeThumb(held, side, wanted, scale, minDistance));
  };
  return <fieldset {...props} ref={assign} disabled={disabled} className={cx('hw-field hw-range-slider', className)} aria-describedby={descriptionIds(props['aria-describedby'], hint ? `${id}-hint` : undefined, error ? `${id}-error` : undefined)} aria-invalid={failed || (error ? true : props['aria-invalid'])}>{label != null && <legend className="hw-label">{label}{required && requiredMarker}</legend>}
    <div className="hw-range-slider-labels">{thumbs.map(({ side, own, name }) => <span key={side}><label className="hw-label" htmlFor={`${id}-${side}`}>{name}</label>{showValue && <output className="hw-slider-value" htmlFor={`${id}-${side}`} aria-live="off">{formatValue ? formatValue(own) : String(own)}</output>}</span>)}</div>
    <div className="hw-range-slider-track" data-joined="true" data-equal={current[0] === current[1] || undefined} data-readonly={readOnly || undefined} style={{ '--hw-range-start': start, '--hw-range-end': end } as CSSProperties} ref={node => { track.current = node; cssValue('--hw-range-start', start).ref(node); cssValue('--hw-range-end', end).ref(node); }}>
      {/* `required` shows the marker only: HTML does not allow it on a range input, which always has a value. */}
      {thumbs.map(({ side, own }) => <input key={side} ref={side === 'lower' ? first : undefined} className="hw-slider" type="range" id={`${id}-${side}`} name={(side === 'lower' ? lowerName : upperName) ?? name} form={form} min={scale.min} max={scale.max} step={scale.step} value={own}
        aria-describedby={limitIds(id, { minLabel, maxLabel })} aria-valuetext={valueText(own, formatValue, marks)} aria-readonly={readOnly || undefined} onChange={event => change(side, own, event.currentTarget)} />)}
    </div>
    <SliderLegend component="RangeSlider" id={id} minLabel={minLabel} maxLabel={maxLabel} marks={marks} scale={scale} from={current[0]} to={current[1]} />
    {rangeLabel && <output className="hw-range-slider-value" htmlFor={`${id}-lower ${id}-upper`} aria-live="off">{rangeLabel(printed(current[0]), printed(current[1]))}</output>}
    {hint && <p className="hw-hint" id={`${id}-hint`}>{hint}</p>}{error && <p className="hw-error" id={`${id}-error`}>{error}</p>}</fieldset>;
}
