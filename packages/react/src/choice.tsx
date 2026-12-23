'use client';
import { useEffect, useRef } from 'react';
import { observeReadonlyChoice, isDisabled } from '@hawiyah/core/internal';
import { controlAttributes, FieldLayout, splitDecoration, useFieldControl } from './field.js';
import { assignRef, cx } from './shared.js';
import { useFormReset } from './expanded-shared.js';
import type { CheckboxProps } from './checkbox.js';

interface ChoiceProps extends CheckboxProps { kind: 'checkbox' | 'radio' | 'switch' }
export function Choice({ kind, className, indeterminate, ref, onClick, onKeyDown, onChange, size, ...all }: ChoiceProps) {
  const [decoration, props] = splitDecoration(all);
  const input = useRef<HTMLInputElement | null>(null);
  const field = useFieldControl(decoration, props, { element: input });
  // A native reset shows the browser default; the extra render writes a controlled `checked` back.
  useFormReset(input);
  useEffect(() => { if (input.current) input.current.indeterminate = Boolean(indeterminate); }, [indeterminate]);
  useEffect(() => {
    if (!input.current) return;
    const guard = observeReadonlyChoice(input.current);
    return () => guard.destroy();
  });
  return <FieldLayout field={field} choice>
    <input {...props} size={size} {...controlAttributes(field)} ref={node => { input.current = node; assignRef(ref, node); }} type={kind === 'radio' ? 'radio' : 'checkbox'} role={kind === 'switch' ? 'switch' : props.role} className={cx(`hw-${kind}`, className)} aria-disabled={field.readOnly || props['aria-disabled']}
      onClick={event => { onClick?.(event); if (field.readOnly || isDisabled(event.currentTarget)) { event.preventDefault(); } }}
      onKeyDown={event => { onKeyDown?.(event); if (field.readOnly && (event.key === ' ' || kind === 'radio' && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key))) event.preventDefault(); }}
      onChange={event => { if (!field.readOnly && !isDisabled(event.currentTarget)) onChange?.(event); }} />
  </FieldLayout>;
}
