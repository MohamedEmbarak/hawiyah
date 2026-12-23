'use client';
import { useControllable } from './shared.js';
import { ChoiceGroup } from './choice-group.js';
import type { ChoiceGroupProps } from './choice-group.js';

/** `value` is '' while nothing is chosen. The radios are native and share `name`, generated when it is absent. */
export type RadioGroupProps = ChoiceGroupProps & { value?: string; defaultValue?: string; onValueChange?: (value: string) => void };
export function RadioGroup({ value, defaultValue = '', onValueChange, labelHidden = false, orientation = 'vertical', ...rest }: RadioGroupProps) {
  const props = { ...rest, labelHidden, orientation };
  const [current, setCurrent] = useControllable(value, defaultValue, onValueChange);
  return <ChoiceGroup {...props} component="RadioGroup" type="radio" selected={[current]} choose={setCurrent} restore={() => setCurrent(defaultValue)} />;
}
