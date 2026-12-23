import type { Fixture } from './support';

export default {
  vanilla: `<fieldset class="hw-field hw-range-slider" data-hw="range-slider" aria-invalid="true"><legend class="hw-label">Days</legend><label class="hw-label">From<input class="hw-slider" type="range" value="4" data-hw-lower></label><label class="hw-label">To<input class="hw-slider" type="range" value="9" data-hw-upper></label>
    <output class="hw-range-slider-value">4 to 9</output><p class="hw-error">Choose fewer.</p></fieldset>`,
  react: ({ RangeSlider }, h) => [h(RangeSlider, { label: 'Days', lowerLabel: 'From', upperLabel: 'To', defaultValue: [4, 9], getRangeLabel: '{lower} to {upper}', error: 'Choose fewer.' })],
  vue: ({ RangeSlider }, h) => [h(RangeSlider, { label: 'Days', lowerLabel: 'From', upperLabel: 'To', defaultValue: [4, 9], getRangeLabel: '{lower} to {upper}', error: 'Choose fewer.' })],
  angular: '<hw-range-slider label="Days" lowerLabel="From" upperLabel="To" [value]="[4, 9]" getRangeLabel="{lower} to {upper}" error="Choose fewer." />',
} satisfies Fixture;
