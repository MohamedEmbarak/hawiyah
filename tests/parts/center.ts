import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-center"><p>One</p><p>Two</p></div>',
  react: ({ Center }, h) => [h(Center, {}, h('p', null, 'One'), h('p', null, 'Two'))],
  vue: ({ Center }, h) => [h(Center, {}, () => [h('p', 'One'), h('p', 'Two')])],
  angular: '<hw-center><p>One</p><p>Two</p></hw-center>',
} satisfies Fixture;
