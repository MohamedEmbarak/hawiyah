import { createChoiceGroup } from './choice-group.js';
import type { ValueController } from './value-controller.js';

/** The name is the authored legend, an authored aria-label or aria-labelledby, or `label` (data-hw-label), written as
 * aria-label. data-hw-readonly="true" on the root makes the group read-only. */
export interface RadioGroupOptions {
  label?: string;
  /** Replaces the authored choice, also after a form reset. '' chooses nothing. */
  value?: string;
  onValueChange?: (value: string) => void;
}
export interface RadioGroupController extends ValueController<string> {
  /** Chooses an option without a notification; '' clears the group, and so does a value that no radio has. */
  setValue(value: string): void;
}
/** `value` is '' while nothing is chosen. */
export function createRadioGroup(root: HTMLElement, options: RadioGroupOptions = {}): RadioGroupController {
  const group = createChoiceGroup(root, { component: 'RadioGroup', type: 'radio', label: options.label, initial: options.value === undefined ? undefined : [options.value], onChange: ([value = '']) => options.onValueChange?.(value) });
  return { get value() { return group.values[0] ?? ''; }, setValue: value => group.setValues([value]), focus: group.focus, destroy: () => group.destroy() };
}
