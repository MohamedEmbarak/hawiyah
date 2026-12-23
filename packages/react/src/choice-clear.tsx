'use client';
import { useEffect } from 'react';
import type { RefObject } from 'react';
import { announce } from '@hawiyah/core';
import { hasText, prepareAnnouncer, warnIgnored } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { ownText } from './shared.js';

/** What a group of radio buttons offers for an answer that is not there, or not any more. */
export interface ChoiceAnswerProps {
  /** The text of a button that takes the answer back, such as "Clear answer": a native radio button cannot be unchecked. It
   * shows while there is an answer and the group is neither required, disabled nor read-only. */
  clearLabel?: string;
  /** What a screen reader hears after that, such as "Answer cleared". Without it nothing is said. */
  clearedMessage?: string;
  /** What the browser says when a required answer is missing, in place of its own words. */
  requiredMessage?: string;
}
interface ChoiceClearProps extends Omit<ChoiceAnswerProps, 'requiredMessage'> {
  component: string;
  /** The element around the radio buttons. */
  group: RefObject<HTMLElement | null>;
  /** The ids of the name of the group, which the button is described by. */
  labelledBy?: string;
  /** There is an answer, and the reader may change it. */
  shown: boolean;
  required?: boolean;
  onClear: () => void;
}
/** The button that takes the answer back. It stands after the options, before the hint and the error. */
export function ChoiceClear({ component, group, labelledBy, shown, required, clearLabel, clearedMessage, onClear }: ChoiceClearProps) {
  const label = ownText(component, 'clearLabel', clearLabel), message = ownText(component, 'clearedMessage', clearedMessage);
  if (label && required) warnIgnored(component, 'clearLabel', 'while required is set');
  const speaks = Boolean(label && message);
  useEffect(() => { if (speaks) prepareAnnouncer(); }, [speaks]);
  if (!label || !shown || required) return null;
  return <Button className="hw-choice-clear" variant="link" size="sm" aria-describedby={labelledBy} onClick={() => {
    // The button goes with the answer, so the focus moves first.
    group.current?.querySelector<HTMLInputElement>('input[type="radio"]:not(:disabled)')?.focus();
    onClear();
    if (hasText(message)) announce(message!);
  }}>{label}</Button>;
}
