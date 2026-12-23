import type { Fixture } from './support';

export default {
  vanilla: `<section class="hw-cookie-consent" data-hw="cookie-consent" data-variant="banner" aria-labelledby="consent"><h2 id="consent">Cookies</h2><p>We keep your language.</p><a class="hw-link" href="/policy">Policy</a><div class="hw-button-group">
    <button class="hw-button" type="button" data-variant="primary" data-size="md" data-hw-consent="accepted">Accept</button><button class="hw-button" type="button" data-variant="secondary" data-size="md" data-hw-consent="rejected">Reject</button></div></section>`,
  react: ({ CookieConsent }, h) => [h(CookieConsent, { title: 'Cookies', description: 'We keep your language.', acceptLabel: 'Accept', rejectLabel: 'Reject', policyHref: '/policy', policyLabel: 'Policy', variant: 'banner' })],
  vue: ({ CookieConsent }, h) => [h(CookieConsent, { title: 'Cookies', description: 'We keep your language.', acceptLabel: 'Accept', rejectLabel: 'Reject', policyHref: '/policy', policyLabel: 'Policy', variant: 'banner' })],
  angular: '<hw-cookie-consent title="Cookies" description="We keep your language." acceptLabel="Accept" rejectLabel="Reject" policyHref="/policy" policyLabel="Policy" variant="banner" />',
} satisfies Fixture;
