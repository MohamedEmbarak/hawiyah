import type { Fixture } from './support';

export default {
  vanilla: `<fieldset class="hw-field hw-rating" data-hw="rating" data-hw-readonly="true"><legend class="hw-label">Service</legend><label><input type="radio" name="stars" value="1" aria-label="1 of 1" aria-disabled="true"><span aria-hidden="true">★</span></label></fieldset>
    <fieldset class="hw-field hw-rating" data-hw="rating" aria-invalid="true"><legend class="hw-label">Speed</legend><label><input type="radio" name="speed" value="1" aria-label="1 of 1"><span aria-hidden="true">★</span></label><p class="hw-error">Choose a number.</p></fieldset>
    <div class="hw-rating-display" role="img" aria-label="Half of 1"><span class="hw-rating-stars" aria-hidden="true"><span class="hw-rating-star">★<span class="hw-rating-fill" style="--hw-rating-fill: 50%"></span></span></span><span class="hw-rating-score" aria-hidden="true">0.5/1</span></div>`,
  react: ({ Rating, RatingDisplay }, h) => [h(Rating, { label: 'Service', max: 1, readOnly: true, getRatingLabel: '{value} of {max}' }), h(Rating, { label: 'Speed', max: 1, error: 'Choose a number.', getRatingLabel: '{value} of {max}' }), h(RatingDisplay, { value: 0.5, max: 1, getValueLabel: 'Half of 1' })],
  vue: ({ Rating, RatingDisplay }, h) => [h(Rating, { label: 'Service', max: 1, readonly: true, getRatingLabel: '{value} of {max}' }), h(Rating, { label: 'Speed', max: 1, error: 'Choose a number.', getRatingLabel: '{value} of {max}' }), h(RatingDisplay, { value: 0.5, max: 1, getValueLabel: 'Half of 1' })],
  angular: '<hw-rating label="Service" [max]="1" readOnly getRatingLabel="{value} of {max}" /><hw-rating label="Speed" [max]="1" error="Choose a number." getRatingLabel="{value} of {max}" /><hw-rating-display [value]="0.5" [max]="1" getValueLabel="Half of 1" />',
} satisfies Fixture;
