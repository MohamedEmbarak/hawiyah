import type { Fixture } from './support';

const links = [{ label: 'Help', href: '/help' }];
const texts = { mainId: 'main', skipLabel: 'Skip', menuLabel: 'Menu', navigationLabel: 'Main' };

export default {
  vanilla: `<div class="hw-portal-layout"><header class="hw-portal-header" data-hw="portal-header"><a class="hw-skip-link" href="#main">Skip</a><div class="hw-portal-notice">Notice</div><a class="hw-portal-brand" href="/">Portal</a><button class="hw-button hw-portal-menu-toggle" type="button" data-hw-portal-toggle><span class="hw-icon" data-icon="menu-01" aria-hidden="true"></span>Menu</button><nav aria-label="Main" data-hw-portal-navigation><ul><li><a class="hw-link" href="/help">Help</a></li></ul></nav><div class="hw-portal-header-actions">Sign in</div></header>
    <main class="hw-portal-layout-main hw-container" id="main" tabindex="-1">Content</main>
    <footer class="hw-portal-footer"><div class="hw-portal-footer-main"><div class="hw-portal-footer-brand"><div class="hw-portal-footer-brand-marks">Portal</div></div><section class="hw-portal-footer-support" aria-label="Contact"><h2>Contact</h2><div class="hw-portal-footer-support-content">Phone</div></section><div class="hw-portal-footer-extra">More</div></div><div class="hw-portal-footer-bottom"><small>Rights</small><div class="hw-portal-footer-partners">Partners</div></div></footer></div>`,
  react: ({ PortalLayout }, h) => [h(PortalLayout, { ...texts, brand: 'Portal', headerProps: { links, notice: 'Notice', actions: 'Sign in' }, footerProps: { copyright: 'Rights', supportLabel: 'Contact', externalLabel: 'new window', support: 'Phone', partners: 'Partners', children: 'More' } }, 'Content')],
  vue: ({ PortalLayout }, h) => [h(PortalLayout, { ...texts, headerProps: { links }, footerProps: { copyright: 'Rights', supportLabel: 'Contact', externalLabel: 'new window' } }, { brand: () => 'Portal', notice: () => 'Notice', actions: () => 'Sign in', default: () => 'Content', support: () => 'Phone', partners: () => 'Partners', footer: () => 'More' })],
  angular: `<hw-portal-layout mainId="main" skipLabel="Skip" menuLabel="Menu" navigationLabel="Main" [headerProps]="{links}" [footerProps]="{copyright: 'Rights', supportLabel: 'Contact', externalLabel: 'new window'}"><span hwPortalNotice>Notice</span><span hwBrand>Portal</span><span hwPortalActions>Sign in</span>Content
    <span hwFooterBrand>Portal</span><span hwFooterSupport>Phone</span><span hwFooterPartners>Partners</span><span hwPortalFooter>More</span></hw-portal-layout>`,
  state: { links },
} satisfies Fixture;
