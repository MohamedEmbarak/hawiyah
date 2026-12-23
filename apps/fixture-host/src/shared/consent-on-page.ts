// cookie-consent-top and cookie-consent-banner: the question comes first in a long page, as a band over its whole width or
// fixed over it. The page after it is the application's.
import { Component } from '@angular/core';
import { HwCookieConsentComponent } from '@hawiyah/angular';
import { CookieConsent } from '@hawiyah/react';
import { createCookieConsent } from '@hawiyah/vanilla';
import { CookieConsent as VueCookieConsent } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { consentTexts } from './consent';
import { recorder } from './requests';

/** The page around the question, and the place in which an adapter mounts it. */
function longPage(root: HTMLElement, { t }: FixtureContext): HTMLElement {
  const services = Array.from({ length: 24 }, (_, index) => `<a class="hw-button" data-variant="ghost" data-size="md" href="#service-${index + 1}">${t(`Service ${index + 1}`, `الخدمة ${index + 1}`)}</a>`).join('');
  html(root, `<div></div><div class="hw-container"><h3>${t('Services', 'الخدمات')}</h3><div class="hw-stack">${services}</div><p data-end>${t('End of the page', 'نهاية الصفحة')}</p></div>`);
  return root.firstElementChild as HTMLElement;
}

export const consentOnPage = (variant: 'top' | 'banner'): FixtureCase => ({
  vanilla(root, context) {
    const text = consentTexts(context.t), record = recorder(root), place = longPage(root, context), button = (look: string, label: string, attributes: string) => `<button type="button" class="hw-button" data-variant="${look}" data-size="md" ${attributes}>${label}</button>`;
    html(place, `<section class="hw-cookie-consent" data-variant="${variant}" aria-labelledby="vanilla-${variant}"><h2 id="vanilla-${variant}">${text.title}</h2><p>${text.description}</p><a class="hw-link" href="#policy">${text.policyLabel}</a><div class="hw-button-group">${button('primary', text.acceptLabel, 'data-hw-consent="accepted"')}${button('primary', text.rejectLabel, 'data-hw-consent="rejected"')}${button('secondary', text.preferencesLabel, '')}</div></section>`);
    place.querySelector('button:last-child')!.addEventListener('click', () => record('preferences'));
    const consent = createCookieConsent(place.querySelector<HTMLElement>('.hw-cookie-consent')!, { onConsent: (choice) => record(choice) });
    return () => consent.destroy();
  },
  react(root, context) {
    const { title, description, policyLabel, acceptLabel, rejectLabel, preferencesLabel } = consentTexts(context.t), record = recorder(root);
    return mountReact(longPage(root, context), h(CookieConsent, { variant, title, description, policyLabel, policyHref: '#policy', acceptLabel, rejectLabel, preferencesLabel, onPreferences: () => record('preferences'), onConsent: record }));
  },
  vue(root, context) {
    const { title, description, policyLabel, acceptLabel, rejectLabel, preferencesLabel } = consentTexts(context.t), record = recorder(root);
    return mountVue(longPage(root, context), { render: () => vh(VueCookieConsent, { variant, title, description, policyLabel, policyHref: '#policy', acceptLabel, rejectLabel, preferencesLabel, onPreferences: () => record('preferences'), onConsent: record }) });
  },
  angular(root, context) {
    const text = consentTexts(context.t), record = recorder(root), place = longPage(root, context);
    @Component({
      selector: `fixture-consent-${variant}`,
      standalone: true,
      imports: [HwCookieConsentComponent],
      template: `<hw-cookie-consent [variant]="variant" [title]="text.title" [description]="text.description" [policyLabel]="text.policyLabel" policyHref="#policy" [acceptLabel]="text.acceptLabel" [rejectLabel]="text.rejectLabel" [preferencesLabel]="text.preferencesLabel" (preferencesRequested)="record('preferences')" (consent)="record($event)" />`,
    })
    class FixtureConsentOnPage { variant = variant; text = text; record = record; }
    return mountAngular(place, FixtureConsentOnPage);
  },
});
