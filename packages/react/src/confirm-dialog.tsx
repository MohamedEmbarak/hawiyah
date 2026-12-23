'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ReactNode, SubmitEvent } from 'react';
import { announce } from '@hawiyah/core';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { createConfirmQuestion, getConfirmFocus, hasText, holdFields } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { DialogFrame } from './dialog-frame.js';
import type { ModalProps } from './dialog-frame.js';
import { DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog-root.js';
import { cx, text } from './shared.js';

export interface ConfirmDialogProps extends Omit<ModalProps, 'size' | 'closeOnBackdrop' | 'closeOnEscape' | 'onCloseRequest'> {
  /** The question, which names the dialog. */
  title: ReactNode;
  /** What follows from the answer. A screen reader says it after the title. */
  description: ReactNode;
  /** Says what the button does: "Delete the request", not "Yes". */
  confirmLabel: string;
  /** Without it the dialog has one button, with which the reader takes note. */
  cancelLabel?: string;
  /** Kind of message (default `info`). With `danger` the first focus goes to the cancel button. */
  tone?: ModalProps['tone'];
  /** Icon before the title in place of the one of the tone; `false` leaves it out. */
  icon?: IconName | false;
  /** Level of the title, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
  /** The application works on the answer: the button stays where it is and keeps the focus, and nothing closes the dialog. */
  loading?: boolean;
  /** Said to screen readers when the work begins. Required while `loading` is true. */
  loadingMessage?: string;
  /** The reader confirmed. The dialog stays open until the application closes it. `data` holds the fields of `children`. */
  onConfirm: (data: FormData) => void;
  /** What the answer needs beside the button, such as one short field. The dialog has a form then, and stands outside of any other. */
  children?: ReactNode;
}

interface ConfirmContentProps extends Pick<ConfirmDialogProps, 'title' | 'description' | 'confirmLabel' | 'cancelLabel' | 'tone' | 'icon' | 'headingLevel' | 'loading' | 'loadingMessage' | 'onConfirm' | 'children'> { id: string; open: boolean; close: () => void }
function ConfirmContent({ id, open, close, title, description, confirmLabel, cancelLabel, tone, icon, headingLevel, loading, loadingMessage, onConfirm, children }: ConfirmContentProps) {
  // A closed dialog can wait for its first question, so its texts are asked for when it opens.
  const need = <T,>(name: string, value: T) => open ? text('ConfirmDialog', name, value) : value;
  const working = open && loading, form = useRef<HTMLFormElement>(null), filled = hasText(children);
  const message = working ? text('ConfirmDialog', 'loadingMessage', loadingMessage, 'loading is true') : undefined;
  useEffect(() => { if (message) announce(message); }, [message]);
  useEffect(() => working && form.current ? holdFields(form.current) : undefined, [working]);
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    // React also hands on the submission of a form that the content opens in front of this one.
    if (event.target !== event.currentTarget) return;
    event.preventDefault(); if (!loading) onConfirm(new FormData(event.currentTarget));
  };
  const parts = <>
    <DialogBody><DialogDescription id={`${id}-description`}>{need('description', description)}</DialogDescription>{children}</DialogBody>
    <DialogFooter>
      {hasText(cancelLabel) && <Button variant="secondary" aria-disabled={loading || undefined} onClick={() => { if (!loading) close(); }}>{cancelLabel}</Button>}
      <Button type={filled ? 'submit' : 'button'} variant={tone === 'danger' ? 'danger' : 'primary'} aria-busy={loading || undefined} aria-disabled={loading || undefined} onClick={filled ? undefined : () => { if (!loading) onConfirm(new FormData()); }}>{need('confirmLabel', confirmLabel)}</Button>
    </DialogFooter>
  </>;
  return <>
    <DialogHeader icon={icon}><DialogTitle id={`${id}-title`} headingLevel={headingLevel}>{need('title', title)}</DialogTitle></DialogHeader>
    {filled ? <form ref={form} onSubmit={submit}>{parts}</form> : parts}
  </>;
}
/** Asks before something that cannot be taken back, or lets the reader take note of a message. An answer has to be given: a press
 * beside the dialog does not close it, and there is no close button in its header. */
export function ConfirmDialog({ title, description, confirmLabel, cancelLabel, tone = 'info', icon, headingLevel, loading = false, loadingMessage, onConfirm, children, className, ...props }: ConfirmDialogProps) {
  const id = useId();
  return <DialogFrame {...props} component="ConfirmDialog" role="alertdialog" className={cx('hw-confirm-dialog', className)} variant="notification" tone={tone} closeOnBackdrop={false} closeOnEscape={!loading} defaultFocus={dialog => getConfirmFocus(dialog, tone)}
    aria-labelledby={props['aria-labelledby'] ?? `${id}-title`} aria-describedby={props['aria-describedby'] ?? `${id}-description`}>
    {({ close }, { open }) => <ConfirmContent {...{ id, open, close, title, description, confirmLabel, cancelLabel, tone, icon, headingLevel, loading, loadingMessage, onConfirm, children }} />}
  </DialogFrame>;
}

/** A question for `confirm()`, with the props of ConfirmDialog. */
export type ConfirmOptions = Pick<ConfirmDialogProps, 'title' | 'description' | 'confirmLabel' | 'cancelLabel' | 'tone' | 'icon' | 'headingLevel' | 'finalFocus'>;
export interface Confirmation {
  /** Asks and waits: `true` after the confirm button, `false` after Cancel or Escape, when the component goes away, and when
   * another question comes before the answer. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** For the one ConfirmDialog that shows the questions: `<ConfirmDialog {...dialogProps} />`. */
  dialogProps: ConfirmDialogProps;
}
/** Asks from code. The dialog closes with the answer, so work that takes time and shows `loading` uses ConfirmDialog itself. */
export function useConfirm(): Confirmation {
  const [question] = useState(createConfirmQuestion);
  const [{ open, asked, next }, setState] = useState<{ open: boolean; asked: ConfirmOptions; next?: ConfirmOptions }>({ open: false, asked: { title: '', description: '', confirmLabel: '' } });
  // The dialog closes between two questions: a screen reader says a dialog when it opens, not when its text changes.
  useEffect(() => { if (next) setState({ open: true, asked: next }); }, [next]);
  useEffect(() => () => question.answer(false), [question]);
  const confirm = useCallback((options: ConfirmOptions) => question.ask(() => setState(held => held.open || held.next ? { open: false, asked: held.asked, next: options } : { open: true, asked: options })), [question]);
  const answer = (confirmed: boolean) => { setState(({ asked }) => ({ open: false, asked })); question.answer(confirmed); };
  return { confirm, dialogProps: { ...asked, open, onOpenChange: next => { if (!next) answer(false); }, onConfirm: () => answer(true) } };
}
