'use client';
import { useRef } from 'react';
import { hasText, isNumberStepLimit, stepNumberInput } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { controlAttributes, FieldLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import { Icon } from './icon.js';
import type { TextFieldProps } from './text-field.js';
import { assignRef, cx, text, useControllable } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface NumberFieldProps extends Omit<TextFieldProps, 'type' | 'value' | 'defaultValue'> {
  /** The empty value is null. */
  value?: number | null; defaultValue?: number | null;
  /** Called with the number after each change: null while the field is empty or holds text that is not a number yet. */
  onValueChange?: (value: number | null) => void;
  /** Accessible names of the step buttons, which are rendered while both are given. */
  incrementLabel?: string; decrementLabel?: string;
}
export function NumberField(all: NumberFieldProps) {
  const [decoration, { value, defaultValue = null, onValueChange, incrementLabel, decrementLabel, onChange, size, variant, className, ref, ...props }] = splitDecoration(all);
  const input = useRef<HTMLInputElement | null>(null); const [current, setCurrent] = useControllable(value, defaultValue, onValueChange);
  const field = useFieldControl(decoration, { ...props, size, variant }, { element: input });
  useFormReset(input, () => setCurrent(defaultValue));
  const steps = hasText(incrementLabel) || hasText(decrementLabel);
  const increment = steps ? text('NumberField', 'incrementLabel', incrementLabel, 'decrementLabel is given') : undefined; const decrement = steps ? text('NumberField', 'decrementLabel', decrementLabel, 'incrementLabel is given') : undefined;
  // The class of the component stands on its root: the frame, which stays once it is there, else the row of the buttons, else the input.
  const framed = useRef(false); framed.current ||= field.decorated; const own = !framed.current && 'hw-number-field', stepped = increment && decrement;
  // React writes a number input only when its value differs as a number: '1.0', '-' and '1e' stay as typed.
  const control = <InputControl {...props} {...controlAttributes(field)} data-size={field.size} data-variant={field.variant} ref={node => { input.current = node; assignRef(ref, node); }} type="number" className={cx(!stepped && own, className)} value={current ?? ''} onChange={event => { onChange?.(event); const next = event.currentTarget.valueAsNumber; setCurrent(Number.isNaN(next) ? null : next); }} />;
  const button = (direction: 'up' | 'down', name: string) => <Button className={`hw-number-field-${direction === 'up' ? 'increment' : 'decrement'}`} variant="secondary" size={field.size} disabled={field.disabled} aria-disabled={field.readOnly || isNumberStepLimit(current, direction, props) || undefined} aria-label={name} onClick={() => { if (input.current) stepNumberInput(input.current, direction); }}><Icon name={direction === 'up' ? 'add-01' : 'minus-sign'} size="md" /></Button>;
  return <FieldLayout field={field} bare={!framed.current} className="hw-number-field">{stepped ? <div className={cx(own, 'hw-number-field-control')}>{button('down', decrement)}{control}{button('up', increment)}</div> : control}</FieldLayout>;
}
