import type { FeedbackStatus, FeedbackValue } from '@hawiyah/core';
import { observeFormReset, sameValue } from '@hawiyah/core';
import { createCleanup, isDisabled } from '@hawiyah/core/internal';
import { emit, eventElement, focusOn, nativeChange, readOnly, remember, ownItems, buttonType, blocked, watchDisabled } from './dom.js';
import { bindSettings } from './provider.js';
import { createSending, whileBusy } from './sending.js';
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
 * values of its checked boxes in document order, emptied when the answer changes. */
/** `focus()` goes to the first answer, or to the thanks that stand in its place. */
export interface FeedbackController extends FocusableController {
  readonly value: FeedbackValue;
  readonly status: FeedbackStatus;
  /** Says where the reported answer is. "success" replaces the question, the answers and the comment step by the thanks, and
   * "idle" brings them back. `message` replaces the text of that status from now on. */
  setStatus(status: FeedbackStatus, message?: string): void;
  select(helpful: boolean): void; setComment(comment: string): void; setReasons(reasons: string[]): void; submit(): void; destroy(): void;
}
export function createFeedback(root: HTMLElement, options: FeedbackOptions = {}): FeedbackController {
  const scope = createCleanup(); bindSettings(scope, root, 'Feedback', () => render());
  const buttons = ownItems<HTMLButtonElement>(root, 'button[data-hw-value]');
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
  const originalInput = input?.value; const originalDisabled = input?.disabled ?? false; const originalComment = textarea?.value;
  if (input) { remember(scope, input, ['value', 'disabled']); scope.add(() => { input.value = originalInput ?? ''; }); }
  // What the thanks replace: everything down to the answers, which is the question and the answers, and the step after them.
  const children = [...root.children] as HTMLElement[], last = Math.max(...children.map((child, index) => choices.some(button => child.contains(button)) ? index : -1));
  const asked = children.filter((child, index) => index <= last && child !== input && !child.contains(status));
  for (const part of [...asked, region]) if (part) remember(scope, part, ['hidden']);
  const waits = [...choices, ...allBoxes].map(control => whileBusy(scope, control, 'aria-disabled'));
  if (textarea) waits.push(whileBusy(scope, textarea, 'readonly')); if (send) waits.push(whileBusy(scope, send, 'aria-disabled', 'aria-busy'));
  if (textarea) scope.add(() => { textarea.value = originalComment ?? ''; });
  const authoredChoice = input?.value || choices.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.hwValue || '';
  let value: FeedbackValue = options.value ? { ...options.value } : { helpful: authoredChoice === 'yes' ? true : authoredChoice === 'no' ? false : null, comment: textarea?.value ?? '' };
  if (offersReasons) value.reasons = options.value?.reasons ? [...options.value.reasons] : boxes(currentSet(value.helpful)).filter(box => box.checked).map(box => box.value);
  const copy = (source: FeedbackValue): FeedbackValue => source.reasons ? { ...source, reasons: [...source.reasons] } : { ...source };
  const initial = copy(value);
  const sending = createSending(scope, root, 'Feedback', options, { replaced: [...asked, region], live: status, fail: alert => { if (region && !region.hidden) region.append(alert); else (asked.at(-1) ?? root.lastElementChild)?.after(alert); }, render: () => update() });
  const render = () => sending.refresh();
  const update = () => {
    const off = blocked(root), sent = sending.status === 'success', busy = sending.status === 'loading' && !off;
    if (yes) yes.setAttribute('aria-pressed', String(value.helpful === true)); if (no) no.setAttribute('aria-pressed', String(value.helpful === false));
    controls.forEach(control => { control.disabled = authoredDisabled.get(control)! || off; });
    waits.forEach(wait => wait(busy));
    for (const part of asked) part.hidden = sent;
    if (region) region.hidden = sent || value.helpful === null;
    if (textarea && textarea.value !== value.comment) textarea.value = value.comment;
    for (const key of ['yes', 'no'] as const) {
      const set = reasonSets[key]; if (!set) continue;
      const shown = value.helpful === (key === 'yes'); set.hidden = !shown; set.disabled = authoredSetDisabled.get(set)! || off;
      for (const box of boxes(set)) box.checked = shown && !!value.reasons?.includes(box.value);
    }
    if (input) { input.value = value.helpful === null ? '' : value.helpful ? 'yes' : 'no'; input.disabled = originalDisabled || off; }
  };
  const notify = () => { emit<'Feedback'>(root, { value: copy(value) }); options.onValueChange?.(copy(value)); };
  /** No answer is accepted: the component is disabled, or the answer is on its way or has arrived. */
  const waiting = () => blocked(root) || sending.status === 'loading' || sending.status === 'success';
  const submit = () => {
    if (scope.destroyed || waiting() || value.helpful === null || (send && isDisabled(send))) return;
    sending.report(() => { emit<'Feedback'>(root, { feedback: copy(value) }); options.onFeedback?.(copy(value)); });
  };
  const select = (helpful: boolean) => {
    const button = helpful ? yes : no;
    if (scope.destroyed || !button || waiting() || isDisabled(button) || readOnly(root) || value.helpful === helpful) return;
    value = offersReasons ? { ...value, helpful, reasons: [] } : { ...value, helpful }; render(); if (input) nativeChange(input); notify();
    if (!send) submit();
  };
  const setComment = (comment: string) => {
    if (scope.destroyed || waiting() || value.comment === comment) return;
    value = { ...value, comment }; render(); notify();
  };
  const setReasons = (reasons: string[]) => {
    const set = currentSet(value.helpful);
    if (scope.destroyed) return;
    if (!set || waiting() || readOnly(root)) { render(); return; }
    const next = boxes(set).map(box => box.value).filter(item => reasons.includes(item));
    if (sameValue(next, value.reasons ?? [])) { render(); return; }
    value = { ...value, reasons: next }; render(); notify();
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
      value = copy(initial); sending.reset(); render(); if (changed) notify();
    });
    scope.add(() => reset.destroy());
  }
  watchDisabled(scope, root, render); render();
  return { get value() { return copy(value); }, get status() { return sending.status; }, setStatus: sending.setStatus, select, setComment, setReasons, submit, focus: focusOn(scope, () => sending.thanks ?? choices.find(button => !button.disabled)), destroy: () => scope.destroy() };
}
