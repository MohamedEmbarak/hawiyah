import { observeFormReset } from '@hawiyah/core';
import { createCleanup, getGroupControl, isDisabled } from '@hawiyah/core/internal';
import { bindChoiceAnswer } from './choice-answer.js';
import type { ChoiceAnswerOptions } from './choice-answer.js';
import { markFailedSubmission } from './failed-submission.js';
import { emit, focusOn, readOnly, remember, watchDisabled } from './dom.js';
import { bindSettings } from './provider.js';
import type { ValueController } from './value-controller.js';

export interface RatingOptions extends ChoiceAnswerOptions { onValueChange?: (value: number) => void }
/** Native radios own selection, keyboard navigation and form values. Enhancement adds readonly guards, the role and the name of
 * the group where the markup has none, and the button that takes the answer back. 0 is no answer. */
export type RatingController = ValueController<number>;
export function createRating(root: HTMLElement, options: RatingOptions = {}): RatingController {
  const inputs = [...root.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  if (!inputs.length) throw new Error('Hawiyah: Rating requires native radio inputs.');
  const scope = createCleanup();
  bindSettings(scope, root, 'Rating', () => answer.refresh());
  const labels = inputs.map(input => input.closest('label'));
  labels.forEach(label => { if (label) remember(scope, label, ['data-selected']); });
  const selected = () => Number(inputs.find(input => input.checked)?.value ?? 0);
  let value = selected();
  const report = () => { emit<'Rating'>(root, { value }); options.onValueChange?.(value); };
  const show = () => {
    // Said on the labels too: not every browser can style them after the radio button in one of them.
    labels.forEach((label, index) => { if (!label) return; if (Number(inputs[index]!.value) <= value) label.dataset.selected = 'true'; else delete label.dataset.selected; });
    answer.refresh(); mark.refresh();
  };
  const answer = bindChoiceAnswer(scope, root, inputs, 'Rating', options, () => { if (!value) return; inputs.forEach(input => { input.checked = false; }); value = 0; show(); report(); });
  const mark = markFailedSubmission(root); scope.add(() => mark.destroy());
  const restore = () => { inputs.forEach(input => { input.checked = Number(input.value) === value; }); show(); };
  const readonlyState = () => { inputs.forEach(input => { if (readOnly(root)) input.setAttribute('aria-disabled', 'true'); else input.removeAttribute('aria-disabled'); }); answer.refresh(); };
  for (const input of inputs) {
    const checked = input.checked;
    remember(scope, input, ['aria-disabled']); scope.add(() => { input.checked = checked; });
    scope.listen(input, 'click', event => { if (readOnly(root)) { event.preventDefault(); restore(); } });
    scope.listen(input, 'keydown', event => {
      if (readOnly(root) && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes((event as KeyboardEvent).key)) event.preventDefault();
    });
    scope.listen(input, 'change', () => {
      if (readOnly(root) || isDisabled(input)) { restore(); return; }
      value = selected(); show(); report();
    });
  }
  const reset = observeFormReset(inputs[0]!, () => {
    if (scope.destroyed) return;
    const previous = value; value = selected(); show();
    if (previous !== value) report();
  });
  scope.add(() => reset.destroy());
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(readonlyState); observer.observe(root, { attributes: true, attributeFilter: ['data-hw-readonly', 'aria-readonly'] }); scope.add(() => observer.disconnect()); }
  watchDisabled(scope, root, () => answer.refresh()); readonlyState(); show();
  return { get value() { return value; }, focus: focusOn(scope, () => getGroupControl(root)), destroy: () => scope.destroy() };
}
