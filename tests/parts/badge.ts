import type { Fixture } from './support';

export default {
  vanilla: '<span class="hw-badge" data-tone="success" data-variant="dot">Done</span>',
  react: ({ Badge }, h) => [h(Badge, { tone: 'success', variant: 'dot' }, 'Done')],
  vue: ({ Badge }, h) => [h(Badge, { tone: 'success', variant: 'dot' }, () => 'Done')],
  angular: '<hw-badge tone="success" variant="dot">Done</hw-badge>',
} satisfies Fixture;
