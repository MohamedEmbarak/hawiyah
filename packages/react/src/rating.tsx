'use client';
import { useEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { normalizeRatingMax, normalizeRatingValue } from '@hawiyah/core';
import { isDisabled, normalizeRatingStep, observeRatingPointer } from '@hawiyah/core/internal';
import { GroupLayout, splitDecoration, useFieldControl } from './field.js';
import type { FieldDecoration } from './field.js';
import { cssValue, cx, text, useControllable, useRootRef } from './shared.js';
import { useFormReset } from './expanded-shared.js';

/** What Rating and RatingDisplay have in common. */
interface RatingLook {
  /** The size of the stars; md without it. */
  size?: 'sm' | 'md' | 'lg';
  /** The type of the stars; default without it. brand has the brand color. */
  variant?: 'default' | 'brand';
}
export interface RatingProps extends Omit<ComponentPropsWithRef<'fieldset'>, 'onChange' | 'defaultValue'>, FieldDecoration, RatingLook {
  value?: number; defaultValue?: number; onValueChange?: (value: number) => void; max?: number; name?: string; form?: string; readOnly?: boolean;
  /** 0.5 makes each half of a star a choice of its own. Without it only whole stars can be chosen. */
  step?: 1 | 0.5;
  /** Accessible name of each star. */
  getRatingLabel?: string | ((value: number, max: number) => string);
  /** The word for a value, such as "Good", after the stars: for the star under the pointer, else for the answer. It is hidden
   * from assistive technology, which reads the name of each star. */
  getValueMessage?: (value: number, max: number) => string;
}
export function Rating(all: RatingProps) {
  const [decoration, { value, defaultValue = 0, onValueChange, max = 5, step = 1, size, variant, name, form, getRatingLabel, getValueMessage, className, ref, ...props }] = splitDecoration(all);
  const [group, assign] = useRootRef(ref), field = useFieldControl(decoration, props, { element: group, group: true }), { required, disabled, readOnly } = field, input = useRef<HTMLInputElement | null>(null);
  const optionLabel = text('Rating', 'getRatingLabel', getRatingLabel), total = normalizeRatingMax(max), [stored, setCurrent] = useControllable(value, defaultValue, onValueChange), current = normalizeRatingStep(stored, total, step);
  useFormReset(input, () => setCurrent(defaultValue));
  const [pointed, setPointed] = useState<number>(), worded = Boolean(getValueMessage), shown = readOnly || disabled ? current : pointed ?? current;
  useEffect(() => {
    if (!worded || !group.current) return;
    const pointer = observeRatingPointer(group.current, setPointed);
    return () => { pointer.destroy(); setPointed(undefined); };
  }, [group, worded]);
  const choice = (number: number, half?: 'start' | 'end') => <label key={number} data-half={half}>
    <input ref={number === (half ? 0.5 : 1) ? input : undefined} type="radio" name={name ?? field.id} form={form} value={number} checked={current === number} required={required} aria-label={optionLabel?.(number, total) || undefined} aria-disabled={readOnly || undefined}
      onClick={event => { if (readOnly) event.preventDefault(); }} onKeyDown={event => { if (readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault(); }} onChange={event => { if (!readOnly && !isDisabled(event.currentTarget)) setCurrent(number); }} />
    <span aria-hidden="true" />
  </label>;
  return <GroupLayout {...props} field={field} ref={assign} className={cx('hw-field hw-rating', className)} data-size={size} data-variant={variant} data-hw-readonly={readOnly || undefined}>
    {Array.from({ length: total }, (_, index) => index + 1).map(star => step === 0.5 ? <span className="hw-rating-item" key={star}>{choice(star - 0.5, 'start')}{choice(star, 'end')}</span> : choice(star))}
    {getValueMessage && <span className="hw-rating-text" aria-hidden="true">{shown ? getValueMessage(shown, total) : ''}</span>}
  </GroupLayout>;
}
/** Read-only aggregate score; use Rating for an answer.
 * `getValueLabel` returns the complete text alternative, for example the subject and the score. */
export interface RatingDisplayProps extends ComponentPropsWithRef<'div'>, RatingLook {
  value?: number; max?: number; showValue?: boolean;
  getValueLabel: string | ((value: number, max: number) => string);
  /** The text of the shown score. Without it that is the value, a slash and the maximum. */
  formatValue?: (value: number, max: number) => string;
}
export function RatingDisplay({ value = 0, max = 5, showValue = true, getValueLabel, formatValue, size, variant, className, ...props }: RatingDisplayProps) {
  const total = normalizeRatingMax(max), score = normalizeRatingValue(value, total);
  const name = props['aria-label'] ?? (props['aria-labelledby'] ? undefined : text('RatingDisplay', 'getValueLabel', getValueLabel)?.(score, total));
  return <div {...props} className={cx('hw-rating-display', className)} data-size={size} data-variant={variant} role="img" aria-label={name || undefined}>
    <span className="hw-rating-stars" aria-hidden="true">{Array.from({ length: total }, (_, index) => <span className="hw-rating-star" key={index}><span className="hw-rating-fill" {...cssValue('--hw-rating-fill', `${Math.min(1, Math.max(0, score - index)) * 100}%`)} /></span>)}</span>
    {showValue && <span className="hw-rating-score" aria-hidden="true">{formatValue ? formatValue(score, total) : `${score}/${total}`}</span>}
  </div>;
}
