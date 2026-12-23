import type { FeedbackStatus, FeedbackValue } from '@hawiyah/core';
import { observeFormReset } from '@hawiyah/core';
import { createCleanup } from '@hawiyah/core/internal';
import { createAnswer } from './answer.js';
import { emit, eventElement, focusOn, nativeChange, ownItems, remember } from './dom.js';
import { bindSettings } from './provider.js';
import type { SendingOptions } from './sending.js';
import type { FocusableController } from './value-controller.js';
export type { FeedbackStatus, FeedbackValue } from '@hawiyah/core';

export interface FeedbackOptions extends SendingOptions {
  /** Initial answer: `helpful` is true for yes, false for no, null before a choice. */
  value?: FeedbackValue;
  onValueChange?: (value: FeedbackValue) => void;
  /** The reader sent the answer: on submit, or on the choice when no [data-hw-feedback-submit] is authored. */
  onFeedback?: (value: FeedbackValue) => void;
}
/** Reasons are optional authored fieldsets inside [data-hw-feedback-comment], marked data-hw-feedback-reasons="yes" or "no" and
 * holding checkboxes: the one for the current answer is shown. While either is authored the value carries `reasons`, the
 * values of its checked boxes in document order, emptied when the answer changes. `focus()` goes to the first answer, or to the
 * thanks that stand in its place. */
export interface FeedbackController extends FocusableController {
  readonly value: FeedbackValue;
  readonly status: FeedbackStatus;
  /** Says where the reported answer is. "success" replaces the question, the answers and the comment step by the thanks, and
   * "idle" brings them back. `message` replaces the text of that status from now on. */
  setStatus(status: FeedbackStatus, message?: string): void;
  select(helpful: boolean): void; setComment(comment: string): void; setReasons(reasons: string[]): void; submit(): void; destroy(): void;
}
export function createFeedback(root: HTMLElement, options: FeedbackOptions = {}): FeedbackController {
  const scope = createCleanup(); bindSettings(scope, root, 'Feedback', () => answer.render());
  const buttons = ownItems<HTMLButtonElement>(root, 'button[data-hw-value]'), input = root.querySelector<HTMLInputElement>('[data-hw-feedback-value]');
  const yes = buttons.find(button => button.dataset.hwValue === 'yes'), no = buttons.find(button => button.dataset.hwValue === 'no');
  const choices = [yes, no].filter((button): button is HTMLButtonElement => !!button);
  for (const button of choices) remember(scope, button, ['aria-pressed']);
  const held = input?.value, unavailable = input?.disabled ?? false;
  if (input) { remember(scope, input, ['value', 'disabled']); scope.add(() => { input.value = held ?? ''; }); }
  const authored = held || choices.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.hwValue;
  const answer = createAnswer<FeedbackValue>(scope, root, 'Feedback', options, {
    choices, stays: '[data-hw-feedback-value]', authored: { helpful: authored === 'yes' ? true : authored === 'no' ? false : null },
    key: ({ helpful }) => helpful === null ? undefined : helpful ? 'yes' : 'no',
    show({ helpful }, off) {
      yes?.setAttribute('aria-pressed', String(helpful === true)); no?.setAttribute('aria-pressed', String(helpful === false));
      if (input) { input.value = helpful === null ? '' : helpful ? 'yes' : 'no'; input.disabled = unavailable || off; }
    },
    changed() { emit<'Feedback'>(root, { value: answer.value }); options.onValueChange?.(answer.value); },
    sent() { emit<'Feedback'>(root, { feedback: answer.value }); options.onFeedback?.(answer.value); },
  });
  const select = (helpful: boolean) => {
    const button = helpful ? yes : no, before = answer.value;
    if (!button || !answer.accepts(button) || before.helpful === helpful) return;
    // Reasons belong to one answer: choosing the other empties them.
    answer.change({ ...before, helpful, ...(before.reasons && { reasons: [] }) }, () => { if (input) nativeChange(input); });
    if (!answer.sends) answer.submit();
  };
  scope.listen(root, 'click', event => {
    const button = eventElement(event)?.closest<HTMLButtonElement>('button[data-hw-value]');
    if (button && choices.includes(button)) { event.preventDefault(); select(button === yes); }
  });
  if (input) { const reset = observeFormReset(input, answer.reset); scope.add(() => reset.destroy()); }
  answer.render();
  return {
    get value() { return answer.value; }, get status() { return answer.status; }, setStatus: answer.setStatus, select,
    setComment: answer.setComment, setReasons: answer.setReasons, submit: answer.submit,
    focus: focusOn(scope, () => answer.thanks ?? choices.find(button => !button.disabled)), destroy: () => scope.destroy(),
  };
}
