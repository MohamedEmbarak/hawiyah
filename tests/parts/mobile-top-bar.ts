import type { Fixture } from './support';

export default {
  vanilla: `<header class="hw-mobile-top-bar" data-variant="main"><div class="hw-mobile-top-bar-leading"><a class="hw-mobile-top-bar-back" href="/requests" aria-label="Back"><span class="hw-icon" data-icon="arrow-left-01" data-directional="true" aria-hidden="true"></span></a></div><div class="hw-mobile-top-bar-copy"><h1 class="hw-mobile-top-bar-title">Request</h1><p class="hw-mobile-top-bar-subtitle">Sent</p></div><div class="hw-mobile-top-bar-actions">Edit</div></header>`,
  react: ({ MobileTopBar }, h) => [h(MobileTopBar, { title: 'Request', subtitle: 'Sent', variant: 'main', backHref: '/requests', backLabel: 'Back', actions: 'Edit' })],
  vue: ({ MobileTopBar }, h) => [h(MobileTopBar, { title: 'Request', subtitle: 'Sent', variant: 'main', backHref: '/requests', backLabel: 'Back' }, { actions: () => 'Edit' })],
  angular: '<hw-mobile-top-bar title="Request" subtitle="Sent" variant="main" backHref="/requests" backLabel="Back"><span hwTopBarActions>Edit</span></hw-mobile-top-bar>',
} satisfies Fixture;
