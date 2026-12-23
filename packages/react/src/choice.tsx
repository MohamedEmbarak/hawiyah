'use client';
import { useEffect, useRef } from 'react';
import { observeReadonlyChoice, isDisabled } from '@hawiyah/core/internal';
import { assignRef, cx, useFieldControl } from './shared.js';
import { useFormReset } from './expanded-shared.js';
import type { CheckboxProps } from './checkbox.js';

interface ChoiceProps extends CheckboxProps { kind: 'checkbox' | 'radio' | 'switch' }
export function Choice({ kind, label, hint, error, className, indeterminate, ref, onClick, onKeyDown, onChange, ...props }: ChoiceProps) {
  const input = useRef<HTMLInputElement | null>(null);
  const field = useFieldControl(props, input);
  const hintId = hint ? `${field.id}-hint` : undefined;
  const errorId = error ? `${field.id}-error` : undefined;
  // A native reset shows the browser default; the extra render writes a controlled `checked` back.
  useFormReset(input);
  useEffect(() => { if (input.current) input.current.indeterminate = Boolean(indeterminate); }, [indeterminate]);
  useEffect(() => {
    if (!input.current) return;
    const guard = observeReadonlyChoice(input.current);
    return () => guard.destroy();
  });
  return <div className="hw-field">
    <label className="hw-choice" htmlFor={field.id}>
      <input {...props} {...field} ref={node => { input.current = node; assignRef(ref, node); }} type={kind === 'radio' ? 'radio' : 'checkbox'} role={kind === 'switch' ? 'switch' : props.role} className={cx(`hw-${kind}`, className)} aria-disabled={props.readOnly || props['aria-disabled']} aria-invalid={error ? true : field['aria-invalid']} aria-describedby={[field['aria-describedby'], hintId, errorId].filter(Boolean).join(' ') || undefined}
        onClick={event => { onClick?.(event); if (props.readOnly || isDisabled(event.currentTarget)) { event.preventDefault(); } }}
        onKeyDown={event => { onKeyDown?.(event); if (props.readOnly && (event.key === ' ' || kind === 'radio' && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key))) event.preventDefault(); }}
        onChange={event => { if (!props.readOnly && !isDisabled(event.currentTarget)) onChange?.(event); }} />
      {label}
    </label>
    {hint && <p id={hintId} className="hw-hint">{hint}</p>}
    {error && <p id={errorId} className="hw-error">{error}</p>}
  </div>;
}
