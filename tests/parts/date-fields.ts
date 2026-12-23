import type { Fixture } from './support';

const texts = { label: 'Birth', dayLabel: 'Day', monthLabel: 'Month', yearLabel: 'Year', incompleteMessage: 'Not complete', invalidMessage: 'Not a date' };

export default {
  vanilla: `<fieldset class="hw-field hw-date-fields" data-size="sm" data-variant="filled" data-hw="date-fields" data-hw-incomplete-message="Not complete" data-hw-invalid-message="Not a date" aria-invalid="true"><legend class="hw-label">Birth</legend><div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">Day</span><input class="hw-input" data-size="sm" data-variant="filled" data-hw-part="day"></label><label class="hw-date-fields-part" data-part="month"><span class="hw-label">Month</span><input class="hw-input" data-size="sm" data-variant="filled" data-hw-part="month"></label><label class="hw-date-fields-part" data-part="year"><span class="hw-label">Year</span><input class="hw-input" data-size="sm" data-variant="filled" data-hw-part="year"></label></div><p class="hw-error">Enter it.</p></fieldset>`,
  react: ({ DateFields }, h) => [h(DateFields, { ...texts, size: 'sm', variant: 'filled', error: 'Enter it.' })],
  vue: ({ DateFields }, h) => [h(DateFields, { ...texts, size: 'sm', variant: 'filled', error: 'Enter it.' })],
  angular: '<hw-date-fields label="Birth" dayLabel="Day" monthLabel="Month" yearLabel="Year" incompleteMessage="Not complete" invalidMessage="Not a date" size="sm" variant="filled" error="Enter it." />',
} satisfies Fixture;
