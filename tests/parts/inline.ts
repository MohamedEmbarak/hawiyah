import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-inline"><p>One</p><p>Two</p></div>',
  react: ({ Inline }, h) => [h(Inline, {}, h('p', null, 'One'), h('p', null, 'Two'))],
  vue: ({ Inline }, h) => [h(Inline, {}, () => [h('p', 'One'), h('p', 'Two')])],
  angular: '<hw-inline><p>One</p><p>Two</p></hw-inline>',
} satisfies Fixture;
