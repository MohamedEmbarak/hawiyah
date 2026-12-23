import type { Fixture } from './support';

const content = { description: 'About it', copyright: 'Rights', supportLabel: 'Contact', legalLinksLabel: 'Legal', externalLabel: 'new tab', groups: [{ title: 'Help', links: [{ label: 'Guide', href: 'https://example.org/', external: true }] }], legalLinks: [{ label: 'Terms', href: '/terms' }] };

export default {
  vanilla: `<footer class="hw-portal-footer"><div class="hw-portal-footer-main"><div class="hw-portal-footer-brand"><div class="hw-portal-footer-brand-marks">Portal</div><p>About it</p></div><nav class="hw-portal-footer-group" aria-label="Help"><h2>Help</h2><ul class="hw-portal-footer-links"><li><a class="hw-link" href="https://example.org/" target="_blank" rel="noopener noreferrer">Guide<span class="hw-icon hw-portal-footer-external" data-icon="link-square-02" data-size="sm" aria-hidden="true"></span><span class="hw-sr-only"> new tab</span></a></li></ul></nav>
    <section class="hw-portal-footer-support" aria-label="Contact"><h2>Contact</h2><div class="hw-portal-footer-support-content">Phone</div></section><div class="hw-portal-footer-extra">More</div></div><div class="hw-portal-footer-bottom"><small>Rights</small><nav class="hw-portal-footer-legal" aria-label="Legal"><ul class="hw-portal-footer-links"><li><a class="hw-link" href="/terms">Terms</a></li></ul></nav><div class="hw-portal-footer-partners">Partners</div></div></footer>`,
  react: ({ PortalFooter }, h) => [h(PortalFooter, { ...content, brand: 'Portal', support: 'Phone', partners: 'Partners' }, 'More')],
  vue: ({ PortalFooter }, h) => [h(PortalFooter, content, { brand: () => 'Portal', support: () => 'Phone', partners: () => 'Partners', default: () => 'More' })],
  angular: '<hw-portal-footer description="About it" copyright="Rights" supportLabel="Contact" legalLinksLabel="Legal" externalLabel="new tab" [groups]="content.groups" [legalLinks]="content.legalLinks"><span hwFooterBrand>Portal</span><span hwFooterSupport>Phone</span>More<span hwFooterPartners>Partners</span></hw-portal-footer>',
  state: { content },
} satisfies Fixture;
