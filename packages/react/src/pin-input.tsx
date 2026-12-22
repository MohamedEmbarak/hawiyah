'use client';
import { useId, useRef, useState } from 'react';
import { normalizePinInput } from '@hawiyah/core';
import type { TextFieldProps } from './text-field.js';
import { assignRef, Field, InputControl, useControllable } from './shared.js';
import type { FieldAppearance } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface PinInputProps extends Omit<TextFieldProps, 'type' | 'value' | 'defaultValue' | 'onChange' | 'maxLength' | keyof FieldAppearance> { value?: string; defaultValue?: string; onValueChange?: (value: string) => void; /** The reader's change filled the last digit; runs after `onValueChange`. */ onComplete?: (value: string) => void; length?: number; showSlots?: boolean }
export function PinInput({ value, defaultValue = '', onValueChange, onComplete, length = 6, showSlots = false, label, hint, error, ref, className, onBlur, ...props }: PinInputProps) {
  const id = useId(); const input = useRef<HTMLInputElement | null>(null); const count = Math.max(1, Math.min(32, Math.floor(length))); const normalize = (text: string, previous?: string, inputType?: string) => normalizePinInput(text, count, previous, inputType); const [stored, setStored] = useControllable(value, normalize(defaultValue), onValueChange); const current = normalize(stored);
  // An incomplete code left on blur is exposed as invalid until it is complete or empty; InputControl adds a failed submission.
  const [incomplete, setIncomplete] = useState(false);
  useFormReset(input, () => { setStored(normalize(defaultValue)); setIncomplete(false); });
  // No maxlength: the browser would cut a pasted '123 456' before the separators are removed.
  return <Field label={label} hint={hint} error={error} required={props.required} controlId={props.id ?? id} className="hw-pin-input"><InputControl {...props} ref={node => { input.current = node; assignRef(ref, node); }} className={className} type="text" inputMode="numeric" autoComplete="one-time-code" pattern={`[0-9]{${count}}`} value={current} aria-invalid={incomplete ? true : props['aria-invalid']}
    onChange={event => { if (props.readOnly) return; const next = normalize(event.currentTarget.value, current, (event.nativeEvent as InputEvent).inputType); if (!next || next.length === count) setIncomplete(false); setStored(next); if (next !== current && next.length === count) onComplete?.(next); }}
    onBlur={event => { onBlur?.(event); setIncomplete(current.length > 0 && current.length < count); }} />{showSlots && <span aria-hidden="true" className="hw-pin-slots">{Array.from({ length: count }, (_, index) => <span key={index}>{current[index] || '·'}</span>)}</span>}</Field>;
}
