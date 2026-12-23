import { createChoiceGroup } from './choice-group.js';
import type { ValueController } from './value-controller.js';
import { text, validityMessage } from './dom.js';

/** The name is the authored legend, an authored aria-label or aria-labelledby, or `label` (data-hw-label), written as
 * aria-label. data-hw-readonly="true" on the root makes the group read-only. */
export interface CheckboxGroupOptions {
  label?: string;
  /** Replaces the authored choices, also after a form reset. */
  value?: readonly string[];
  /** At least one checkbox (data-hw-required="true"). No checkbox itself carries `required`. */
  required?: boolean;
  /** Custom validity message of a required group without a choice (data-hw-required-message). Required with `required`. */
  requiredMessage?: string;
  onValueChange?: (value: string[]) => void;
}
export interface CheckboxGroupController extends ValueController<string[]> {
  /** Checks exactly these options without a notification. Values that no checkbox has are ignored. */
  setValue(value: readonly string[]): void;
}
/** `value` holds the checked values in document order. */
export function createCheckboxGroup(root: HTMLElement, options: CheckboxGroupOptions = {}): CheckboxGroupController {
  const message = options.required ?? root.dataset.hwRequired === 'true' ? () => validityMessage('CheckboxGroup', 'requiredMessage', text(root, 'requiredMessage', options.requiredMessage), 'required is set') : undefined;
  const group = createChoiceGroup(root, { component: 'CheckboxGroup', type: 'checkbox', label: options.label, initial: options.value, message, onChange: value => options.onValueChange?.(value) });
  return { get value() { return group.values; }, setValue: value => group.setValues(value), focus: group.focus, destroy: () => group.destroy() };
}
