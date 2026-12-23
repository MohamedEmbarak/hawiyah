import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-button-group" role="group" aria-label="Actions" data-variant="attached" data-orientation="vertical"></div>',
  react: ({ ButtonGroup }, h) => [h(ButtonGroup, { label: 'Actions', variant: 'attached', orientation: 'vertical' })],
  vue: ({ ButtonGroup }, h) => [h(ButtonGroup, { label: 'Actions', variant: 'attached', orientation: 'vertical' })],
  angular: '<hw-button-group label="Actions" variant="attached" orientation="vertical" />',
} satisfies Fixture;
