import { observeFormReset, sameValue } from '@hawiyah/core';
import { createCleanup, getGroupControl, hasText, observeReadonlyChoice, setCheckboxGroupValidity } from '@hawiyah/core/internal';
import { emit, ensureId, focusOn, nameRoot, readOnly, remember, rememberValidity, text } from './dom.js';
import { bindSettings } from './provider.js';
import type { FocusableController } from './value-controller.js';

interface ChoiceGroupState {
  component: string;
  type: 'radio' | 'checkbox';
  label?: string;
  /** Values given by the application: shown first, and restored by a form reset. */
  initial?: readonly string[];
  /** Custom validity of a required checkbox group without a choice. */
  message?: () => string;
  onChange: (values: string[]) => void;
}
export interface ChoiceGroup extends FocusableController { readonly values: string[]; setValues(values: readonly string[]): void; destroy(): void }
/** The native inputs of an authored fieldset, for createRadioGroup and createCheckboxGroup. They hold the state; values
 * are reported in document order. Internal: not exported from index.ts. */
export function createChoiceGroup(root: HTMLElement, { component, type, label, initial, message, onChange }: ChoiceGroupState): ChoiceGroup {
  const inputs = [...root.querySelectorAll<HTMLInputElement>(`input[type="${type}"]`)].filter(input => {
    const owner = input.closest('[data-hw]'); return !owner || owner === root || !root.contains(owner);
  });
  if (!inputs.length) throw new Error(`Hawiyah: ${component} requires native ${type === 'radio' ? 'radio' : 'checkbox'} inputs.`);
  const scope = createCleanup();
  bindSettings(scope, root, component, () => settle());
  remember(scope, root, ['aria-label', 'aria-invalid']);
  const authoredInvalid = root.getAttribute('aria-invalid');
  if (!hasText(root.querySelector('legend')?.textContent)) nameRoot(root, component, text(root, 'label', label));
  const authored = new Map(inputs.map(input => {
    const { checked } = input;
    remember(scope, input, ['name', 'readonly', 'aria-disabled']);
    if (message !== undefined) rememberValidity(scope, input);
    scope.add(() => { input.checked = checked; });
    return [input, { readOnly: input.readOnly, unavailable: input.getAttribute('aria-disabled') }] as const;
  }));
  // Radios without a name are no group: each would keep its own choice.
  if (type === 'radio') for (const input of inputs) if (!input.name) input.name = ensureId(scope, root, 'radio-group');
  const read = () => inputs.filter(input => input.checked).map(input => input.value);
  // They undo a click on a read-only input, so they are told about a choice that no event reports.
  const guards = inputs.map(observeReadonlyChoice); scope.add(() => guards.forEach(guard => guard.destroy()));
  const write = (next: readonly string[]) => { for (const input of inputs) input.checked = next.includes(input.value); guards.forEach(guard => guard.refresh()); };
  if (initial) write(initial);
  let values = read();
  let failed = false;
  const settle = () => {
    if (message !== undefined) setCheckboxGroupValidity(inputs, message());
    // A disabled group is not validated, and the `required` of its radios stays.
    if (failed && inputs.every(input => input.matches(':disabled') || input.validity.valid)) failed = false;
    if (failed) root.setAttribute('aria-invalid', 'true');
    else if (authoredInvalid === null) root.removeAttribute('aria-invalid');
    else root.setAttribute('aria-invalid', authoredInvalid);
  };
  const report = () => {
    const next = read(); settle();
    if (sameValue(next, values)) return;
    values = next; emit(root, { value: type === 'radio' ? values[0] ?? '' : [...values] }); onChange([...values]);
  };
  const availability = () => {
    for (const [input, original] of authored) {
      input.readOnly = original.readOnly || readOnly(root);
      if (input.readOnly) input.setAttribute('aria-disabled', 'true');
      else if (original.unavailable === null) input.removeAttribute('aria-disabled');
      else input.setAttribute('aria-disabled', original.unavailable);
    }
    settle();
  };
  for (const input of inputs) {
    scope.listen(input, 'change', () => { if (!input.readOnly) report(); });
    scope.listen(input, 'invalid', () => { failed = true; root.setAttribute('aria-invalid', 'true'); });
  }
  // The browser has restored the authored choice; a value given by the application replaces it.
  const reset = observeFormReset(root, () => { failed = false; if (initial) write(initial); report(); });
  scope.add(() => reset.destroy());
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(availability); observer.observe(root, { attributes: true, subtree: true, attributeFilter: ['disabled', 'data-hw-readonly', 'aria-readonly'] }); scope.add(() => observer.disconnect()); }
  availability();
  return { get values() { return [...values]; }, setValues(next) { if (!scope.destroyed) { write(next); report(); } }, focus: focusOn(scope, () => getGroupControl(root)), destroy: () => scope.destroy() };
}
