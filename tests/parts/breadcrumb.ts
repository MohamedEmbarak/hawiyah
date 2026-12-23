import type { Fixture } from './support';

/** More pages than a trail shows at once. */
const items = [{ label: 'Home', href: '/', icon: 'home-01' as const }, ...['Services', 'Licences', 'Trade', 'Shops'].map(label => ({ label, href: `/${label}` })), { label: 'Renewal', current: true }];
const trail = { label: 'You are here', expandLabel: 'Show every page', onColor: true, items };

export default {
  vanilla: `<nav class="hw-breadcrumb" data-hw="breadcrumb" aria-label="You are here" data-hw-expand-label="Show every page" data-on-color="true"><ol><li><a href="/"><span class="hw-icon" data-icon="home-01" data-size="sm" aria-hidden="true"></span>Home</a></li>${items.slice(1, -1).map(({ label }) => `<li><a href="/${label}">${label}</a></li>`).join('')}<li><span aria-current="page">Renewal</span></li></ol></nav>`,
  react: ({ Breadcrumb }, h) => [h(Breadcrumb, trail)],
  vue: ({ Breadcrumb }, h) => [h(Breadcrumb, trail)],
  angular: '<hw-breadcrumb label="You are here" expandLabel="Show every page" onColor [items]="items" />',
  state: { items },
} satisfies Fixture;
