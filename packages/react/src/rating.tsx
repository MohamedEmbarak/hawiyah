'use client';
import { useId, useRef } from 'react';
import type { ComponentPropsWithRef, CSSProperties } from 'react';
import { normalizeRatingMax, normalizeRatingValue } from '@hawiyah/core';
import { isDisabled } from '@hawiyah/core/internal';
import { cx, descriptionIds, requiredMarker, text, useControllable, useControlRef, useFailedSubmission } from './shared.js';
import type { FieldDecoration } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface RatingProps extends Omit<ComponentPropsWithRef<'fieldset'>, 'onChange' | 'defaultValue'>, FieldDecoration { value?: number; defaultValue?: number; onValueChange?: (value: number) => void; max?: number; name?: string; form?: string; required?: boolean; readOnly?: boolean; getRatingLabel?: string | ((value: number, max: number) => string) }
export function Rating({ value, defaultValue = 0, onValueChange, max = 5, name, form, required, readOnly, getRatingLabel, label, hint, error, className, disabled, ref, ...props }: RatingProps) {
  const [group, assign] = useControlRef(ref); const failed = useFailedSubmission(group);
  const optionLabel = text('Rating', 'getRatingLabel', getRatingLabel); const id = useId(); const input = useRef<HTMLInputElement | null>(null); const total = normalizeRatingMax(max); const [stored, setCurrent] = useControllable(value, defaultValue, onValueChange); const current = Math.floor(normalizeRatingValue(stored, total));
  useFormReset(input, () => setCurrent(defaultValue));
  return <fieldset {...props} ref={assign} className={cx('hw-rating', className)} disabled={disabled} data-hw-readonly={readOnly || undefined} aria-describedby={descriptionIds(props['aria-describedby'], hint ? `${id}-hint` : undefined, error ? `${id}-error` : undefined)} aria-invalid={failed || (error ? true : props['aria-invalid'])}><legend className="hw-label">{label}{required && requiredMarker}</legend>{Array.from({ length: total }, (_, index) => index + 1).map(number => <label key={number}><input ref={number === 1 ? input : undefined} type="radio" className="hw-radio" name={name ?? id} form={form} value={number} checked={current === number} required={required} aria-label={optionLabel?.(number, total) || undefined} aria-disabled={readOnly || undefined} onClick={event => { if (readOnly) event.preventDefault(); }} onKeyDown={event => { if (readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault(); }} onChange={event => { if (!readOnly && !isDisabled(event.currentTarget)) setCurrent(number); }} /><span aria-hidden="true" data-state={number <= current ? 'selected' : undefined}>★</span></label>)}{hint && <p id={`${id}-hint`} className="hw-hint">{hint}</p>}{error && <p id={`${id}-error`} className="hw-error">{error}</p>}</fieldset>;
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
    <span className="hw-rating-stars" aria-hidden="true">{Array.from({length: total}, (_, index) => <span className="hw-rating-star" key={index}>★<span className="hw-rating-fill" style={{'--hw-rating-fill': `${Math.min(1, Math.max(0, score - index)) * 100}%`} as CSSProperties} /></span>)}</span>
    {showValue && <span className="hw-rating-score" aria-hidden="true">{score}/{total}</span>}
  </div>;
}
