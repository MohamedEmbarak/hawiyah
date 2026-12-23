'use client';
import { useId, useRef } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { isDisabled } from '@hawiyah/core/internal';
import type { TextFieldProps } from './text-field.js';
import { assignRef, cx, Field, useControllable, useControlRef, useFieldControl } from './shared.js';
import type { FieldAppearance } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface SliderProps extends Omit<TextFieldProps, 'type' | 'value' | 'defaultValue' | 'onChange' | keyof FieldAppearance> { /** 'sm' makes the row lower. The thumb and the track stay as they are. */ size?: 'sm' | 'md'; value?: number; defaultValue?: number; onValueChange?: (value: number) => void; showValue?: boolean; formatValue?: (value: number) => string }
function SliderInput(props: ComponentPropsWithRef<'input'>) {
  const [element, ref] = useControlRef(props.ref);
  const field = useFieldControl(props, element);
  return <input {...props} {...field} ref={ref} className={cx('hw-slider', props.className)} />;
}
export function Slider({ size = 'md', value, defaultValue, onValueChange, showValue = false, formatValue, min = 0, max = 100, required, label, hint, error, ref, className, onPointerDown, onKeyDown, ...props }: SliderProps) {
  const id = useId(); const input = useRef<HTMLInputElement | null>(null); const initial = defaultValue ?? (Number(min) + Number(max)) / 2; const [current, setCurrent] = useControllable(value, initial, onValueChange);
  useFormReset(input, () => setCurrent(initial));
  // `required` shows the marker only: HTML does not allow it on a range input, which always has a value.
  return <Field label={label} hint={hint} error={error} required={required} controlId={props.id ?? id}><SliderInput {...props} data-size={size} required={false} min={min} max={max} type="range" value={current} className={className} ref={node => { input.current = node; assignRef(ref, node); }} aria-valuetext={formatValue ? formatValue(current) : props['aria-valuetext']} aria-readonly={props.readOnly || props['aria-readonly']}
    onPointerDown={event => { onPointerDown?.(event); if (props.readOnly) event.preventDefault(); }}
    onKeyDown={event => { onKeyDown?.(event); if (props.readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) event.preventDefault(); }}
    onChange={event => { if (props.readOnly || isDisabled(event.currentTarget)) { event.currentTarget.value = String(current); return; } setCurrent(event.currentTarget.valueAsNumber); }} />{showValue && <output className="hw-slider-value" htmlFor={props.id ?? id}>{formatValue ? formatValue(current) : String(current)}</output>}</Field>;
}
