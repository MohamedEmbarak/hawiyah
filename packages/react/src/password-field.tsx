'use client';
import { useRef } from 'react';
import { isDisabled } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { controlAttributes, FieldLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import { inputIcon } from './input-box.js';
import type { InputIcons } from './input-box.js';
import type { InputFieldProps } from './text-field.js';
import { assignRef, text, useControllable } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface PasswordFieldProps extends Omit<InputFieldProps, 'type'>, Pick<InputIcons, 'icon'> { visible?: boolean; defaultVisible?: boolean; onVisibleChange?: (visible: boolean) => void; showLabel?: string; hideLabel?: string; toggleVariant?: 'icon' | 'text' }
export function PasswordField(all: PasswordFieldProps) {
  const [decoration, { visible, defaultVisible = false, onVisibleChange, showLabel, hideLabel, toggleVariant = 'icon', icon, size, variant, ref, ...props }] = splitDecoration(all);
  const toggleName = { show: text('PasswordField', 'showLabel', showLabel), hide: text('PasswordField', 'hideLabel', hideLabel) };
  const input = useRef<HTMLInputElement | null>(null); const [shown, setShown] = useControllable(visible, defaultVisible, onVisibleChange);
  const field = useFieldControl(decoration, { ...props, size, variant }, { element: input });
  useFormReset(input, () => setShown(false));
  return <FieldLayout field={field} className="hw-password-field"><div className="hw-password-control">{inputIcon(icon, 'start')}<InputControl {...props} {...controlAttributes(field)} data-size={field.size} data-variant={field.variant} ref={node => { input.current = node; assignRef(ref, node); }} type={shown ? 'text' : 'password'} /><Button className="hw-password-toggle" data-toggle-variant={toggleVariant} variant="ghost" size={field.size} disabled={field.disabled} aria-label={shown ? toggleName.hide : toggleName.show} aria-pressed={shown} aria-controls={field.id} onClick={() => { if (input.current && !isDisabled(input.current)) setShown(held => !held); }}>{toggleVariant === 'text' ? shown ? toggleName.hide : toggleName.show : <span className="hw-password-icon" aria-hidden="true" />}</Button></div></FieldLayout>;
}
