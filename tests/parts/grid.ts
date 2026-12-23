import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-grid"><p>One</p><p>Two</p></div>',
  react: ({ Grid }, h) => [h(Grid, {}, h('p', null, 'One'), h('p', null, 'Two'))],
  vue: ({ Grid }, h) => [h(Grid, {}, () => [h('p', 'One'), h('p', 'Two')])],
  angular: '<hw-grid><p>One</p><p>Two</p></hw-grid>',
} satisfies Fixture;
