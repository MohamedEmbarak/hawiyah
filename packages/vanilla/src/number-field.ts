import { observeFieldValue, observeFormReset, sameValue } from '@hawiyah/core';
import { createCleanup, isNumberStepLimit, requireText, stepNumberInput } from '@hawiyah/core/internal';
import { markFailedSubmission } from './failed-submission.js';
import { emit, focusOn, named, readOnly, remember, required, text, writeText } from './dom.js';
import type { ValueController } from './value-controller.js';

/** The step buttons are optional authored markup, both or neither. Their names: the authored aria-label or text, else the option,
 * else data-hw-increment-label and data-hw-decrement-label on the root. */
export interface NumberFieldOptions {
  incrementLabel?: string; decrementLabel?: string;
  /** Called with the number after each change: null while the field is empty or holds text that is not a number yet (also as hw:change detail {value}). */
  onValueChange?: (value: number | null) => void;
}
export interface NumberFieldController extends ValueController<number | null> {
  /** Writes the value without a notification. */
  setValue(value: number | null): void;
}
export function createNumberField(root: HTMLElement, options: NumberFieldOptions = {}): NumberFieldController {
  const input = required<HTMLInputElement>(root, '[data-hw-number-input]');
  const increment = root.querySelector<HTMLButtonElement>('[data-hw-number-increment]'), decrement = root.querySelector<HTMLButtonElement>('[data-hw-number-decrement]');
  const scope = createCleanup();
  const presence = observeFieldValue(input); scope.add(() => presence.destroy());
  const mark = markFailedSubmission(input); scope.add(() => mark.destroy());
  const buttons = [{ button: increment, name: 'incrementLabel', direction: 'up' }, { button: decrement, name: 'decrementLabel', direction: 'down' }] as const;
  const read = () => Number.isNaN(input.valueAsNumber) ? null : input.valueAsNumber;
  let previous = read();
  const render = () => {
    for (const { button, direction } of buttons) {
      if (!button) continue;
      // Inherited fieldset disabled is native and must not become a stale own attribute.
      button.disabled = input.disabled || input.getAttribute('aria-disabled') === 'true';
      if (readOnly(root, input) || isNumberStepLimit(read(), direction, input)) button.setAttribute('aria-disabled', 'true'); else button.removeAttribute('aria-disabled');
    }
  };
  const changed = () => {
    render(); const value = read();
    if (sameValue(value, previous)) return;
    previous = value; emit<'NumberField'>(root, { value }); options.onValueChange?.(value);
  };
  for (const { button, name, direction } of buttons) {
    if (!button) { if (increment || decrement) requireText('NumberField', name, undefined, 'the other step button is present'); continue; }
    remember(scope, button, ['type', 'disabled', 'aria-disabled', 'aria-label']); button.type = 'button';
    if (!named(button) && !button.textContent?.trim()) writeText(button, 'aria-label', 'NumberField', name, text(root, name, options[name]));
    scope.listen(button, 'click', () => { if (!readOnly(root, input)) stepNumberInput(input, direction); });
  }
  scope.listen(input, 'input', changed); scope.listen(input, 'change', changed);
  const reset = observeFormReset(input, () => { if (!scope.destroyed) changed(); }); scope.add(() => reset.destroy());
  const Observer = input.ownerDocument.defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(render);
    observer.observe(input, { attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'readonly', 'min', 'max', 'step'] });
    observer.observe(root, { attributes: true, attributeFilter: ['data-hw-readonly', 'aria-readonly'] });
    scope.add(() => observer.disconnect());
  }
  render();
  return {
    get value() { return read(); },
    setValue(value) { if (scope.destroyed) return; input.value = value === null ? '' : String(value); previous = read(); presence.refresh(); mark.refresh(); render(); },
    focus: focusOn(scope, () => input), destroy: () => scope.destroy(),
  };
}
