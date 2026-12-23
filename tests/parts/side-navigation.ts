import type { Fixture } from './support';

const items = [{ id: 'a', label: 'Home', href: '/a', icon: 'home-01' as const }, { id: 'b', label: 'Requests', children: [{ id: 'c', label: 'Open', href: '/c', current: true }] }, { id: 'd', label: 'Pay', disabled: true }];

export default {
  vanilla: `<nav class="hw-side-navigation hw-navigation-drawer-nav" data-hw="side-navigation" data-sticky="true" aria-label="Sections"><ul><li data-hw-value="a"><a class="hw-navigation-drawer-row" href="/a"><span class="hw-icon" data-icon="home-01" aria-hidden="true"></span><span class="hw-navigation-drawer-label">Home</span></a></li><li data-hw-value="b"><details class="hw-navigation-drawer-group" open><summary class="hw-navigation-drawer-row"><span class="hw-navigation-drawer-label">Requests</span></summary><ul><li data-hw-value="c"><a class="hw-navigation-drawer-row" href="/c" aria-current="page"><span class="hw-navigation-drawer-label">Open</span></a></li></ul></details></li>
    <li data-hw-value="d"><span class="hw-navigation-drawer-row" aria-disabled="true"><span class="hw-navigation-drawer-label">Pay</span></span></li></ul></nav>`,
  react: ({ SideNavigation }, h) => [h(SideNavigation, { label: 'Sections', sticky: true, items })],
  vue: ({ SideNavigation }, h) => [h(SideNavigation, { label: 'Sections', sticky: true, items })],
  angular: '<nav hwSideNavigation label="Sections" sticky [items]="items"></nav>',
  state: { items },
} satisfies Fixture;
