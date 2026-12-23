import { observeFormReset } from '@hawiyah/core';
import { createCleanup, getGroupControl, isDisabled } from '@hawiyah/core/internal';
import { markFailedSubmission } from './failed-submission.js';
import { emit, focusOn, readOnly, remember } from './dom.js';
import type { ValueController } from './value-controller.js';

export interface RatingOptions { onValueChange?: (value: number) => void }
/** Native radios own selection, keyboard navigation and form values. Enhancement adds readonly guards. */
export type RatingController = ValueController<number>;
export function createRating(root: HTMLElement, options: RatingOptions = {}): RatingController {
  const inputs = [...root.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  if (!inputs.length) throw new Error('Hawiyah: Rating requires native radio inputs.');
  const scope = createCleanup();
  const mark = markFailedSubmission(root); scope.add(() => mark.destroy());
  const selected = () => Number(inputs.find(input => input.checked)?.value ?? 0);
  let value = selected();
  const restore = () => inputs.forEach(input => { input.checked = Number(input.value) === value; });
  const readonlyState = () => inputs.forEach(input => { if (readOnly(root)) input.setAttribute('aria-disabled', 'true'); else input.removeAttribute('aria-disabled'); });
  for (const input of inputs) {
    const checked = input.checked;
    remember(scope, input, ['aria-disabled']); scope.add(() => { input.checked = checked; });
    scope.listen(input, 'click', event => { if (readOnly(root)) { event.preventDefault(); restore(); } });
    scope.listen(input, 'keydown', event => {
      if (readOnly(root) && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes((event as KeyboardEvent).key)) event.preventDefault();
    });
    scope.listen(input, 'change', () => {
      if (readOnly(root) || isDisabled(input)) { restore(); return; }
      value = selected(); emit<'Rating'>(root, { value }); options.onValueChange?.(value);
    });
  }
  const reset = observeFormReset(inputs[0]!, () => {
    if (scope.destroyed) return;
    const previous = value; value = selected();
    if (previous !== value) { emit<'Rating'>(root, { value }); options.onValueChange?.(value); }
  });
  scope.add(() => reset.destroy());
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(readonlyState); observer.observe(root, { attributes: true, attributeFilter: ['data-hw-readonly', 'aria-readonly'] }); scope.add(() => observer.disconnect()); }
  readonlyState();
  return { get value() { return value; }, focus: focusOn(scope, () => getGroupControl(root)), destroy: () => scope.destroy() };
}
