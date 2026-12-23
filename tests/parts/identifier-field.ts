import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field" data-hw="identifier-field" data-hw-format="national-id" data-hw-invalid-message="10 digits"><label class="hw-label" for="holder">Holder</label><input class="hw-input hw-identifier-field" id="holder" data-size="lg" data-variant="filled" aria-invalid="true" data-hw-identifier-input><p class="hw-error">Enter it.</p></div>',
  react: ({ IdentifierField }, h) => [h(IdentifierField, { label: 'Holder', format: 'national-id', invalidMessage: '10 digits', size: 'lg', variant: 'filled', error: 'Enter it.' })],
  vue: ({ IdentifierField }, h) => [h(IdentifierField, { label: 'Holder', format: 'national-id', invalidMessage: '10 digits', size: 'lg', variant: 'filled', error: 'Enter it.' })],
  angular: '<hw-identifier-field label="Holder" format="national-id" invalidMessage="10 digits" size="lg" variant="filled" error="Enter it." />',
} satisfies Fixture;
