import { announce } from '@hawiyah/core';
import { hasText, isDisabled, observeRequiredMessage, warnIgnored } from '@hawiyah/core/internal';
import type { CleanupScope } from '@hawiyah/core/internal';
import { blocked, ensureId, named, ownText, readOnly, remember, text } from './dom.js';

/** What a group of radio buttons offers for an answer that is not there, or not any more. */
export interface ChoiceAnswerOptions {
  /** The text of a button that takes the answer back, such as "Clear answer" (data-hw-clear-label): a native radio button
   * cannot be unchecked. It shows while there is an answer and the group is neither required, disabled nor read-only. */
  clearLabel?: string;
  /** What a screen reader hears after that, such as "Answer cleared" (data-hw-cleared-message). */
  clearedMessage?: string;
  /** What the browser says when a required answer is missing, in place of its own words (data-hw-required-message). */
  requiredMessage?: string;
}

/** Gives the radio buttons `inputs` of `root` the role and the name of their group where the markup has none, the words for a
 * missing answer, and the button that takes the answer back: `clear` does that and reports it. Called after bindSettings;
 * the caller runs `refresh` after each change of the group. */
export function bindChoiceAnswer(scope: CleanupScope, root: HTMLElement, inputs: readonly HTMLInputElement[], component: 'Rating' | 'ToggleGroup', options: ChoiceAnswerOptions, clear: () => void): { refresh(): void } {
  remember(scope, root, ['role', 'aria-labelledby', 'aria-required']);
  if (!root.hasAttribute('role')) root.setAttribute('role', 'radiogroup');
  // The legend names the group by its id: how a browser treats the legend of another role than "group" is its own matter.
  const legend = Array.from(root.children).find((child): child is HTMLElement => child.localName === 'legend');
  if (legend && !named(root)) root.setAttribute('aria-labelledby', ensureId(scope, legend, 'legend'));
  const isRequired = () => inputs.some(input => input.required);
  if (isRequired()) root.setAttribute('aria-required', 'true');
  const missing = observeRequiredMessage(inputs, () => text(root, 'requiredMessage', options.requiredMessage));
  scope.add(() => missing.destroy());
  let button: HTMLButtonElement | undefined;
  scope.add(() => button?.remove());
  const press = () => {
    // The button goes with the answer, so the focus moves first.
    inputs.find(input => !isDisabled(input))?.focus();
    clear();
    const message = ownText(root, 'clearedMessage', options.clearedMessage);
    if (hasText(message)) announce(message!);
  };
  return { refresh() {
    missing.refresh();
    const label = ownText(root, 'clearLabel', options.clearLabel), required = isRequired();
    if (hasText(label) && required) warnIgnored(component, 'clearLabel', 'while required is set');
    if (!hasText(label) || required || !inputs.some(input => input.checked) || blocked(root) || readOnly(root)) { button?.remove(); return; }
    if (!button) {
      button = root.ownerDocument.createElement('button');
      button.type = 'button'; button.className = 'hw-button hw-choice-clear'; button.dataset.variant = 'link'; button.dataset.size = 'sm';
      if (root.hasAttribute('aria-labelledby')) button.setAttribute('aria-describedby', root.getAttribute('aria-labelledby')!);
      scope.listen(button, 'click', press);
    }
    button.textContent = label!;
    // After the options and what is said about them, before the hint and the error.
    if (!button.isConnected) Array.from(root.children).filter(child => child.matches('.hw-option-reason') || inputs.some(input => child.contains(input))).pop()?.after(button);
  } };
}
