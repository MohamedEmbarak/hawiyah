'use client';
import { useId, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { hasText, toggleOption } from '@hawiyah/core/internal';
import type { FeedbackValue, Option } from '@hawiyah/core';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { Textarea } from './textarea.js';
import { cx, text, useControllable, useRootRef } from './shared.js';
import type { FieldName } from './shared.js';
export type { FeedbackValue } from '@hawiyah/core';

interface FeedbackBaseProps extends Omit<ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> { value?: FeedbackValue; defaultValue?: FeedbackValue; onValueChange?: (value: FeedbackValue) => void; onFeedback?: (value: FeedbackValue) => void; yesLabel?: string; noLabel?: string; commentLabel?: string; submitLabel?: string; successMessage: ReactNode; disabled?: boolean; choiceVariant?: 'text' | 'icon' | 'icon-text';
  /** Optional reasons offered after each answer, as checkboxes before the comment field. While either list is given the value carries `reasons`. */
  yesReasons?: readonly Option[]; noReasons?: readonly Option[];
  /** Legend of the reasons; required while the current answer has reasons. */
  reasonsLabel?: string }
/** `label` is the visible question that names the group (or pass aria-label / aria-labelledby). The comment step appears after the first choice; submit reports `onFeedback(value)`. */
export type FeedbackProps = FeedbackBaseProps & FieldName;
const noFeedback: FeedbackValue = { helpful: null, comment: '' };
export function Feedback({ label, value, defaultValue = noFeedback, onValueChange, onFeedback, yesLabel, noLabel, commentLabel, submitLabel, successMessage, yesReasons, noReasons, reasonsLabel, choiceVariant = 'text', disabled, children, className, ref, ...props }: FeedbackProps) {
  const id = useId(); const [sent, setSent] = useState(false); const [current, setCurrent] = useControllable(value, defaultValue, next => { setSent(false); onValueChange?.(next); });
  const named = hasText(props['aria-label']) || hasText(props['aria-labelledby']);
  const question = named ? (hasText(label) ? label : undefined) : text('Feedback', 'label', label);
  const copy = { yes: text('Feedback', 'yesLabel', yesLabel), no: text('Feedback', 'noLabel', noLabel), comment: text('Feedback', 'commentLabel', commentLabel), submit: text('Feedback', 'submitLabel', submitLabel), success: text('Feedback', 'successMessage', successMessage) };
  // Reasons belong to one answer: choosing the other empties them.
  const offersReasons = !!(yesReasons?.length || noReasons?.length), reasons = current.helpful === null ? undefined : (current.helpful ? yesReasons : noReasons);
  const choose = (helpful: boolean) => { if (!disabled) setCurrent(held => held.helpful === helpful ? held : offersReasons ? { ...held, helpful, reasons: [] } : { ...held, helpful }); };
  const reasonsLegend = reasons?.length ? text('Feedback', 'reasonsLabel', reasonsLabel, 'the current answer has reasons') : undefined;
  const choice = (helpful: boolean) => <Button variant="secondary" disabled={disabled} aria-pressed={current.helpful === helpful} onClick={() => choose(helpful)}><Icon name={helpful ? 'thumbs-up' : 'thumbs-down'} className="hw-feedback-icon" /><span className="hw-feedback-label">{helpful ? copy.yes : copy.no}</span></Button>;
  const [, assign] = useRootRef(ref, (root, options) => root.querySelector<HTMLElement>('.hw-feedback-actions button')?.focus(options));
  return <div {...props} ref={assign} role="group" className={cx('hw-feedback', className)} data-choice-variant={choiceVariant} aria-labelledby={props['aria-labelledby'] ?? (question && !hasText(props['aria-label']) ? `${id}-label` : undefined)}>
    {question && <p id={`${id}-label`}>{question}</p>}
    <div className="hw-feedback-actions">{choice(true)}{choice(false)}</div>
    {current.helpful !== null && <div className="hw-feedback-comment">{!!reasons?.length && <fieldset className="hw-field hw-feedback-reasons" disabled={disabled}>{reasonsLegend && <legend className="hw-label">{reasonsLegend}</legend>}{reasons.map(option => <label className="hw-choice" key={option.value}><input className="hw-checkbox" type="checkbox" value={option.value} checked={!!current.reasons?.includes(option.value)} disabled={option.disabled} onChange={event => { if (disabled) return; const { checked } = event.currentTarget; setCurrent(held => ({ ...held, reasons: toggleOption(reasons, held.reasons, option.value, checked) })); }} />{option.label}</label>)}</fieldset>}<Textarea label={copy.comment} value={current.comment} disabled={disabled} onChange={event => { const comment = event.currentTarget.value; setCurrent(held => ({ ...held, comment })); }} /><Button disabled={disabled} onClick={() => { if (disabled) return; onFeedback?.(current); setSent(true); }}>{copy.submit}</Button></div>}
    <p role="status">{sent ? copy.success : null}</p>{children}
  </div>;
}
