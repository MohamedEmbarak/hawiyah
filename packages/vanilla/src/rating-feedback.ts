import type { RatingFeedbackValue } from '@hawiyah/core';
import { observeFormReset } from '@hawiyah/core';
import { createCleanup, getGroupControl, keepReasons } from '@hawiyah/core/internal';
import { createAnswer } from './answer.js';
import { emit, focusOn, readOnly, required } from './dom.js';
import type { FeedbackController } from './feedback.js';
import { bindSettings } from './provider.js';
import { whileBusy } from './sending.js';
import type { SendingOptions } from './sending.js';
export type { RatingFeedbackValue } from '@hawiyah/core';

export interface RatingFeedbackOptions extends SendingOptions {
  /** Initial answer, else the checked star, the comment and the checked reasons of the markup. `rating` is 0 before a choice. */
  value?: RatingFeedbackValue;
  /** Every change: a star, a reason or the comment. */
  onValueChange?: (value: RatingFeedbackValue) => void;
  /** The reader sent the answer with [data-hw-feedback-submit]. A star alone sends nothing. */
  onFeedback?: (value: RatingFeedbackValue) => void;
}
/** Reasons are optional authored fieldsets inside [data-hw-feedback-comment], marked with the ratings they belong to
 * (data-hw-feedback-reasons="1 2") and holding checkboxes: those for the current rating are shown. While any is authored the
 * value carries `reasons`; another rating keeps the ones that it offers too. `focus()` goes to the chosen star, else to the
 * first one, or to the thanks that stand in their place. */
export interface RatingFeedbackController extends Omit<FeedbackController, 'value' | 'select'> { readonly value: RatingFeedbackValue; select(rating: number): void }
const arrows = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '];
export function createRatingFeedback(root: HTMLElement, options: RatingFeedbackOptions = {}): RatingFeedbackController {
  const stars = required<HTMLFieldSetElement>(root, '.hw-rating'), inputs = [...stars.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  required(root, '[data-hw-feedback-comment] [data-hw-feedback-submit]');
  const scope = createCleanup(); bindSettings(scope, root, 'RatingFeedback', () => answer.render());
  const checked = inputs.map(input => input.checked), wait = whileBusy(scope, stars, 'data-hw-readonly');
  scope.add(() => inputs.forEach((input, index) => { input.checked = checked[index]!; }));
  const answer = createAnswer<RatingFeedbackValue>(scope, root, 'RatingFeedback', options, {
    choices: inputs, stays: '.hw-rating-feedback-summary', authored: { rating: Number(inputs.find(input => input.checked)?.value ?? 0) },
    key: ({ rating }) => rating > 0 ? String(rating) : undefined,
    show({ rating }, _off, busy) { for (const input of inputs) input.checked = Number(input.value) === rating; wait(busy || readOnly(root)); },
    changed() { emit<'RatingFeedback'>(root, { value: answer.value }); options.onValueChange?.(answer.value); },
    sent() { emit<'RatingFeedback'>(root, { feedback: answer.value }); options.onFeedback?.(answer.value); },
  });
  /** The native radios show a choice at once, so one that does not count is taken back. */
  const select = (rating: number) => {
    const input = inputs.find(star => Number(star.value) === rating), before = answer.value;
    if (scope.destroyed) return;
    if (!input || !answer.accepts(input) || before.rating === rating) { answer.render(); return; }
    const next = { ...before, rating }, offered = answer.reasonsOf(next);
    answer.change(offered ? { ...next, reasons: keepReasons(offered, before.reasons) } : next);
  };
  const held = () => answer.status === 'loading' || readOnly(root);
  for (const input of inputs) {
    scope.listen(input, 'click', event => { if (held()) { event.preventDefault(); answer.render(); } });
    scope.listen(input, 'keydown', event => { if (held() && arrows.includes((event as KeyboardEvent).key)) event.preventDefault(); });
    scope.listen(input, 'change', () => select(Number(input.value)));
  }
  const reset = observeFormReset(stars, answer.reset); scope.add(() => reset.destroy());
  answer.render();
  return {
    get value() { return answer.value; }, get status() { return answer.status; }, setStatus: answer.setStatus, select,
    setComment: answer.setComment, setReasons: answer.setReasons, submit: answer.submit,
    focus: focusOn(scope, () => answer.thanks ?? getGroupControl(stars)), destroy: () => scope.destroy(),
  };
}
