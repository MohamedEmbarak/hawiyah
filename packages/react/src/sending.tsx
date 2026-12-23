'use client';
// What Feedback and RatingFeedback do alike: an answer waits, is on its way, has failed, or is thanked for.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { announce } from '@hawiyah/core';
import type { FeedbackStatus } from '@hawiyah/core';
import { focusedBeside, prepareAnnouncer } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { text } from './shared.js';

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
export function useSending(component: string, root: RefObject<HTMLElement | null>, parts: string, { status, loadingMessage, successMessage, errorMessage }: SendingProps) {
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
    else if (returns.current) replaced()[0]?.querySelector<HTMLElement>('button, input')?.focus();
  }, [place]);
  const paragraph = thanks && <p ref={message} className="hw-feedback-success" tabIndex={-1}><Icon name="checkmark-circle-02" /> {thanks}</p>;
  return {
    /** For data-status: nothing while the application uses no `status` and nothing has been sent. */
    status: status ?? (reported ? 'success' : undefined),
    loading,
    /** The thanks stand in the place of the question and the answer. */
    sent: place !== undefined,
    /** Call it after `onFeedback`. */
    report() { if (!used) setReported(true); },
    /** The place of the alert is below the button that sends. */
    alert: failure && <p className="hw-error" role="alert">{failure}</p>,
    /** In the page from the first render, so that what comes into the status element is announced. */
    thanks: <>{place === 'focus' && paragraph}<div role="status">{place === 'status' && paragraph}</div></>,
  };
}
