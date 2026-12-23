import type { Fixture } from './support';

const links = [{ label: 'Help', href: '/help' }, { label: 'Services', href: '/services', groups: [{ label: 'Requests', links: [{ label: 'New', href: '/new', current: true }] }] }];
const texts = { mainId: 'main', skipLabel: 'Skip', menuLabel: 'Menu', navigationLabel: 'Main' };

export default {
  apart: { 'data-branch-href': 'React and Vue find the open branch by it' },
  vanilla: `<header class="hw-portal-header" data-hw="portal-header"><a class="hw-skip-link" href="#main">Skip</a><div class="hw-portal-notice">Notice</div><a class="hw-portal-brand" href="/">Portal</a><button class="hw-button hw-portal-menu-toggle" type="button" data-hw-portal-toggle><span class="hw-icon" data-icon="menu-01" aria-hidden="true"></span>Menu</button><nav aria-label="Main" data-hw-portal-navigation><ul><li><a class="hw-link" href="/help">Help</a></li>
    <li><details class="hw-portal-branch" data-hw-portal-branch data-current="true"><summary>Services</summary><div class="hw-portal-branch-panel"><a class="hw-link hw-portal-branch-overview" href="/services">Services</a><section class="hw-portal-branch-group"><h2>Requests</h2><ul><li><a class="hw-link" href="/new" aria-current="page">New</a></li></ul></section></div></details></li></ul></nav><div class="hw-portal-header-actions">Actions</div></header>`,
  react: ({ PortalHeader }, h) => [h(PortalHeader, { ...texts, brand: 'Portal', notice: 'Notice', actions: 'Actions', links })],
  vue: ({ PortalHeader }, h) => [h(PortalHeader, { ...texts, links }, { brand: () => 'Portal', notice: () => 'Notice', actions: () => 'Actions' })],
  angular: '<hw-portal-header mainId="main" skipLabel="Skip" menuLabel="Menu" navigationLabel="Main" [links]="links"><span hwPortalNotice>Notice</span><span hwBrand>Portal</span>Actions</hw-portal-header>',
  state: { links },
} satisfies Fixture;
