import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field"><label class="hw-choice" for="ok"><input class="hw-switch" type="checkbox" role="switch" id="ok" readonly aria-disabled="true" aria-invalid="true">I agree</label><p class="hw-error">Say yes.</p></div>',
  react: ({ Switch }, h) => [h(Switch, { label: 'I agree', readOnly: true, error: 'Say yes.' })],
  vue: ({ Switch }, h) => [h(Switch, { label: 'I agree', readonly: true, error: 'Say yes.' })],
  angular: '<hw-switch label="I agree" readOnly error="Say yes." />',
} satisfies Fixture;
