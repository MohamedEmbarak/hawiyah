'use client';
import { useRef, useState } from 'react';
import { normalizePinInput } from '@hawiyah/core';
import { reportViolation } from '@hawiyah/core/internal';
import { controlAttributes, FieldLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import type { FieldAppearance } from './field.js';
import type { InputFieldProps } from './text-field.js';
import { assignRef, useControllable } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface PinInputProps extends Omit<InputFieldProps, 'type' | 'value' | 'defaultValue' | 'onChange' | 'maxLength' | keyof FieldAppearance> { value?: string; defaultValue?: string; onValueChange?: (value: string) => void; /** The reader's change filled the last digit; runs after `onValueChange`. */ onComplete?: (value: string) => void; length?: number; showSlots?: boolean }
export function PinInput(all: PinInputProps) {
  const [decoration, { value, defaultValue = '', onValueChange, onComplete, length = 6, showSlots = false, ref, onBlur, ...props }] = splitDecoration(all);
  const input = useRef<HTMLInputElement | null>(null); const count = Math.max(1, Math.min(32, Math.floor(length))); const normalize = (text: string, previous?: string, inputType?: string) => normalizePinInput(text, count, previous, inputType); const [stored, setStored] = useControllable(value, normalize(defaultValue), onValueChange); const current = normalize(stored);
  // An incomplete code left on blur is exposed as invalid until it is complete or empty.
  const [incomplete, setIncomplete] = useState(false);
  const frame = useFieldControl(decoration, props, { element: input }); const field = incomplete ? reportViolation(frame) : frame;
  useFormReset(input, () => { setStored(normalize(defaultValue)); setIncomplete(false); });
  // No maxlength: the browser would cut a pasted '123 456' before the separators are removed.
  return <FieldLayout field={field} className="hw-pin-input"><InputControl {...props} {...controlAttributes(field)} ref={node => { input.current = node; assignRef(ref, node); }} type="text" inputMode="numeric" autoComplete="one-time-code" pattern={`[0-9]{${count}}`} value={current}
    onChange={event => { if (field.readOnly) return; const next = normalize(event.currentTarget.value, current, (event.nativeEvent as InputEvent).inputType); if (!next || next.length === count) setIncomplete(false); setStored(next); if (next !== current && next.length === count) onComplete?.(next); }}
    onBlur={event => { onBlur?.(event); setIncomplete(current.length > 0 && current.length < count); }} />{showSlots && <span aria-hidden="true" className="hw-pin-slots">{Array.from({ length: count }, (_, index) => <span key={index}>{current[index] || '·'}</span>)}</span>}</FieldLayout>;
}
