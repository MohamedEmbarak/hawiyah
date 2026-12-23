import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-spacer" aria-hidden="true"></div>',
  react: ({ Spacer }, h) => [h(Spacer, { 'aria-hidden': true })],
  vue: ({ Spacer }, h) => [h(Spacer, { 'aria-hidden': 'true' })],
  angular: '<hw-spacer />',
} satisfies Fixture;
