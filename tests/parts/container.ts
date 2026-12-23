import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-container" data-variant="fluid"><p>One</p><p>Two</p></div>',
  react: ({ Container }, h) => [h(Container, { 'data-variant': 'fluid' } as object, h('p', null, 'One'), h('p', null, 'Two'))],
  vue: ({ Container }, h) => [h(Container, { 'data-variant': 'fluid' } as object, () => [h('p', 'One'), h('p', 'Two')])],
  angular: '<hw-container data-variant="fluid"><p>One</p><p>Two</p></hw-container>',
} satisfies Fixture;
