import type { Fixture } from './support';

const items = [{ id: 'a', label: 'Home', href: '/a', icon: 'home-01' as const }, { id: 'b', label: 'Requests', children: [{ id: 'c', label: 'Open', href: '/c', current: true }] }, { id: 'd', label: 'Pay', disabled: true }];

export default {
  apart: { 'hw-navigation-drawer-host': 'the stylesheet finds the drawer inside the host of Angular with it' },
  vanilla: `<dialog class="hw-dialog hw-drawer hw-navigation-drawer" id="links" data-hw="navigation-drawer" data-side="end" aria-labelledby="links-title"><header class="hw-dialog-header"><h2 id="links-title">Menu</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="Close" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
    <div class="hw-dialog-body"><div class="hw-navigation-drawer-user">Sara</div><nav class="hw-navigation-drawer-nav" aria-label="Sections"><ul><li data-hw-value="a"><a class="hw-navigation-drawer-row" href="/a"><span class="hw-icon" data-icon="home-01" aria-hidden="true"></span><span class="hw-navigation-drawer-label">Home</span></a></li><li data-hw-value="b"><details class="hw-navigation-drawer-group" open><summary class="hw-navigation-drawer-row"><span class="hw-navigation-drawer-label">Requests</span></summary><ul><li data-hw-value="c"><a class="hw-navigation-drawer-row" href="/c" aria-current="page"><span class="hw-navigation-drawer-label">Open</span></a></li></ul></details></li>
    <li data-hw-value="d"><span class="hw-navigation-drawer-row" aria-disabled="true"><span class="hw-navigation-drawer-label">Pay</span></span></li></ul></nav></div><footer class="hw-dialog-footer">Sign out</footer></dialog>`,
  react: ({ NavigationDrawer }, h) => [h(NavigationDrawer, { title: 'Menu', navigationLabel: 'Sections', closeLabel: 'Close', side: 'end', defaultOpen: true, items, userContent: 'Sara', footer: 'Sign out' })],
  vue: ({ NavigationDrawer }, h) => [h(NavigationDrawer, { title: 'Menu', navigationLabel: 'Sections', closeLabel: 'Close', side: 'end', defaultOpen: true, items }, { user: () => 'Sara', footer: () => 'Sign out' })],
  angular: '<hw-navigation-drawer title="Menu" navigationLabel="Sections" closeLabel="Close" side="end" open [items]="items"><span hwNavigationDrawerUser>Sara</span><span hwNavigationDrawerFooter>Sign out</span></hw-navigation-drawer>',
  state: { items },
} satisfies Fixture;
