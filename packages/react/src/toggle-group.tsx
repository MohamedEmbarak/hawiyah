'use client';
import { useEffect, useId, useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { checkSegmentOptions, hasText, moveGroupFocus, observeReadonlyChoice, toggleOption } from '@hawiyah/core/internal';
import type { Option } from '@hawiyah/core';
import { Button } from './button.js';
import { ChoiceClear } from './choice-clear.js';
import type { ChoiceAnswerProps } from './choice-clear.js';
import { Icon } from './icon.js';
import { cx, descriptionIds, requiredMarker, sharedText, text, useControllable, useControlRef, useFailedSubmission } from './shared.js';
import type { FieldName } from './shared.js';
import { useFormReset, useRequiredMessage } from './expanded-shared.js';
import { useTooltipBubble } from './tooltip-trigger.js';

type ToggleBase<T extends Option> = Omit<ComponentPropsWithRef<'fieldset'>, 'defaultValue' | 'onChange'> & FieldName & {
  /** The segments, in the order in which they stand and in which several values are reported. An option may carry fields of its own. */
  options: readonly T[];
  hint?: ReactNode;
  error?: ReactNode;
  /** Single selection: every radio is required. Multiple: at least one option, with `requiredMessage`. */
  required?: boolean;
  name?: string;
  form?: string;
  readOnly?: boolean;
  variant?: 'segmented' | 'outline';
  /** Hides the legend visually; it stays the accessible name of the group. */
  labelHidden?: boolean;
  /** A segment shows its icon alone, and its label in a bubble while the pointer rests on it or it has the keyboard focus.
   * Every option then needs an icon. */
  iconOnly?: boolean;
  /** Own content of a segment, without a link or a button in it. The label of the option stays its name. */
  renderItem?: (item: T, index: number) => ReactNode;
  /** Equal columns over the whole width of the container. */
  fullWidth?: boolean;
  /** `vertical` puts the segments under each other. Default "horizontal". */
  orientation?: 'horizontal' | 'vertical';
};
type SingleToggleGroupProps<T extends Option> = ToggleBase<T> & ChoiceAnswerProps & { multiple?: false; value?: string; defaultValue?: string; onValueChange?: (value: string, option?: T) => void };
/** `requiredMessage` is the custom validity message of a required multiple group without an option. */
type MultipleToggleGroupProps<T extends Option> = ToggleBase<T> & { multiple: true; clearLabel?: undefined; clearedMessage?: undefined; requiredMessage?: string; value?: readonly string[]; defaultValue?: readonly string[]; onValueChange?: (value: string[], options: T[]) => void };
export type ToggleGroupProps<T extends Option = Option> = SingleToggleGroupProps<T> | MultipleToggleGroupProps<T>;
export function ToggleGroup<T extends Option = Option>(props: ToggleGroupProps<T>) {
  const { options, label, labelHidden = false, hint, error, required, requiredMessage, clearLabel, clearedMessage, name, form, readOnly, variant = 'segmented', iconOnly = false, renderItem, fullWidth, orientation = 'horizontal', multiple, value, defaultValue, onValueChange: _onValueChange, className, disabled, ref, role, onKeyDown, ...native } = props;
  const named = hasText(native['aria-label']) || hasText(native['aria-labelledby']);
  const legend = named ? label : text('ToggleGroup', 'label', label);
  checkSegmentOptions('ToggleGroup', options, iconOnly && !renderItem);
  const [group, assign] = useControlRef(ref);
  useEffect(() => { const guards = Array.from(group.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [], observeReadonlyChoice); return () => guards.forEach(guard => guard.destroy()); });
  const bubble = useTooltipBubble(undefined);
  const id = useId(); const empty = multiple ? [] : '';
  const [current, setCurrent] = useControllable<string | readonly string[]>(value, defaultValue ?? empty, next => {
    if (props.multiple) props.onValueChange?.([...next], options.filter(option => next.includes(option.value)));
    else props.onValueChange?.(next as string, options.find(option => option.value === next));
  });
  const change = (next: string) => { if (disabled || readOnly) return; setCurrent(next); };
  const toggle = (item: string) => { if (disabled || readOnly) return; setCurrent(held => { const chosen = typeof held === 'string' ? [held] : held; return toggleOption(options, chosen, item, !chosen.includes(item)); }); };
  // A reset is not a reader action: read-only and disabled groups reset too. The extra render writes `checked` back.
  useFormReset(group, () => setCurrent(defaultValue ?? empty));
  const values = typeof current === 'string' ? [current] : current;
  const submitted = values.filter(item => options.some(option => option.value === item && !option.disabled));
  // Toggle buttons take no part in constraint validation: a checkbox carries the constraint of a required multiple group.
  const constraint = useRef<HTMLInputElement | null>(null); const constrained = Boolean(multiple && required);
  const requiredText = constrained ? text('ToggleGroup', 'requiredMessage', requiredMessage, 'multiple and required are set') : undefined;
  useEffect(() => { const element = constraint.current; if (!element) return; element.setCustomValidity(!disabled && !submitted.length ? requiredText ?? ' ' : ''); }, [constrained, disabled, submitted.length, requiredText]);
  useRequiredMessage(group, multiple ? undefined : sharedText('ToggleGroup', 'requiredMessage', requiredMessage));
  // After the effects above, so that it reads the validity of this render.
  const failed = useFailedSubmission(group);
  const labelledBy = named ? native['aria-labelledby'] : hasText(legend) ? `${id}-legend` : undefined;
  const reasonOf = (option: T, index: number) => option.disabled && hasText(option.disabledReason) ? `${id}-${index}-reason` : undefined;
  const segments = options.map((option, index) => {
    const chosen = values.includes(option.value), reason = reasonOf(option, index), alone = iconOnly && Boolean(renderItem || option.icon);
    const aria = { 'aria-label': renderItem && !alone ? option.label : undefined, 'aria-labelledby': alone ? `${id}-${index}-name` : undefined, 'aria-describedby': reason };
    const content = <>{renderItem ? renderItem(option, index) : <>{option.icon && <Icon name={option.icon} />}{!alone && option.label}</>}{alone && <span className="hw-tooltip" role="tooltip" id={`${id}-${index}-name`} ref={bubble} hidden>{option.label}</span>}</>;
    return multiple
      ? <Button key={option.value} variant="secondary" size="md" {...aria} data-disabled={disabled || option.disabled || undefined} aria-pressed={chosen} aria-disabled={readOnly || undefined} disabled={disabled || option.disabled} focusableWhenDisabled={reason && !disabled ? true : undefined} onClick={() => toggle(option.value)}>{content}</Button>
      : <label key={option.value} data-selected={chosen || undefined} data-disabled={disabled || option.disabled || undefined}><input type="radio" {...aria} name={name ?? id} form={form} value={option.value} required={required} readOnly={readOnly} aria-disabled={readOnly || undefined} disabled={option.disabled} checked={current === option.value} onChange={() => change(option.value)} />{content}</label>;
  });
  return <fieldset {...native} ref={assign} {...(multiple ? { role } : { role: role ?? 'radiogroup', 'aria-required': required || undefined, 'aria-orientation': orientation === 'vertical' ? 'vertical' : undefined })} {...(fullWidth ? { 'data-full-width': true } : {})} data-hw-readonly={readOnly || undefined} className={cx('hw-toggle-group', className)} data-variant={variant} data-orientation={orientation} disabled={disabled} aria-labelledby={multiple ? native['aria-labelledby'] : labelledBy} aria-describedby={descriptionIds(native['aria-describedby'], hint ? `${id}-hint` : undefined, error ? `${id}-error` : undefined)} aria-invalid={failed || (error ? true : native['aria-invalid'])}
    onKeyDown={event => { onKeyDown?.(event); if (multiple) moveGroupFocus(event.nativeEvent, Array.from(event.currentTarget.querySelectorAll<HTMLElement>('.hw-toggle-group-list > button'))); }}>
    {hasText(legend) && <legend className={labelHidden ? 'hw-label hw-sr-only' : 'hw-label'} id={`${id}-legend`}>{legend}{required && requiredMarker}</legend>}
    {multiple && <input type="hidden" form={form} disabled />}
    {constrained && <input ref={constraint} type="checkbox" className="hw-sr-only" tabIndex={-1} aria-hidden="true" form={form} onFocus={event => event.currentTarget.parentElement?.querySelector<HTMLElement>('button:not(:disabled)')?.focus()} />}
    <div className="hw-toggle-group-list">{segments}</div>
    {options.map((option, index) => { const reason = reasonOf(option, index); return reason && <p key={option.value} className="hw-option-reason" id={reason}>{option.disabledReason}</p>; })}
    {!multiple && <ChoiceClear component="ToggleGroup" group={group} labelledBy={labelledBy} shown={Boolean(current) && !disabled && !readOnly} required={required} clearLabel={clearLabel} clearedMessage={clearedMessage} onClear={() => setCurrent('')} />}
    {hint && <p className="hw-hint" id={`${id}-hint`}>{hint}</p>}
    {error && <p className="hw-error" id={`${id}-error`}>{error}</p>}
    {multiple && submitted.map(item => <input key={item} type="hidden" name={name} form={form} value={item} disabled={disabled} />)}
  </fieldset>;
}
