/** Every control of the library that takes a label, with the texts and values it needs besides its label, hint and error.
 * What stands around a control comes from one frame in each adapter, so the tests of the frame run over this table:
 * a new control adds one line here and is held to the rules of all of them. */
export interface LabelledControl {
  /** Name of the component in React and Vue. */
  name: string;
  /** Its element in Angular; Radio has none, because Angular offers the group. */
  tag?: string;
  /** What it needs besides its label, under the same names in every adapter. */
  props?: Readonly<Record<string, unknown>>;
  /** A fieldset with a legend in place of a field with a label. One of radio buttons has the role, and its legend names it by an id. */
  group?: true | 'radiogroup';
  /** The label stands inside the control's own `label.hw-choice`, beside the box. */
  choice?: true;
  /** It has a density and a look: `size` and `variant`. */
  look?: true;
  /** It cannot be read-only yet. */
  readOnly?: false;
}

const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }];
const dateTexts = {
  locale: 'en-GB', calendarLabel: 'Choose a date', openLabel: 'Open calendar', closeLabel: 'Close', previousLabel: 'Previous month', nextLabel: 'Next month',
  calendarSystemLabel: 'Calendar', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri', rangeLabel: 'Supported dates', invalidMessage: 'Enter a valid date.', unsupportedMessage: 'Outside the supported dates.',
};

export const labelledControls: readonly LabelledControl[] = [
  { name: 'TextField', tag: 'hw-text-field', look: true },
  { name: 'Textarea', tag: 'hw-textarea', look: true },
  { name: 'Select', tag: 'hw-select', props: { options }, look: true, readOnly: false },
  { name: 'Checkbox', tag: 'hw-checkbox', choice: true },
  { name: 'Switch', tag: 'hw-switch', choice: true },
  { name: 'Radio', props: { name: 'choice', value: 'a' }, choice: true },
  { name: 'FileUpload', tag: 'hw-file-upload', readOnly: false },
  { name: 'PasswordField', tag: 'hw-password-field', props: { showLabel: 'Show password', hideLabel: 'Hide password' }, look: true },
  { name: 'SearchField', tag: 'hw-search-field', props: { clearLabel: 'Clear search', suggestions: ['Alpha', 'Beta'], getResultsMessage: '{count} results' }, look: true },
  { name: 'NumberField', tag: 'hw-number-field', props: { incrementLabel: 'One more', decrementLabel: 'One fewer' }, look: true },
  { name: 'PinInput', tag: 'hw-pin-input' },
  { name: 'IdentifierField', tag: 'hw-identifier-field', props: { format: 'iban', invalidMessage: 'Enter a valid IBAN.' }, look: true },
  { name: 'Combobox', tag: 'hw-combobox', props: { options, emptyMessage: 'No options', requiredMessage: 'Choose an option.', getResultsMessage: '{count} results' }, look: true },
  { name: 'DatePicker', tag: 'hw-date-picker', props: dateTexts, look: true },
  { name: 'TagInput', tag: 'hw-tag-input', props: { getRemoveLabel: 'Remove {label}', requiredMessage: 'Add a tag.' } },
  { name: 'Slider', tag: 'hw-slider' },
  { name: 'FileDropzone', tag: 'hw-file-dropzone', props: { dropLabel: 'Drop files here' } },
  { name: 'MultiSelect', tag: 'hw-multi-select', props: { options, searchLabel: 'Filter', emptyMessage: 'No options', requiredMessage: 'Choose an option.', getResultsMessage: '{count} results' }, group: true },
  { name: 'RadioGroup', tag: 'hw-radio-group', props: { options }, group: true },
  { name: 'CheckboxGroup', tag: 'hw-checkbox-group', props: { options, requiredMessage: 'Choose an option.' }, group: true },
  { name: 'ToggleGroup', tag: 'hw-toggle-group', props: { options, requiredMessage: 'Choose an option.' }, group: 'radiogroup' },
  { name: 'RangeSlider', tag: 'hw-range-slider', props: { lowerLabel: 'From', upperLabel: 'To' }, group: true },
  { name: 'Rating', tag: 'hw-rating', props: { getRatingLabel: '{value} of {max}' }, group: 'radiogroup' },
  { name: 'DateFields', tag: 'hw-date-fields', props: { dayLabel: 'Day', monthLabel: 'Month', yearLabel: 'Year', requiredMessage: 'Enter the date.', incompleteMessage: 'Complete the date.', invalidMessage: 'Enter a valid date.' }, group: true, look: true },
];
