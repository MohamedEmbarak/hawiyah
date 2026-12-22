'use client';
import { useEffect, useId, useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { hasText, observeReadonlyChoice } from '@hawiyah/core/internal';
import type { Option } from '@hawiyah/core';
import { Button } from './button.js';
import { assignRef, cx, descriptionIds, requiredMarker, text, useControllable, useFailedSubmission } from './shared.js';
import type { FieldName } from './shared.js';
import { useFormReset } from './expanded-shared.js';

type ToggleBase = Omit<ComponentPropsWithRef<'fieldset'>, 'defaultValue' | 'onChange'> & FieldName & { options: readonly Option[]; hint?: ReactNode; error?: ReactNode; /** Single selection: every radio is required. Multiple: at least one option, with `requiredMessage`. */ required?: boolean; name?: string; form?: string; readOnly?: boolean; variant?: 'segmented' | 'outline'; /** Hides the legend visually; it stays the accessible name of the group. */ labelHidden?: boolean };
type SingleToggleGroupProps = ToggleBase & { multiple?: false; requiredMessage?: undefined; value?: string; defaultValue?: string; onValueChange?: (value: string) => void };
/** `requiredMessage` is the custom validity message of a required multiple group without an option. */
type MultipleToggleGroupProps = ToggleBase & { multiple: true; value?: readonly string[]; defaultValue?: readonly string[]; onValueChange?: (value: string[]) => void } & ({ required?: false; requiredMessage?: string } | { required?: boolean; requiredMessage: string });
export type ToggleGroupProps = SingleToggleGroupProps | MultipleToggleGroupProps;
export function ToggleGroup(props: ToggleGroupProps) {
  const { options, label, labelHidden = false, hint, error, required, requiredMessage, name, form, readOnly, variant = 'segmented', multiple, value, defaultValue, onValueChange: _onValueChange, className, disabled, ref, ...native } = props;
  const legend = hasText(native['aria-label']) || hasText(native['aria-labelledby']) ? label : text('ToggleGroup', 'label', label);
  const group = useRef<HTMLFieldSetElement | null>(null);
  useEffect(() => { const guards = Array.from(group.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [], observeReadonlyChoice); return () => guards.forEach(guard => guard.destroy()); });
  const id = useId(); const empty = multiple ? [] : '';
  const [current, setCurrent] = useControllable<string | readonly string[]>(value, defaultValue ?? empty, next => { if (props.multiple) props.onValueChange?.([...next]); else props.onValueChange?.(next as string); });
  const change = (next: string) => { if (disabled || readOnly) return; setCurrent(next); };
  const toggle = (item: string) => { if (disabled || readOnly) return; setCurrent(held => { const chosen = typeof held === 'string' ? [held] : held; return chosen.includes(item) ? chosen.filter(other => other !== item) : [...chosen, item]; }); };
  // A reset is not a reader action: read-only and disabled groups reset too. The extra render writes `checked` back.
  useFormReset(group, () => setCurrent(defaultValue ?? empty));
  const values = typeof current === 'string' ? [current] : current;
  const submitted = values.filter(item => options.some(option => option.value === item && !option.disabled));
  // Toggle buttons take no part in constraint validation: a checkbox carries the constraint of a required multiple group.
  const constraint = useRef<HTMLInputElement | null>(null); const constrained = Boolean(multiple && required);
  const requiredText = constrained ? text('ToggleGroup', 'requiredMessage', requiredMessage, 'multiple and required are set') : undefined;
  useEffect(() => { const element = constraint.current; if (!element) return; element.setCustomValidity(!disabled && !submitted.length ? requiredText ?? ' ' : ''); }, [constrained, disabled, submitted.length, requiredText]);
  // After the effect above, so that it reads the validity of this render.
  const failed = useFailedSubmission(group);
  return <fieldset {...native} ref={node => {group.current=node;assignRef(ref,node);}} data-hw-readonly={readOnly || undefined} className={cx('hw-toggle-group', className)} data-variant={variant} disabled={disabled} aria-describedby={descriptionIds(native['aria-describedby'], hint ? `${id}-hint` : undefined, error ? `${id}-error` : undefined)} aria-invalid={failed || (error ? true : native['aria-invalid'])}>{hasText(legend) && <legend className={labelHidden ? 'hw-label hw-sr-only' : 'hw-label'}>{legend}{required && requiredMarker}</legend>}{multiple && <input type="hidden" form={form} disabled />}{constrained && <input ref={constraint} type="checkbox" className="hw-sr-only" tabIndex={-1} aria-hidden="true" form={form} onFocus={event => event.currentTarget.parentElement?.querySelector<HTMLElement>('button:not(:disabled)')?.focus()} />}{options.map(option => multiple ? <Button key={option.value} variant="secondary" aria-pressed={values.includes(option.value)} aria-disabled={readOnly || undefined} disabled={disabled || option.disabled} onClick={() => toggle(option.value)}>{option.label}</Button> : <label key={option.value}><input type="radio" name={name ?? id} form={form} value={option.value} required={required} readOnly={readOnly} aria-disabled={readOnly || undefined} disabled={option.disabled} checked={current === option.value} onChange={() => change(option.value)} />{option.label}</label>)}{hint && <p className="hw-hint" id={`${id}-hint`}>{hint}</p>}{error && <p className="hw-error" id={`${id}-error`}>{error}</p>}{multiple && submitted.map(item => <input key={item} type="hidden" name={name} form={form} value={item} disabled={disabled} />)}</fieldset>;
}
