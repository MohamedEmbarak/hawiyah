import type { Fixture } from './support';

export default {
  vanilla: '<span class="hw-avatar" data-size="lg" data-variant="square" role="img" aria-label="Rana Cole"><span aria-hidden="true">RC</span></span>',
  react: ({ Avatar }, h) => [h(Avatar, { name: 'Rana Cole', size: 'lg', variant: 'square' })],
  vue: ({ Avatar }, h) => [h(Avatar, { name: 'Rana Cole', size: 'lg', variant: 'square' })],
  angular: '<hw-avatar name="Rana Cole" size="lg" variant="square" />',
} satisfies Fixture;
