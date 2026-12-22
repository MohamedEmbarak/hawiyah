import { setOwnValidity } from './own-validity.js';

/** "At least one is checked", a rule HTML has only for radios. While no enabled checkbox is checked, the first
 * enabled one holds `message` as its custom validity, so the browser reports the group there; every other
 * checkbox holds none. An empty message lifts the rule; a custom validity of the application stays. A DOM
 * without constraint validation (server rendering) is left alone. */
export function setCheckboxGroupValidity(inputs: Iterable<HTMLInputElement>, message: string): void {
  const boxes = [...inputs].filter(input => typeof input.setCustomValidity === 'function');
  const enabled = boxes.filter(input => !input.matches(':disabled'));
  // A fieldset around the whole group can be enabled again without a notice to the group. Until then it bars the
  // inputs from validation, so the message can already wait on the one that will be the first.
  const available = enabled.length ? enabled : boxes.filter(input => !input.disabled);
  const first = available.some(input => input.checked) ? undefined : available[0];
  for (const input of boxes) setOwnValidity(input, input === first ? message : '');
}
