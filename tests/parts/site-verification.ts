import type { Fixture } from './support';

const texts = { label: 'Official site', detailsLabel: 'Check', domain: 'portal.example.org', domainLabel: 'Domain', domainDescription: 'Compare it.', httpsLabel: 'HTTPS', httpsDescription: 'Look for it.', registrationHref: 'https://example.org/', registrationLabel: 'Registered', externalLabel: 'new tab' };

export default {
  vanilla: `<aside class="hw-site-verification" aria-label="Official site"><details open><summary><span class="hw-verification-mark">SA</span><span>Official site</span><span class="hw-verification-toggle">Check<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary><div class="hw-verification-content"><div class="hw-verification-checks"><section><span class="hw-icon" data-icon="link-04" aria-hidden="true"></span><div><h2>Domain <bdi>portal.example.org</bdi></h2><p>Compare it.</p></div></section><section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>HTTPS</h2><p>Look for it.</p></div></section></div>
    <p class="hw-verification-registration"><a href="https://example.org/" target="_blank" rel="noopener noreferrer">Registered<span class="hw-sr-only"> new tab</span></a></p></div></details><div class="hw-verification-actions">Actions</div></aside>`,
  react: ({ SiteVerification }, h) => [h(SiteVerification, { ...texts, defaultOpen: true, mark: 'SA', actions: 'Actions' })],
  vue: ({ SiteVerification }, h) => [h(SiteVerification, { ...texts, defaultOpen: true }, { mark: () => 'SA', actions: () => 'Actions' })],
  angular: '<hw-site-verification label="Official site" detailsLabel="Check" domain="portal.example.org" domainLabel="Domain" domainDescription="Compare it." httpsLabel="HTTPS" httpsDescription="Look for it." registrationHref="https://example.org/" registrationLabel="Registered" externalLabel="new tab" open><span hwVerificationMark>SA</span><span hwVerificationActions>Actions</span></hw-site-verification>',
} satisfies Fixture;
