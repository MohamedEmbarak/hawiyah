import { toggleOption } from '@hawiyah/core';
import { text, useControllable } from './shared.js';
import { ChoiceGroup } from './choice-group.js';
import type { ChoiceGroupProps } from './choice-group.js';

/** `value` holds the checked values, which onValueChange reports in option order. `required` means at least one;
 * `requiredMessage` is then the custom validity message of a group without a choice. */
export type CheckboxGroupProps = ChoiceGroupProps & { value?: readonly string[]; defaultValue?: readonly string[]; onValueChange?: (value: string[]) => void } & ({ required?: false; requiredMessage?: string } | { required?: boolean; requiredMessage: string });
export function CheckboxGroup({ value, defaultValue = [], onValueChange, labelHidden = false, orientation = 'vertical', requiredMessage, ...rest }: CheckboxGroupProps) {
  const props = { ...rest, labelHidden, orientation };
  const [selected, setSelected] = useControllable<readonly string[]>(value, defaultValue, next => onValueChange?.([...next]));
  // A missing message still blocks submission.
  return <ChoiceGroup {...props} component="CheckboxGroup" type="checkbox" selected={selected} choose={(option, checked) => setSelected(toggleOption(props.options, selected, option, checked))} restore={() => setSelected(defaultValue)}
    message={required => required ? text('CheckboxGroup', 'requiredMessage', requiredMessage, 'required is set') ?? ' ' : ''} />;
}
