import type { Fixture } from './support';

export default {
  vanilla: '<section class="hw-section" data-tone="muted" aria-label="Contact"><p>One</p></section>',
  react: ({ Section }, h) => [h(Section, { 'data-tone': 'muted', 'aria-label': 'Contact' } as object, h('p', null, 'One'))],
  vue: ({ Section }, h) => [h(Section, { 'data-tone': 'muted', 'aria-label': 'Contact' }, () => h('p', 'One'))],
  angular: '<section hwSection data-tone="muted" aria-label="Contact"><p>One</p></section>',
} satisfies Fixture;
