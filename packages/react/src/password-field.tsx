'use client';
import { useId, useRef } from 'react';
import { isDisabled } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { TextField } from './text-field.js';
import type { TextFieldProps } from './text-field.js';
import { assignRef, Field, text, useControllable } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface PasswordFieldProps extends Omit<TextFieldProps, 'type'> { visible?: boolean; defaultVisible?: boolean; onVisibleChange?: (visible: boolean) => void; showLabel?: string; hideLabel?: string; toggleVariant?: 'icon' | 'text' }
export function PasswordField({ visible, defaultVisible = false, onVisibleChange, showLabel, hideLabel, toggleVariant = 'icon', label, hint, error, className, ref, ...props }: PasswordFieldProps) {
  const toggleName = { show: text('PasswordField', 'showLabel', showLabel), hide: text('PasswordField', 'hideLabel', hideLabel) };
  const id = useId(); const input = useRef<HTMLInputElement | null>(null); const [shown, setShown] = useControllable(visible, defaultVisible, onVisibleChange);
  useFormReset(input, () => setShown(false));
  return <Field label={label} hint={hint} error={error} controlId={props.id ?? id} required={props.required} className="hw-password-field"><div className="hw-password-control"><TextField {...props} ref={node => { input.current = node; assignRef(ref, node); }} className={className} type={shown ? 'text' : 'password'} /><Button className="hw-password-toggle" data-toggle-variant={toggleVariant} variant="ghost" size={props.size} disabled={props.disabled} aria-label={shown ? toggleName.hide : toggleName.show} aria-pressed={shown} aria-controls={props.id ?? id} onClick={() => { if (input.current && !isDisabled(input.current)) setShown(held => !held); }}>{toggleVariant === 'text' ? shown ? toggleName.hide : toggleName.show : <span className="hw-password-icon" aria-hidden="true" />}</Button></div></Field>;
}
