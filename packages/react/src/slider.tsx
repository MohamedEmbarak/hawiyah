'use client';
import { useId, useRef } from 'react';
import type { ComponentPropsWithRef, CSSProperties } from 'react';
import { getRangeOrigin, getRangeProgress, getSliderScale, isDisabled } from '@hawiyah/core/internal';
import type { TextFieldProps } from './text-field.js';
import { assignRef, cssValue, cx, FieldLayout, useControllable, useControlRef, useFieldControl } from './shared.js';
import type { FieldAppearance } from './shared.js';
import { useFormReset } from './expanded-shared.js';
import { limitIds, SliderLegend, useSlider, valueText, type SliderScaleProps } from './slider-parts.js';

export interface SliderProps extends Omit<TextFieldProps, 'type' | 'value' | 'defaultValue' | 'onChange' | keyof FieldAppearance>, SliderScaleProps {
  value?: number;
  /** The value at the start and after a reset. Without it that is the middle of the scale. */
  defaultValue?: number;
  /** Called with each value while the thumb moves. */
  onValueChange?: (value: number) => void;
  /** Called once when the reader has finished a change: at the release of the pointer, and after each key. */
  onCommit?: (value: number) => void;
  /** Shows the value. */
  showValue?: boolean;
  /** Where the value stands: at the end of the line of the label, or over the thumb. */
  valuePlacement?: 'label' | 'thumb';
  /** The text of a value, for the shown one and for assistive technology. */
  formatValue?: (value: number) => string;
  /** The value at which the filled part begins, such as 0 on a scale from -10 to 10. Without it that is `min`. */
  origin?: number;
}
function SliderInput(props: ComponentPropsWithRef<'input'>) {
  const [element, ref] = useControlRef(props.ref);
  const field = useFieldControl(props, element);
  return <input {...props} {...field} ref={ref} className={cx('hw-slider', props.className)} />;
}
export function Slider({ value, defaultValue, onValueChange, onCommit, showValue = false, valuePlacement = 'label', formatValue, min, max, step, origin, minLabel, maxLabel, marks, snapToMarks, required, readOnly, label, hint, error, ref, className, style, ...props }: SliderProps) {
  const generated = useId(), id = props.id ?? generated, input = useRef<HTMLInputElement | null>(null);
  const scale = getSliderScale({ min, max, step, marks, snapToMarks }), initial = defaultValue ?? scale.start;
  const [current, setCurrent] = useControllable(value, initial, onValueChange);
  useFormReset(input, () => setCurrent(initial));
  const slider = useSlider(input, scale, current, onCommit);
  const place = getRangeProgress(current, scale.min, scale.max), from = origin === undefined ? undefined : getRangeOrigin(origin, scale.min, scale.max);
  // `required` shows the marker only and `readOnly` is said with ARIA: HTML allows neither on a range input.
  return <FieldLayout label={label} hint={hint} error={error} required={required} controlId={id} moreIds={limitIds(id, { minLabel, maxLabel })} data-value-placement={showValue ? valuePlacement : undefined}>
    <SliderInput {...props} required={false} min={scale.min} max={scale.max} step={scale.step} type="range" value={current} className={className} style={{ ...style, '--hw-slider-value': place, '--hw-slider-origin': from } as CSSProperties}
      ref={node => { input.current = node; cssValue('--hw-slider-value', place).ref(node); if (from !== undefined) cssValue('--hw-slider-origin', from).ref(node); assignRef(ref, node); }}
      aria-valuetext={valueText(current, formatValue, marks) ?? props['aria-valuetext']} aria-readonly={readOnly || props['aria-readonly']}
      onChange={event => {
        const { currentTarget: control } = event;
        if (readOnly || isDisabled(control)) { control.value = String(current); return; }
        slider.current?.step(current); setCurrent(scale.nearest(control.valueAsNumber));
      }} />
    <SliderLegend component="Slider" id={id} minLabel={minLabel} maxLabel={maxLabel} marks={marks} scale={scale} from={origin ?? scale.min} to={current} />
    {showValue && <output className="hw-slider-value" htmlFor={id} aria-live="off" {...cssValue('--hw-slider-value', place)}>{formatValue ? formatValue(current) : String(current)}</output>}
  </FieldLayout>;
}
