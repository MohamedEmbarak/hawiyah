/** The classes of the elements that stand for several controls and answer one question. A list of errors names such an element
 * once, whatever is wrong in it. `hw-fieldset` is not one of them: it holds several questions, so a Fieldset with an error is
 * an entry of its own, and so are the fields in it. */
export const groupClasses = [
  'hw-radio-group', 'hw-checkbox-group', 'hw-toggle-group', 'hw-multi-select', 'hw-range-slider', 'hw-rating', 'hw-date-fields',
  'hw-calendar', 'hw-range-calendar', 'hw-date-range-picker', 'hw-date-time-picker', 'hw-time-picker', 'hw-choice-card-group', 'hw-chip-group',
] as const;
