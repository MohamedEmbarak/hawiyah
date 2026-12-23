import type { Fixture } from './support';

export default {
  vanilla: '<span class="hw-icon" data-icon="arrow-left-01" data-directional="true" data-size="sm" aria-hidden="true"></span>',
  react: ({ Icon }, h) => [h(Icon, { name: 'arrow-left-01', size: 'sm' })],
  vue: ({ Icon }, h) => [h(Icon, { name: 'arrow-left-01', size: 'sm' })],
  angular: '<hw-icon name="arrow-left-01" size="sm" />',
} satisfies Fixture;
