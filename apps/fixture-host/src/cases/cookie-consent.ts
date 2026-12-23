// cookie-consent: the question about optional cookies in the page, with a link to the policy and a button for the detailed
// choices. A choice closes the region at once.
import { Component } from '@angular/core';
import { HwCookieConsentComponent } from '@hawiyah/angular';
import { CookieConsent } from '@hawiyah/react';
import { createCookieConsent } from '@hawiyah/vanilla';
import { CookieConsent as VueCookieConsent } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase } from '../host';
import { consentTexts } from '../shared/consent';
import { recorder } from '../shared/requests';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = consentTexts(t), record = recorder(root), button = (variant: string, label: string, attributes: string) => `<button type="button" class="hw-button" data-variant="${variant}" data-size="md" ${attributes}>${label}</button>`;
    html(root, `<section class="hw-cookie-consent" aria-labelledby="vanilla-cookies"><h2 id="vanilla-cookies">${text.title}</h2><p>${text.description}</p><a class="hw-link" href="#policy">${text.policyLabel}</a><div class="hw-button-group">${button('primary', text.acceptLabel, 'data-hw-consent="accepted"')}${button('secondary', text.rejectLabel, 'data-hw-consent="rejected"')}${button('ghost', text.preferencesLabel, 'data-preferences')}</div></section>`);
    root.querySelector('[data-preferences]')!.addEventListener('click', () => record('preferences'));
    const consent = createCookieConsent(root.querySelector<HTMLElement>('.hw-cookie-consent')!, { onConsent: (choice) => record(choice), onOpenChange: (open) => record({ open }) });
    return () => consent.destroy();
  },
  react(root, { t }) {
    const { title, description, policyLabel, acceptLabel, rejectLabel, preferencesLabel } = consentTexts(t), record = recorder(root);
    return mountReact(root, h(CookieConsent, { title, description, policyLabel, policyHref: '#policy', acceptLabel, rejectLabel, preferencesLabel, onPreferences: () => record('preferences'), onConsent: record, onOpenChange: (open: boolean) => record({ open }) }));
  },
  vue(root, { t }) {
    const { title, description, policyLabel, acceptLabel, rejectLabel, preferencesLabel } = consentTexts(t), record = recorder(root);
    return mountVue(root, { render: () => vh(VueCookieConsent, { title, description, policyLabel, policyHref: '#policy', acceptLabel, rejectLabel, preferencesLabel, onPreferences: () => record('preferences'), onConsent: record, 'onUpdate:open': (open: boolean) => record({ open }) }) });
  },
  angular(root, { t }) {
    const text = consentTexts(t), record = recorder(root);
    @Component({
      selector: 'fixture-cookie-consent',
      standalone: true,
      imports: [HwCookieConsentComponent],
      template: `<hw-cookie-consent [title]="text.title" [description]="text.description" [policyLabel]="text.policyLabel" policyHref="#policy" [acceptLabel]="text.acceptLabel" [rejectLabel]="text.rejectLabel" [preferencesLabel]="text.preferencesLabel" (preferencesRequested)="record('preferences')" (consent)="record($event)" (openChange)="record({open: $event})" />`,
    })
    class FixtureCookieConsent { text = text; record = record; }
    return mountAngular(root, FixtureCookieConsent);
  },
};

export default fixture;
