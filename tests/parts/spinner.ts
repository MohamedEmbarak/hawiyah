import type { Fixture } from './support';

export default {
  vanilla: '<span class="hw-spinner" role="status" data-size="lg"><span class="hw-sr-only">Loading</span></span>',
  react: ({ Spinner }, h) => [h(Spinner, { label: 'Loading', size: 'lg' })],
  vue: ({ Spinner }, h) => [h(Spinner, { label: 'Loading', size: 'lg' })],
  angular: '<hw-spinner label="Loading" size="lg" />',
} satisfies Fixture;
