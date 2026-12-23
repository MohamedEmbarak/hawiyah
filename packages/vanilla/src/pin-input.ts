import { normalizePinInput, observeFieldValue, observeFormReset } from '@hawiyah/core';
import { createCleanup, isDisabled, observeFailedSubmission } from '@hawiyah/core/internal';
import { emit, focusOn, remember, required } from './dom.js';
import type { ValueController } from './value-controller.js';

export interface PinInputOptions {
  length?: number; onValueChange?: (value: string) => void;
  /** The reader's change filled the last digit; `hw:change` carries `detail.complete`. Runs after the value change. */
  onComplete?: (value: string) => void;
}
export type PinInputController = ValueController<string>;
export function createPinInput(root: HTMLElement, options: PinInputOptions = {}): PinInputController {
  const input = required<HTMLInputElement>(root, '[data-hw-pin-input]');
  const length = options.length ?? (input.maxLength > 0 ? input.maxLength : 6);
  if (!Number.isInteger(length) || length < 1) throw new RangeError('Hawiyah: PIN length must be positive.');
  const scope = createCleanup(); const original = input.value;
  const presence = observeFieldValue(input); scope.add(() => presence.destroy());
  remember(scope, input, ['type', 'inputmode', 'autocomplete', 'pattern', 'maxlength', 'aria-invalid']); scope.add(() => { input.value = original; });
  // No maxlength: a pasted code with separators is normalised before the length applies.
  input.type = 'text'; input.inputMode = 'numeric'; input.autocomplete = 'one-time-code'; input.pattern = `[0-9]{${length}}`; input.removeAttribute('maxlength');
  const authoredInvalid = input.getAttribute('aria-invalid'); let incomplete = false; let failed = false;
  const applyInvalid = () => { if (incomplete || failed) input.setAttribute('aria-invalid', 'true'); else if (authoredInvalid === null) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', authoredInvalid); };
  const settleInvalid = () => { const size = input.value.length; if (incomplete && (size === 0 || size === length)) incomplete = false; if (failed && input.validity.valid) failed = false; applyInvalid(); };
  const slots = [...root.querySelectorAll<HTMLElement>('[data-hw-pin-slot]')];
  slots.forEach(slot => { remember(scope, slot, ['aria-hidden']); const text = slot.textContent; scope.add(() => { slot.textContent = text; }); slot.setAttribute('aria-hidden', 'true'); });
  let composing = false;
  let last = '';
  const notify = () => { if (input.value === last) return; last = input.value; emit<'PinInput'>(root, { value: last }); options.onValueChange?.(last); };
  const render = (announce = false, inputType?: string) => { input.value = normalizePinInput(input.value, length, last, inputType); presence.refresh(); slots.forEach((slot, index) => { slot.textContent = input.value[index] || ''; }); settleInvalid(); if (announce) notify(); else last = input.value; };
  scope.listen(input, 'compositionstart', () => { composing = true; });
  // The reader's own change: a reset reports the value and completes nothing.
  const enter = (inputType?: string) => { const previous = last; render(true, inputType); if (last !== previous && last.length === length) { emit<'PinInput'>(root, { complete: last }); options.onComplete?.(last); } };
  scope.listen(input, 'compositionend', () => { composing = false; if (!isDisabled(input) && !input.readOnly) enter(); });
  scope.listen(input, 'input', event => { if (!composing && !isDisabled(input) && !input.readOnly) enter((event as InputEvent).inputType); });
  scope.listen(input, 'blur', () => { const size = input.value.length; incomplete = size > 0 && size < length; applyInvalid(); });
  const submission = observeFailedSubmission(input, next => { failed = next; applyInvalid(); }); scope.add(() => submission.destroy());
  const reset = observeFormReset(input, () => { if (scope.destroyed) return; incomplete = false; render(true); });
  scope.add(() => reset.destroy());
  render(); return { get value() { return input.value; }, focus: focusOn(scope, () => input), destroy: () => scope.destroy() };
}
