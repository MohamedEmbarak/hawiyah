import type { Fixture } from './support';

export default {
  vanilla: '<nav class="hw-secondary-nav" aria-label="Area" data-variant="mobile"><ul><li><a href="/a" aria-current="page"><span class="hw-icon" data-icon="home-01" aria-hidden="true"></span><span>Home</span></a></li></ul></nav>',
  react: ({ SecondaryNav }, h) => [h(SecondaryNav, { label: 'Area', variant: 'mobile', items: [{ label: 'Home', href: '/a', icon: 'home-01', current: true }] })],
  vue: ({ SecondaryNav }, h) => [h(SecondaryNav, { label: 'Area', variant: 'mobile', items: [{ label: 'Home', href: '/a', icon: 'home-01', current: true }] })],
  angular: `<hw-secondary-nav label="Area" variant="mobile" [items]="[{label: 'Home', href: '/a', icon: 'home-01', current: true}]" />`,
} satisfies Fixture;
