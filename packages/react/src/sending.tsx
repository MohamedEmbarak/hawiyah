'use client';
// What Feedback and RatingFeedback do alike: an answer waits, is on its way, has failed, or is thanked for.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { announce } from '@hawiyah/core';
import type { FeedbackStatus, Option } from '@hawiyah/core';
import { focusedBeside, getGroupControl, prepareAnnouncer, toggleOption } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { text } from './shared.js';
import { Textarea } from './textarea.js';

export interface SendingProps {
  /** Where the answer is that `onFeedback` reported: the application sets it. Without it the thanks come right after the report. */
  status?: FeedbackStatus;
  /** What a screen reader hears once when `status` becomes "loading". Required then. */
  loadingMessage?: string;
  /** The thanks, which replace the question and the answer. */
  successMessage: ReactNode;
  /** Shown below the button while `status` is "error": the answer stays, and can be sent again. Required then. */
  errorMessage?: ReactNode;
}
const holdsFocus = (element: Element | null | undefined) => !!element && element.contains(focusedBeside(element));

/** `parts` selects in `root` what the thanks replace. */
export function useSending(component: string, root: RefObject<HTMLElement | null>, parts: string, { status, loadingMessage, successMessage, errorMessage, disabled }: SendingProps & { disabled?: boolean }) {
  const [reported, setReported] = useState(false), used = status !== undefined;
  if (used && reported) setReported(false);
  const state = status ?? (reported ? 'success' : 'idle'), loading = state === 'loading', sent = state === 'success';
  const waiting = loading ? text(component, 'loadingMessage', loadingMessage, 'status is "loading"') : undefined;
  const failure = state === 'error' ? text(component, 'errorMessage', errorMessage, 'status is "error"') : undefined;
  const thanks = text(component, 'successMessage', successMessage);
  useEffect(() => { if (used) prepareAnnouncer(); }, [used]);
  useEffect(() => { if (waiting) announce(waiting); }, [loading]);

  // The question and the answer go one render after the status, so that the focus is still found in them. A reader who had it
  // there gets it back on the thanks and hears them so; for everybody else the status element says them.
  const [place, setPlace] = useState<'focus' | 'status' | undefined>(sent ? 'status' : undefined);
  const message = useRef<HTMLParagraphElement>(null), returns = useRef(false);
  const replaced = () => [...root.current?.querySelectorAll<HTMLElement>(parts) ?? []];
  useLayoutEffect(() => {
    returns.current = !sent && holdsFocus(message.current);
    setPlace(sent ? replaced().some(holdsFocus) ? 'focus' : 'status' : undefined);
  }, [sent]);
  useLayoutEffect(() => {
    if (place === 'focus') message.current?.focus();
    else if (returns.current) { const [answers] = replaced(); if (answers) getGroupControl(answers)?.focus(); }
  }, [place]);
  const paragraph = thanks && <p ref={message} className="hw-feedback-success" tabIndex={-1}><Icon name="checkmark-circle-02" /> {thanks}</p>;
  // While the answer is on its way every control keeps its place and its focus, and a press waits.
  const busy = loading && !disabled, waits = disabled || busy;
  return {
    /** For data-status: nothing while the application uses no `status` and nothing has been sent. */
    status: status ?? (reported ? 'success' : undefined),
    busy, waits,
    /** The thanks stand in the place of the question and the answer. */
    sent: place !== undefined,
    /** `report` hands the answer to the application. */
    send(report: () => void) { if (waits) return; report(); if (!used) setReported(true); },
    /** The question comes back, unless the application says where the answer is. */
    reset() { setReported(false); },
    /** The place of the alert is below the button that sends. */
    alert: failure && <p className="hw-error" role="alert">{failure}</p>,
    /** In the page from the first render, so that what comes into the status element is announced. */
    thanks: <>{place === 'focus' && paragraph}<div role="status">{place === 'status' && paragraph}</div></>,
  };
}

/** What an answer holds besides the choice itself. */
interface Answer { comment: string; reasons?: string[] }
interface AnswerStepProps<Value extends Answer> {
  component: string;
  className: string;
  value: Value;
  change: (next: (held: Value) => Value) => void;
  /** The reasons offered for the current answer. */
  reasons?: readonly Option[];
  reasonsLabel?: string;
  commentLabel?: string;
  submitLabel?: string;
  disabled?: boolean;
  sending: Pick<ReturnType<typeof useSending>, 'busy' | 'waits' | 'alert'>;
  onSend: () => void;
}
/** The step after the choice: its reasons as checkboxes, a comment and the button that sends. */
export function AnswerStep<Value extends Answer>({ component, className, value, change, reasons, reasonsLabel, commentLabel, submitLabel, disabled, sending: { busy, waits, alert }, onSend }: AnswerStepProps<Value>) {
  const legend = reasons?.length ? text(component, 'reasonsLabel', reasonsLabel, 'the current answer has reasons') : undefined;
  return <div className={className}>
    {!!reasons?.length && <fieldset className="hw-field hw-feedback-reasons" disabled={disabled}>{legend && <legend className="hw-label">{legend}</legend>}{reasons.map(option => <label className="hw-choice" key={option.value}><input className="hw-checkbox" type="checkbox" value={option.value} checked={!!value.reasons?.includes(option.value)} disabled={option.disabled} aria-disabled={busy || undefined} onChange={event => { if (waits) return; const { checked } = event.currentTarget; change(held => ({ ...held, reasons: toggleOption(reasons, held.reasons, option.value, checked) })); }} />{option.label}</label>)}</fieldset>}
    <Textarea label={commentLabel} value={value.comment} disabled={disabled} readOnly={busy} onChange={event => { const comment = event.currentTarget.value; change(held => ({ ...held, comment })); }} />
    <Button disabled={disabled} aria-disabled={busy || undefined} aria-busy={busy || undefined} onClick={onSend}>{submitLabel}</Button>
    {alert}
  </div>;
}
