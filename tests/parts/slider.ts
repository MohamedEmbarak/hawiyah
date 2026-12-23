import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field"><label class="hw-label" for="days">Days</label><input class="hw-slider" id="days" type="range" value="4" aria-invalid="true"><output class="hw-slider-value" for="days">4</output><p class="hw-error">Choose fewer.</p></div>',
  react: ({ Slider }, h) => [h(Slider, { label: 'Days', defaultValue: 4, showValue: true, error: 'Choose fewer.' })],
  vue: ({ Slider }, h) => [h(Slider, { label: 'Days', defaultValue: 4, showValue: true, error: 'Choose fewer.' })],
  angular: '<hw-slider label="Days" [value]="4" showValue error="Choose fewer." />',
} satisfies Fixture;
