import type { Fixture } from './support';

export default {
  vanilla: '<hr class="hw-divider" data-tone="gold" aria-orientation="vertical">',
  react: ({ Divider }, h) => [h(Divider, { tone: 'gold', orientation: 'vertical' })],
  vue: ({ Divider }, h) => [h(Divider, { tone: 'gold', orientation: 'vertical' })],
  angular: '<hw-divider tone="gold" orientation="vertical" />',
} satisfies Fixture;
