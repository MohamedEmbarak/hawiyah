import type { FeedbackValue } from '@hawiyah/core';
import { observeFormReset, sameValue } from '@hawiyah/core';
import { createCleanup, isDisabled, requireText } from '@hawiyah/core/internal';
import { emit, eventElement, focusOn, nativeChange, readOnly, remember, text, ownItems, buttonType, blocked, watchDisabled } from './dom.js';
import type { FocusableController } from './value-controller.js';
export type { FeedbackValue } from '@hawiyah/core';

export interface FeedbackOptions {
  /** Initial answer: `helpful` is true for yes, false for no, null before a choice. */
  value?: FeedbackValue;
  onValueChange?: (value: FeedbackValue) => void;
  /** The reader sent the answer: on submit, or on the choice when no [data-hw-feedback-submit] is authored. */
  onFeedback?: (value: FeedbackValue) => void;
  /** Status text after the answer was sent (data-hw-success-message). Required. */
  successMessage?: string;
}
/** Reasons are optional authored fieldsets inside [data-hw-feedback-comment], marked data-hw-feedback-reasons="yes" or "no" and
 * holding checkboxes: the one for the current answer is shown. While either is authored the value carries `reasons`, the
 * values of its checked boxes in document order, emptied when the answer changes. */
export interface FeedbackController extends FocusableController { readonly value: FeedbackValue; select(helpful: boolean): void; setComment(comment: string): void; setReasons(reasons: string[]): void; submit(): void; destroy(): void }
export function createFeedback(root: HTMLElement, options: FeedbackOptions = {}): FeedbackController {
  const scope = createCleanup(); const buttons = ownItems<HTMLButtonElement>(root, 'button[data-hw-value]');
  const yes = buttons.find(button => button.dataset.hwValue === 'yes'); const no = buttons.find(button => button.dataset.hwValue === 'no');
  const choices = [yes, no].filter((button): button is HTMLButtonElement => !!button);
  const input = root.querySelector<HTMLInputElement>('[data-hw-feedback-value]'); const status = root.querySelector<HTMLElement>('[data-hw-feedback-status]');
  const region = root.querySelector<HTMLElement>('[data-hw-feedback-comment]'); const textarea = region?.querySelector<HTMLTextAreaElement>('textarea') ?? null;
  const send = region?.querySelector<HTMLButtonElement>('[data-hw-feedback-submit]') ?? null;
  const reasonSets = { yes: region?.querySelector<HTMLFieldSetElement>('fieldset[data-hw-feedback-reasons="yes"]') ?? null, no: region?.querySelector<HTMLFieldSetElement>('fieldset[data-hw-feedback-reasons="no"]') ?? null };
  const offersReasons = !!(reasonSets.yes || reasonSets.no);
  const boxes = (set: HTMLFieldSetElement | null) => set ? [...set.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')] : [];
  const currentSet = (helpful: boolean | null) => helpful === null ? null : helpful ? reasonSets.yes : reasonSets.no;
  const allBoxes = [...boxes(reasonSets.yes), ...boxes(reasonSets.no)];
  const authoredSetDisabled = new Map([reasonSets.yes, reasonSets.no].filter((set): set is HTMLFieldSetElement => !!set).map(set => [set, set.disabled]));
  authoredSetDisabled.forEach((_, set) => remember(scope, set, ['hidden', 'disabled']));
  const authoredChecked = new Map(allBoxes.map(box => [box, box.checked]));
  scope.add(() => authoredChecked.forEach((checked, box) => { box.checked = checked; }));
  const controls = [...choices, ...(textarea ? [textarea] : []), ...(send ? [send] : [])];
  const authoredDisabled = new Map(controls.map(control => [control, control.disabled]));
  controls.forEach(control => remember(scope, control, ['disabled'])); choices.forEach(button => { remember(scope, button, ['aria-pressed']); buttonType(scope, button); }); if (send) buttonType(scope, send);
  const originalInput = input?.value; const originalDisabled = input?.disabled ?? false; const originalStatus = status?.textContent; const originalComment = textarea?.value;
  if (input) { remember(scope, input, ['value', 'disabled']); scope.add(() => { input.value = originalInput ?? ''; }); }
  if (status) scope.add(() => { status.textContent = originalStatus ?? ''; });
  if (region) remember(scope, region, ['hidden']);
  if (textarea) scope.add(() => { textarea.value = originalComment ?? ''; });
  const authoredChoice = input?.value || choices.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.hwValue || '';
  let value: FeedbackValue = options.value ? { ...options.value } : { helpful: authoredChoice === 'yes' ? true : authoredChoice === 'no' ? false : null, comment: textarea?.value ?? '' };
  if (offersReasons) value.reasons = options.value?.reasons ? [...options.value.reasons] : boxes(currentSet(value.helpful)).filter(box => box.checked).map(box => box.value);
  const copy = (source: FeedbackValue): FeedbackValue => source.reasons ? { ...source, reasons: [...source.reasons] } : { ...source };
  const initial = copy(value); let sent = false;
  const success = () => text(root, 'successMessage', options.successMessage);
  requireText('Feedback', 'successMessage', success());
  const render = () => {
    const off = blocked(root);
    if (yes) yes.setAttribute('aria-pressed', String(value.helpful === true)); if (no) no.setAttribute('aria-pressed', String(value.helpful === false));
    controls.forEach(control => { control.disabled = authoredDisabled.get(control)! || off; });
    if (region) region.hidden = value.helpful === null;
    if (textarea && textarea.value !== value.comment) textarea.value = value.comment;
    for (const key of ['yes', 'no'] as const) {
      const set = reasonSets[key]; if (!set) continue;
      const shown = value.helpful === (key === 'yes'); set.hidden = !shown; set.disabled = authoredSetDisabled.get(set)! || off;
      for (const box of boxes(set)) box.checked = shown && !!value.reasons?.includes(box.value);
    }
    if (input) { input.value = value.helpful === null ? '' : value.helpful ? 'yes' : 'no'; input.disabled = originalDisabled || off; }
    if (status) { const message = sent && requireText('Feedback', 'successMessage', success()) ? success()! : ''; if (status.textContent !== message) status.textContent = message; }
  };
  const notify = () => { emit<'Feedback'>(root, { value: copy(value) }); options.onValueChange?.(copy(value)); };
  const submit = () => {
    if (scope.destroyed || blocked(root) || value.helpful === null || (send && isDisabled(send))) return;
    sent = true; render(); emit<'Feedback'>(root, { feedback: copy(value) }); options.onFeedback?.(copy(value));
  };
  const select = (helpful: boolean) => {
    const button = helpful ? yes : no;
    if (scope.destroyed || !button || blocked(root) || isDisabled(button) || readOnly(root) || value.helpful === helpful) return;
    value = offersReasons ? { ...value, helpful, reasons: [] } : { ...value, helpful }; sent = false; render(); if (input) nativeChange(input); notify();
    if (!send) submit();
  };
  const setComment = (comment: string) => {
    if (scope.destroyed || blocked(root) || value.comment === comment) return;
    value = { ...value, comment }; sent = false; render(); notify();
  };
  const setReasons = (reasons: string[]) => {
    const set = currentSet(value.helpful);
    if (scope.destroyed || !set || blocked(root) || readOnly(root)) { render(); return; }
    const next = boxes(set).map(box => box.value).filter(item => reasons.includes(item));
    if (sameValue(next, value.reasons ?? [])) { render(); return; }
    value = { ...value, reasons: next }; sent = false; render(); notify();
  };
  scope.listen(root, 'click', event => {
    const target = eventElement(event); const button = target?.closest<HTMLButtonElement>('button[data-hw-value]');
    if (button && choices.includes(button)) { event.preventDefault(); select(button === yes); }
    else if (send && target?.closest('[data-hw-feedback-submit]') === send) { event.preventDefault(); submit(); }
  });
  if (textarea) scope.listen(textarea, 'input', () => setComment(textarea.value));
  if (offersReasons && region) scope.listen(region, 'change', event => {
    const box = eventElement(event)?.closest<HTMLInputElement>('input[type="checkbox"]');
    if (box && allBoxes.includes(box)) setReasons(boxes(currentSet(value.helpful)).filter(item => item.checked).map(item => item.value));
  });
  if (input) {
    const reset = observeFormReset(input, () => {
      if (scope.destroyed) return;
      const changed = value.helpful !== initial.helpful || value.comment !== initial.comment || !sameValue(value.reasons ?? [], initial.reasons ?? []);
      value = copy(initial); sent = false; render(); if (changed) notify();
    });
    scope.add(() => reset.destroy());
  }
  watchDisabled(scope, root, render); render();
  return { get value() { return copy(value); }, select, setComment, setReasons, submit, focus: focusOn(scope, () => choices.find(button => !button.disabled)), destroy: () => scope.destroy() };
}
