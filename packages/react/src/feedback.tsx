'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { hasText } from '@hawiyah/core/internal';
import type { FeedbackValue, Option } from '@hawiyah/core';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { AnswerStep, useSending } from './sending.js';
import type { SendingProps } from './sending.js';
import { cx, text, useControllable, useRootRef } from './shared.js';
import type { FieldName } from './shared.js';
export type { FeedbackValue } from '@hawiyah/core';

export type { FeedbackStatus } from '@hawiyah/core';
interface FeedbackBaseProps extends Omit<ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'>, SendingProps { value?: FeedbackValue; defaultValue?: FeedbackValue; onValueChange?: (value: FeedbackValue) => void; onFeedback?: (value: FeedbackValue) => void; yesLabel?: string; noLabel?: string; commentLabel?: string; submitLabel?: string; disabled?: boolean; choiceVariant?: 'text' | 'icon' | 'icon-text';
  /** Optional reasons offered after each answer, as checkboxes before the comment field. While either list is given the value carries `reasons`. */
  yesReasons?: readonly Option[]; noReasons?: readonly Option[];
  /** Legend of the reasons; required while the current answer has reasons. */
  reasonsLabel?: string }
/** `label` is the visible question that names the group (or pass aria-label / aria-labelledby). The comment step appears after the first choice; submit reports `onFeedback(value)`. */
export type FeedbackProps = FeedbackBaseProps & FieldName;
const noFeedback: FeedbackValue = { helpful: null, comment: '' };
export function Feedback({ label, value, defaultValue = noFeedback, onValueChange, onFeedback, yesLabel, noLabel, commentLabel, submitLabel, status, loadingMessage, successMessage, errorMessage, yesReasons, noReasons, reasonsLabel, choiceVariant = 'text', disabled, children, className, ref, ...props }: FeedbackProps) {
  const id = useId(), [root, assign] = useRootRef(ref, (node, options) => node.querySelector<HTMLElement>('.hw-feedback-actions button, .hw-feedback-success')?.focus(options));
  const [current, setCurrent] = useControllable(value, defaultValue, onValueChange);
  const sending = useSending('Feedback', root, '.hw-feedback-actions, .hw-feedback-comment', { status, loadingMessage, successMessage, errorMessage, disabled }), { busy } = sending;
  const named = hasText(props['aria-label']) || hasText(props['aria-labelledby']);
  const question = named ? (hasText(label) ? label : undefined) : text('Feedback', 'label', label);
  const copy = { yes: text('Feedback', 'yesLabel', yesLabel), no: text('Feedback', 'noLabel', noLabel), comment: text('Feedback', 'commentLabel', commentLabel), submit: text('Feedback', 'submitLabel', submitLabel) };
  // Reasons belong to one answer: choosing the other empties them.
  const offersReasons = !!(yesReasons?.length || noReasons?.length), reasons = current.helpful === null ? undefined : (current.helpful ? yesReasons : noReasons);
  const choose = (helpful: boolean) => { if (!sending.waits) setCurrent(held => held.helpful === helpful ? held : offersReasons ? { ...held, helpful, reasons: [] } : { ...held, helpful }); };
  const choice = (helpful: boolean) => <Button variant="secondary" disabled={disabled} aria-disabled={busy || undefined} aria-pressed={current.helpful === helpful} onClick={() => choose(helpful)}><Icon name={helpful ? 'thumbs-up' : 'thumbs-down'} className="hw-feedback-icon" /><span className="hw-feedback-label">{helpful ? copy.yes : copy.no}</span></Button>;
  const asks = !sending.sent;
  return <div {...props} ref={assign} role="group" className={cx('hw-feedback', className)} data-choice-variant={choiceVariant === 'text' ? undefined : choiceVariant} data-status={sending.status} aria-labelledby={props['aria-labelledby'] ?? (asks && question && !hasText(props['aria-label']) ? `${id}-label` : undefined)}>
    {asks && question && <p id={`${id}-label`}>{question}</p>}
    {asks && <div className="hw-feedback-actions">{choice(true)}{choice(false)}</div>}
    {asks && current.helpful !== null && <AnswerStep component="Feedback" className="hw-feedback-comment" value={current} change={setCurrent} reasons={reasons} reasonsLabel={reasonsLabel} commentLabel={copy.comment} submitLabel={copy.submit} disabled={disabled} sending={sending} onSend={() => sending.send(() => onFeedback?.(current))} />}
    {sending.thanks}{children}
  </div>;
}
