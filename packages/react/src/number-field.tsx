'use client';
import { useRef } from 'react';
import { hasText, isNumberStepLimit, stepNumberInput } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { TextField } from './text-field.js';
import type { TextFieldProps } from './text-field.js';
import { assignRef, ControlField, cx, isDecorated, text, useControllable } from './shared.js';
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
  const { value, defaultValue = null, onValueChange, incrementLabel, decrementLabel, onChange, label, hint, error, className, ref, ...props } = all;
  const input = useRef<HTMLInputElement | null>(null); const [current, setCurrent] = useControllable(value, defaultValue, onValueChange);
  useFormReset(input, () => setCurrent(defaultValue));
  const decorated = isDecorated(all); const steps = hasText(incrementLabel) || hasText(decrementLabel);
  const increment = steps ? text('NumberField', 'incrementLabel', incrementLabel, 'decrementLabel is given') : undefined; const decrement = steps ? text('NumberField', 'decrementLabel', decrementLabel, 'incrementLabel is given') : undefined;
  // React writes a number input only when its value differs as a number: '1.0', '-' and '1e' stay as typed.
  const control = <TextField {...props} ref={node => { input.current = node; assignRef(ref, node); }} type="number" className={cx(!decorated && !(increment && decrement) && 'hw-number-field', className)} value={current ?? ''} onChange={event => { onChange?.(event); const next = event.currentTarget.valueAsNumber; setCurrent(Number.isNaN(next) ? null : next); }} />;
  const button = (direction: 'up' | 'down', name: string) => <Button className={`hw-number-field-${direction === 'up' ? 'increment' : 'decrement'}`} variant="secondary" size={props.size} disabled={props.disabled} aria-disabled={props.readOnly || isNumberStepLimit(current, direction, props) || undefined} aria-label={name} onClick={() => { if (input.current) stepNumberInput(input.current, direction); }}><Icon name={direction === 'up' ? 'add-01' : 'minus-sign'} size="md" /></Button>;
  const content = increment && decrement ? <div className={cx(!decorated && 'hw-number-field', 'hw-number-field-control')}>{button('down', decrement)}{control}{button('up', increment)}</div> : control;
  if (!decorated) return content;
  return <ControlField label={label} hint={hint} error={error} required={props.required} controlId={props.id} className="hw-number-field">{content}</ControlField>;
}
