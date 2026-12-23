import { observeFormReset } from '@hawiyah/core';
import { createCleanup, getGroupControl, isDisabled, observeRatingPointer, warnInDevelopment } from '@hawiyah/core/internal';
import type { CleanupScope } from '@hawiyah/core/internal';
import { markFailedSubmission } from './failed-submission.js';
import { emit, focusOn, readOnly, remember, required } from './dom.js';
import type { ValueController } from './value-controller.js';

export interface RatingOptions {
  onValueChange?: (value: number) => void;
  /** The word for a value, such as "Good", in the `.hw-rating-text` after the stars: for the star under the pointer, else for
   * the answer. `max` is the greatest value of the radios. Without it the words of data-hw-value-messages, a JSON list with one
   * for each radio in their order. */
  getValueMessage?: (value: number, max: number) => string;
}
/** Native radios own selection, keyboard navigation and form values, and their values are the choices: 1, 2, 3 or 0.5, 1, 1.5.
 * Enhancement adds the readonly guard and the word for the value. */
export type RatingController = ValueController<number>;
export function createRating(root: HTMLElement, options: RatingOptions = {}): RatingController {
  const inputs = [...root.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  if (!inputs.length) throw new Error('Hawiyah: Rating requires native radio inputs.');
  const scope = createCleanup();
  const mark = markFailedSubmission(root); scope.add(() => mark.destroy());
  const selected = () => Number(inputs.find(input => input.checked)?.value ?? 0);
  let value = selected();
  const printWord = bindWord(root, inputs, options.getValueMessage, scope);
  const report = () => { value = selected(); printWord(value); emit<'Rating'>(root, { value }); options.onValueChange?.(value); };
  const restore = () => inputs.forEach(input => { input.checked = Number(input.value) === value; });
  const render = () => { for (const input of inputs) { if (readOnly(root)) input.setAttribute('aria-disabled', 'true'); else input.removeAttribute('aria-disabled'); } printWord(value); };
  for (const input of inputs) {
    const checked = input.checked;
    remember(scope, input, ['aria-disabled']); scope.add(() => { input.checked = checked; });
    scope.listen(input, 'click', event => { if (readOnly(root)) { event.preventDefault(); restore(); } });
    scope.listen(input, 'keydown', event => {
      if (readOnly(root) && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes((event as KeyboardEvent).key)) event.preventDefault();
    });
    scope.listen(input, 'change', () => { if (readOnly(root) || isDisabled(input)) restore(); else report(); });
  }
  const reset = observeFormReset(inputs[0]!, () => { if (!scope.destroyed && selected() !== value) report(); });
  scope.add(() => reset.destroy());
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(render); observer.observe(root, { attributes: true, attributeFilter: ['data-hw-readonly', 'aria-readonly', 'disabled'] }); scope.add(() => observer.disconnect()); }
  render();
  return { get value() { return value; }, focus: focusOn(scope, () => getGroupControl(root)), destroy: () => scope.destroy() };
}

/** Returns what writes the word for a value into the authored element, and nothing in a rating without words. */
function bindWord(root: HTMLElement, inputs: readonly HTMLInputElement[], getValueMessage: RatingOptions['getValueMessage'], scope: CleanupScope): (value: number) => void {
  const source = root.dataset.hwValueMessages; if (!getValueMessage && !source) return () => undefined;
  const values = inputs.map(input => Number(input.value)), words = getValueMessage ? [] : JSON.parse(source!) as readonly string[];
  if (!getValueMessage && words.length !== values.length) warnInDevelopment('Rating\u0000data-hw-value-messages', `Hawiyah: data-hw-value-messages of Rating has ${words.length} words for ${values.length} radios. Give it one for each radio, in their order.`);
  const element = required(root, '.hw-rating-text'), text = element.textContent; scope.add(() => { element.textContent = text; });
  let answer = 0, pointed: number | undefined;
  const print = () => { const shown = readOnly(root) || isDisabled(root) ? answer : pointed ?? answer; element.textContent = (shown && (getValueMessage ? getValueMessage(shown, Math.max(...values)) : words[values.indexOf(shown)])) || ''; };
  const pointer = observeRatingPointer(root, value => { pointed = value; print(); }); scope.add(() => pointer.destroy());
  return value => { answer = value; print(); };
}
