'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel, Option, RatingFeedbackValue } from '@hawiyah/core';
import { getGroupControl, hasText, keepReasons, sameAnswer } from '@hawiyah/core/internal';
import { useFormReset } from './expanded-shared.js';
import { Rating } from './rating.js';
import { AnswerStep, useSending } from './sending.js';
import type { SendingProps } from './sending.js';
import { cx, descriptionIds, headingTag, text, useControllable, useRootRef } from './shared.js';
export type { RatingFeedbackValue } from '@hawiyah/core';

export interface RatingFeedbackProps extends Omit<ComponentPropsWithRef<'section'>, 'onChange' | 'defaultValue'>, SendingProps {
  /** The question. It is the heading of the section and the name of the stars. */
  label: ReactNode;
  headingLevel?: HeadingLevel;
  /** A sentence below the question, for example what the answer is used for. It also describes the stars. */
  description?: ReactNode;
  /** What others have said, for example RatingDisplay with the average and the number of votes as text. It is no part of the
   * answer and stays when the thanks take the place of the question. */
  summary?: ReactNode;
  value?: RatingFeedbackValue;
  defaultValue?: RatingFeedbackValue;
  /** Every change: a star, a reason or the comment. */
  onValueChange?: (value: RatingFeedbackValue) => void;
  /** The reader sent the answer. A star alone sends nothing. */
  onFeedback?: (value: RatingFeedbackValue) => void;
  /** The number of stars. */
  max?: number;
  /** Name of the stars in a form. */
  name?: string;
  getRatingLabel?: string | ((value: number, max: number) => string);
  /** The reasons offered for a rating, as checkboxes before the comment. With it the value carries `reasons`. */
  getReasons?: (rating: number) => readonly Option[] | undefined;
  /** Legend of the reasons; required while the current rating has reasons. */
  reasonsLabel?: string;
  commentLabel?: string;
  submitLabel?: string;
  disabled?: boolean;
}
const unrated: RatingFeedbackValue = { rating: 0, comment: '' };
const unnamed = () => '';
/** A question about a service that is answered with stars. The first star opens the step with the reasons for it, a comment and
 * the button that sends; `onFeedback` reports the whole answer. */
export function RatingFeedback({ label, headingLevel, description, summary, value, defaultValue = unrated, onValueChange, onFeedback, max = 5, name, getRatingLabel, getReasons, reasonsLabel, commentLabel, submitLabel, status, loadingMessage, successMessage, errorMessage, disabled, children, className, ref, ...props }: RatingFeedbackProps) {
  const generated = useId(), id = props.id ?? generated;
  const [root, assign] = useRootRef(ref, (node, options) => { const stars = node.querySelector('.hw-rating'); (stars ? getGroupControl(stars) : node.querySelector<HTMLElement>('.hw-feedback-success'))?.focus(options); });
  const [current, setCurrent] = useControllable(value, defaultValue, onValueChange);
  const sending = useSending('RatingFeedback', root, '.hw-rating, .hw-rating-feedback-comment', { status, loadingMessage, successMessage, errorMessage, disabled });
  useFormReset(root, () => { sending.reset(); setCurrent(held => sameAnswer(held, defaultValue) ? held : defaultValue); });
  const question = text('RatingFeedback', 'label', label), optionLabel = text('RatingFeedback', 'getRatingLabel', getRatingLabel);
  const copy = { comment: text('RatingFeedback', 'commentLabel', commentLabel), submit: text('RatingFeedback', 'submitLabel', submitLabel) };
  const rate = (rating: number) => setCurrent(held => held.rating === rating ? held : { ...held, rating, ...(getReasons && { reasons: keepReasons(getReasons(rating), held.reasons) }) });
  const asks = !sending.sent, Heading = headingTag(headingLevel, 2);
  return <section {...props} ref={assign} className={cx('hw-rating-feedback', className)} data-status={sending.status} aria-labelledby={props['aria-labelledby'] ?? (asks && question && !hasText(props['aria-label']) ? `${id}-title` : undefined)}>
    {sending.thanks}
    {asks && question && <Heading id={`${id}-title`}>{question}</Heading>}
    {asks && hasText(description) && <p className="hw-rating-feedback-description" id={`${id}-description`}>{description}</p>}
    {hasText(summary) && <div className="hw-rating-feedback-summary">{summary}</div>}
    {/* A form reset is applied to the whole answer above, so the stars have nothing of their own to go back to. */}
    {asks && <Rating label={question} aria-describedby={descriptionIds(hasText(description) ? `${id}-description` : undefined)} value={current.rating} defaultValue={current.rating} onValueChange={rate} max={max} name={name} getRatingLabel={optionLabel ?? unnamed} disabled={disabled} readOnly={sending.busy} />}
    {asks && current.rating > 0 && <AnswerStep component="RatingFeedback" className="hw-rating-feedback-comment" value={current} change={setCurrent} reasons={getReasons?.(current.rating)} reasonsLabel={reasonsLabel} commentLabel={copy.comment} submitLabel={copy.submit} disabled={disabled} sending={sending} onSend={() => sending.send(() => onFeedback?.(current))} />}
    {children}
  </section>;
}
