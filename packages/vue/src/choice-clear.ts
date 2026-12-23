import { h, onMounted } from 'vue';
import type { Ref, VNode } from 'vue';
import { announce } from '@hawiyah/core';
import { prepareAnnouncer, warnIgnored } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { ownText } from './shared.js';

/** What a group of radio buttons offers for an answer that is not there, or not any more. */
export const choiceAnswerProps = {
  /** The text of a button that takes the answer back, such as "Clear answer": a native radio button cannot be unchecked. It
   * shows while there is an answer and the group is neither required, disabled nor read-only. */
  clearLabel: String,
  /** What a screen reader hears after that, such as "Answer cleared". Without it nothing is said. */
  clearedMessage: String,
  /** What the browser says when a required answer is missing, in place of its own words. */
  requiredMessage: String,
} as const;

interface ChoiceClearState {
  /** There is an answer, and the reader may change it. */
  shown: boolean;
  required?: boolean;
  /** The ids of the name of the group, which the button is described by. */
  labelledBy?: string;
}
/** Returns what renders the button that takes the answer of the radio buttons in `group` back. It stands after the options,
 * before the hint and the error. Called in setup. */
export function useChoiceClear(component: string, group: Ref<HTMLElement | undefined>, props: { clearLabel?: string; clearedMessage?: string }, clear: () => void): (state: ChoiceClearState) => VNode | undefined {
  const label = () => ownText(component, 'clearLabel', props.clearLabel), message = () => ownText(component, 'clearedMessage', props.clearedMessage);
  onMounted(() => { if (label() && message()) prepareAnnouncer(); });
  const press = () => {
    // The button goes with the answer, so the focus moves first.
    group.value?.querySelector<HTMLInputElement>('input[type="radio"]:not(:disabled)')?.focus();
    clear();
    const said = message(); if (said) announce(said);
  };
  return ({ shown, required, labelledBy }) => {
    const text = label();
    if (text && required) warnIgnored(component, 'clearLabel', 'while required is set');
    return text && shown && !required ? h(Button, { class: 'hw-choice-clear', variant: 'link', size: 'sm', 'aria-describedby': labelledBy, onClick: press }, () => text) : undefined;
  };
}
