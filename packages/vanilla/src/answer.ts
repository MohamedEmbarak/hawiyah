// What createFeedback and createRatingFeedback do alike with the answer: a choice, and after it a step with reasons, a comment
// and the button that sends. Where the answer is afterwards belongs to sending.ts.
import { sameValue } from '@hawiyah/core';
import { isDisabled, sameAnswer } from '@hawiyah/core/internal';
import type { CleanupScope } from '@hawiyah/core/internal';
import { blocked, buttonType, eventElement, readOnly, remember, watchDisabled } from './dom.js';
import { createSending, whileBusy } from './sending.js';
import type { SendingOptions } from './sending.js';

interface Answer { comment: string; reasons?: string[] }
interface AnswerParts<Value extends Answer> {
  /** The controls that hold the choice. */
  choices: readonly (HTMLButtonElement | HTMLInputElement)[];
  /** What the choices of the markup say, without the step after them. */
  authored: Omit<Value, keyof Answer>;
  /** The word that stands for the choice in data-hw-feedback-reasons, or nothing before a choice. */
  key: (value: Value) => string | undefined;
  /** What stays while the thanks take the place of the question and the answer. */
  stays: string;
  /** Shows the value in the choices. `off`: the component is disabled, `busy`: the answer is on its way. */
  show: (value: Value, off: boolean, busy: boolean) => void;
  /** Report a change, and the answer that was sent, by the event and the option. */
  changed: () => void;
  sent: () => void;
}
const copy = <Value extends Answer>(value: Value): Value => value.reasons ? { ...value, reasons: [...value.reasons] } : { ...value };

export function createAnswer<Value extends Answer>(scope: CleanupScope, root: HTMLElement, component: string, options: SendingOptions & { value?: Value }, { choices, authored, key, stays, show, changed, sent }: AnswerParts<Value>) {
  const live = root.querySelector<HTMLElement>('[data-hw-feedback-status]'), step = root.querySelector<HTMLElement>('[data-hw-feedback-comment]');
  const field = step?.querySelector<HTMLTextAreaElement>('textarea') ?? null, button = step?.querySelector<HTMLButtonElement>('[data-hw-feedback-submit]') ?? null;
  // Each set of reasons names the choices it belongs to.
  const sets = [...step?.querySelectorAll<HTMLFieldSetElement>('fieldset[data-hw-feedback-reasons]') ?? []].map(element => ({
    element, keys: element.dataset.hwFeedbackReasons!.split(/\s+/), boxes: [...element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')], disabled: element.disabled,
  }));
  const setOf = (value: Value) => { const wanted = key(value); return wanted === undefined ? undefined : sets.find(({ keys }) => keys.includes(wanted)); };
  const boxes = sets.flatMap(set => set.boxes), controls = [...choices, ...(field ? [field] : []), ...(button ? [button] : [])], off = controls.map(control => control.disabled);
  for (const { element } of sets) remember(scope, element, ['hidden', 'disabled']);
  for (const control of controls) { remember(scope, control, ['disabled']); buttonType(scope, control); }
  const comment = field?.value ?? '', ticks = boxes.map(box => box.checked);
  scope.add(() => { if (field) field.value = comment; boxes.forEach((box, index) => { box.checked = ticks[index]!; }); });
  // What the thanks replace: everything down to the choices, which is the question and the answers, and the step after them.
  const children = [...root.children] as HTMLElement[], last = Math.max(...children.map((child, index) => choices.some(choice => child.contains(choice)) ? index : -1));
  const asked = children.filter((child, index) => index <= last && !child.contains(live) && !child.matches(stays));
  for (const part of [...asked, step]) if (part) remember(scope, part, ['hidden']);
  const waits = [...choices, ...boxes].map(control => whileBusy(scope, control, 'aria-disabled'));
  if (field) waits.push(whileBusy(scope, field, 'readonly')); if (button) waits.push(whileBusy(scope, button, 'aria-disabled', 'aria-busy'));

  let value = options.value ? copy(options.value) : { ...authored, comment } as Value;
  if (sets.length) value.reasons ??= setOf(value)?.boxes.filter(box => box.checked).map(box => box.value) ?? [];
  const initial = copy(value);
  const update = () => {
    const inactive = blocked(root), done = sending.status === 'success', busy = sending.status === 'loading' && !inactive, current = setOf(value);
    controls.forEach((control, index) => { control.disabled = off[index]! || inactive; });
    show(value, inactive, busy); waits.forEach(wait => wait(busy));
    for (const part of asked) part.hidden = done;
    if (step) step.hidden = done || key(value) === undefined;
    if (field && field.value !== value.comment) field.value = value.comment;
    for (const set of sets) {
      set.element.hidden = set !== current; set.element.disabled = set.disabled || inactive;
      for (const box of set.boxes) box.checked = set === current && !!value.reasons?.includes(box.value);
    }
  };
  const sending = createSending(scope, root, component, options, {
    replaced: [...asked, step], live, render: update,
    fail: alert => { if (step && !step.hidden) step.append(alert); else (asked.at(-1) ?? root.lastElementChild)?.after(alert); },
  });
  const render = () => sending.refresh();
  /** No answer is accepted: the component is disabled, or the answer is on its way or has arrived. */
  const waiting = () => scope.destroyed || blocked(root) || sending.status === 'loading' || sending.status === 'success';
  const change = (next: Value, before?: () => void) => { value = next; render(); before?.(); changed(); };
  const setComment = (text: string) => { if (!waiting() && value.comment !== text) change({ ...value, comment: text }); };
  const setReasons = (reasons: string[]) => {
    if (scope.destroyed) return;
    const next = waiting() || readOnly(root) ? undefined : setOf(value)?.boxes.map(box => box.value).filter(reason => reasons.includes(reason));
    // A tick that does not count is taken back.
    if (!next || sameValue(next, value.reasons ?? [])) render(); else change({ ...value, reasons: next });
  };
  const submit = () => { if (!waiting() && key(value) !== undefined && !(button && isDisabled(button))) sending.report(sent); };
  if (button) scope.listen(root, 'click', event => { if (eventElement(event)?.closest('[data-hw-feedback-submit]') === button) { event.preventDefault(); submit(); } });
  if (field) scope.listen(field, 'input', () => setComment(field.value));
  if (step && sets.length) scope.listen(step, 'change', event => {
    const box = eventElement(event)?.closest<HTMLInputElement>('input[type="checkbox"]');
    if (box && boxes.includes(box)) setReasons(setOf(value)?.boxes.filter(item => item.checked).map(item => item.value) ?? []);
  });
  watchDisabled(scope, root, render);
  return {
    get value() { return copy(value); }, get status() { return sending.status; }, get thanks() { return sending.thanks; },
    setStatus: sending.setStatus, setComment, setReasons, submit, render, change,
    /** Whether the markup has a button that sends the answer. */
    sends: !!button,
    /** The checkboxes of the reasons for a value; nothing while the markup offers no reasons at all. */
    reasonsOf: (next: Value) => sets.length ? setOf(next)?.boxes ?? [] : undefined,
    /** Whether the reader and the application can press or select this choice now. */
    accepts: (choice: HTMLElement) => !waiting() && !isDisabled(choice) && !readOnly(root),
    /** The form was reset: the answer of the start returns, and the question with it. */
    reset() { if (scope.destroyed) return; const same = sameAnswer(value, initial); value = copy(initial); sending.reset(); render(); if (!same) changed(); },
  };
}
