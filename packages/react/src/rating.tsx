'use client';
import { useId, useRef } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { normalizeRatingMax, normalizeRatingValue } from '@hawiyah/core';
import { hasText, isDisabled } from '@hawiyah/core/internal';
import { ChoiceClear } from './choice-clear.js';
import type { ChoiceAnswerProps } from './choice-clear.js';
import { cssValue, cx, descriptionIds, requiredMarker, sharedText, text, useControllable, useControlRef, useFailedSubmission } from './shared.js';
import type { FieldDecoration } from './shared.js';
import { useFormReset, useRequiredMessage } from './expanded-shared.js';

/** A choice of one to `max` stars. 0 is no answer. */
export interface RatingProps extends Omit<ComponentPropsWithRef<'fieldset'>, 'onChange' | 'defaultValue'>, FieldDecoration, ChoiceAnswerProps {
  value?: number; defaultValue?: number; onValueChange?: (value: number) => void;
  max?: number; name?: string; form?: string; required?: boolean; readOnly?: boolean;
  /** The name of each star, such as "3 of 5". */
  getRatingLabel?: string | ((value: number, max: number) => string);
}
export function Rating({ value, defaultValue = 0, onValueChange, max = 5, name, form, required, readOnly, getRatingLabel, label, hint, error, clearLabel, clearedMessage, requiredMessage, className, disabled, ref, role = 'radiogroup', ...props }: RatingProps) {
  const [group, assign] = useControlRef(ref);
  useRequiredMessage(group, sharedText('Rating', 'requiredMessage', requiredMessage));
  const failed = useFailedSubmission(group);
  const optionLabel = text('Rating', 'getRatingLabel', getRatingLabel); const id = useId(); const input = useRef<HTMLInputElement | null>(null); const total = normalizeRatingMax(max); const [stored, setCurrent] = useControllable(value, defaultValue, onValueChange); const current = Math.floor(normalizeRatingValue(stored, total));
  useFormReset(input, () => setCurrent(defaultValue));
  const labelledBy = props['aria-labelledby'] ?? (label && !hasText(props['aria-label']) ? `${id}-legend` : undefined);
  return <fieldset {...props} ref={assign} role={role} className={cx('hw-field hw-rating', className)} disabled={disabled} data-hw-readonly={readOnly || undefined} aria-labelledby={labelledBy} aria-required={required || undefined} aria-describedby={descriptionIds(props['aria-describedby'], hint ? `${id}-hint` : undefined, error ? `${id}-error` : undefined)} aria-invalid={failed || (error ? true : props['aria-invalid'])}>
    {label && <legend className="hw-label" id={`${id}-legend`}>{label}{required && requiredMarker}</legend>}
    {Array.from({ length: total }, (_, index) => index + 1).map(number => <label key={number} data-selected={number <= current || undefined}><input ref={number === 1 ? input : undefined} type="radio" name={name ?? id} form={form} value={number} checked={current === number} required={required} aria-label={optionLabel?.(number, total) || undefined} aria-disabled={readOnly || undefined} onClick={event => { if (readOnly) event.preventDefault(); }} onKeyDown={event => { if (readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault(); }} onChange={event => { if (!readOnly && !isDisabled(event.currentTarget)) setCurrent(number); }} /><span aria-hidden="true">★</span></label>)}
    <ChoiceClear component="Rating" group={group} labelledBy={labelledBy} shown={current > 0 && !disabled && !readOnly} required={required} clearLabel={clearLabel} clearedMessage={clearedMessage} onClear={() => setCurrent(0)} />
    {hint && <p id={`${id}-hint`} className="hw-hint">{hint}</p>}
    {error && <p id={`${id}-error`} className="hw-error">{error}</p>}
  </fieldset>;
}
/** Read-only aggregate score; use Rating for integer input selection.
 * `getValueLabel` returns the complete text alternative, for example the subject and the score. */
export interface RatingDisplayProps extends ComponentPropsWithRef<'div'> {
  value?: number; max?: number; showValue?: boolean;
  getValueLabel: string | ((value: number, max: number) => string);
}
export function RatingDisplay({ value = 0, max = 5, showValue = true, getValueLabel, className, ...props }: RatingDisplayProps) {
  const total = normalizeRatingMax(max), score = normalizeRatingValue(value, total);
  const name = props['aria-label'] ?? (props['aria-labelledby'] ? undefined : text('RatingDisplay', 'getValueLabel', getValueLabel)?.(score, total));
  return <div {...props} className={cx('hw-rating-display', className)} role="img" aria-label={name || undefined}>
    <span className="hw-rating-stars" aria-hidden="true">{Array.from({length: total}, (_, index) => <span className="hw-rating-star" key={index}>★<span className="hw-rating-fill" {...cssValue('--hw-rating-fill', `${Math.min(1, Math.max(0, score - index)) * 100}%`)} /></span>)}</span>
    {showValue && <span className="hw-rating-score" aria-hidden="true">{score}/{total}</span>}
  </div>;
}
