import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-columns"><p>One</p><p>Two</p></div>',
  react: ({ Columns }, h) => [h(Columns, {}, h('p', null, 'One'), h('p', null, 'Two'))],
  vue: ({ Columns }, h) => [h(Columns, {}, () => [h('p', 'One'), h('p', 'Two')])],
  angular: '<hw-columns><p>One</p><p>Two</p></hw-columns>',
} satisfies Fixture;
