import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-stack"><p>One</p><p>Two</p></div>',
  react: ({ Stack }, h) => [h(Stack, {}, h('p', null, 'One'), h('p', null, 'Two'))],
  vue: ({ Stack }, h) => [h(Stack, {}, () => [h('p', 'One'), h('p', 'Two')])],
  angular: '<hw-stack><p>One</p><p>Two</p></hw-stack>',
} satisfies Fixture;
