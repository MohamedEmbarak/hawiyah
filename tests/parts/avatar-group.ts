import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-avatar-group" role="group" aria-label="Team"><span class="hw-avatar" role="img" aria-label="Rana Cole"><span aria-hidden="true">RC</span></span><span class="hw-avatar" role="img" aria-label="1 more">+1</span></div>',
  react: ({ AvatarGroup }, h) => [h(AvatarGroup, { label: 'Team', max: 1, getOverflowLabel: '{count} more', items: [{ name: 'Rana Cole' }, { name: 'Sami Haddad' }] })],
  vue: ({ AvatarGroup }, h) => [h(AvatarGroup, { label: 'Team', max: 1, getOverflowLabel: '{count} more', items: [{ name: 'Rana Cole' }, { name: 'Sami Haddad' }] })],
  angular: '<hw-avatar-group label="Team" [max]="1" getOverflowLabel="{count} more" [items]="items" />',
  state: { items: [{ name: 'Rana Cole' }, { name: 'Sami Haddad' }] },
} satisfies Fixture;
