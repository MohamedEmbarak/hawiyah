import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field"><label class="hw-label" for="name">Name</label><input class="hw-input" id="name" data-size="lg" data-variant="filled" aria-invalid="true"><p class="hw-error">Enter a name.</p></div>',
  react: ({ TextField }, h) => [h(TextField, { label: 'Name', size: 'lg', variant: 'filled', error: 'Enter a name.' })],
  vue: ({ TextField }, h) => [h(TextField, { label: 'Name', size: 'lg', variant: 'filled', error: 'Enter a name.' })],
  angular: '<hw-text-field label="Name" size="lg" variant="filled" error="Enter a name." />',
} satisfies Fixture;
