import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field"><label class="hw-choice" for="ok"><input class="hw-checkbox" type="checkbox" id="ok" readonly aria-disabled="true" aria-invalid="true">I agree</label><p class="hw-error">Say yes.</p></div>',
  react: ({ Checkbox }, h) => [h(Checkbox, { label: 'I agree', readOnly: true, error: 'Say yes.' })],
  vue: ({ Checkbox }, h) => [h(Checkbox, { label: 'I agree', readonly: true, error: 'Say yes.' })],
  angular: '<hw-checkbox label="I agree" readOnly error="Say yes." />',
} satisfies Fixture;
