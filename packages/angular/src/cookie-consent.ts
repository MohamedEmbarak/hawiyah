import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { ConsentChoice, HeadingLevel } from '@hawiyah/core';
import { consentAnswer, consentChoice, consentError, HwConsentFlow } from './consent-flow';
import { headingTemplate } from './heading-template';
import { injectId } from './ids';
import { HwObservedEmitter } from './platform';
import { HwTexts } from './text';

export type HwConsentChoice = ConsentChoice;
export type { HwConsentStatus } from './consent-flow';
/** The host is the consent region: it carries role="region", is labelled by its heading and is hidden while closed. An
 * aria-label or aria-labelledby the application writes on the host replaces the reference to the heading. A choice is reported
 * and nothing is persisted; then the region closes, or it shows `successMessage` until the reader hides it or takes the choice back. */
@Component({selector: 'hw-cookie-consent', exportAs: 'hwCookieConsent', standalone: true, host: {class: 'hw-cookie-consent', '[attr.data-variant]': 'variant'}, template: `@if (texts.need('title', title); as text) {${headingTemplate('titleLevel', '{{ text }}', ` [id]="titleId" [attr.hidden]="answered ? '' : null"`)}}@if (answered) {${consentAnswer}} @else {<p>{{ texts.need('description', description) }}</p>@if (policyHref) {<a class="hw-link" [href]="policyHref">{{ texts.need('policyLabel', policyLabel, 'policyHref is set') }}</a>}<ng-content />${consentError}<div class="hw-button-group"><button type="button" class="hw-button" [attr.data-variant]="choiceVariant" data-size="md" ${consentChoice('accepted')} (click)="choose('accepted')">{{ texts.need('acceptLabel', acceptLabel) }}</button><button type="button" class="hw-button" [attr.data-variant]="choiceVariant" data-size="md" ${consentChoice('rejected')} (click)="choose('rejected')">{{ texts.need('rejectLabel', rejectLabel) }}</button>@if (hasPreferencesListener()) {<button type="button" class="hw-button" [attr.data-variant]="choiceVariant === 'primary' ? 'secondary' : 'ghost'" data-size="md" [attr.aria-disabled]="state === 'loading' || null" (click)="askPreferences()">{{ texts.need('preferencesLabel', preferencesLabel, 'a preferencesRequested listener is bound') }}</button>}</div>}`})
export class HwCookieConsentComponent extends HwConsentFlow {
  protected readonly texts = new HwTexts('hw-cookie-consent');
  /** Heading and accessible name of the region. */
  @Input({required: true}) title = ''; @Input({required: true}) description = ''; @Input({required: true}) acceptLabel = ''; @Input({required: true}) rejectLabel = '';
  /** Text of the preferences button, which is rendered while a (preferencesRequested) listener is bound. */
  @Input() preferencesLabel = '';
  /** A policy link is rendered when policyHref is set, and then needs policyLabel. */
  @Input() policyHref = ''; @Input() policyLabel = '';
  /** The look of both choices, which never differ. The preferences button is quieter, so that it does not look like a third answer. */
  @Input() choiceVariant: 'primary' | 'secondary' = 'primary';
  /** `top`: a band over the whole width at the top of the page, which covers nothing. `banner`: fixed at the bottom of the window. */
  @Input() variant?: 'top' | 'banner';
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  protected readonly hasPreferencesListener = signal(false);
  @Output() readonly consent = new EventEmitter<HwConsentChoice>();
  /** The reader asked for the detailed choices. */
  @Output() readonly preferencesRequested: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasPreferencesListener.set(observed));
  protected readonly titleId = injectId('hw-cookie-consent') + '-title';
  protected choose(choice: HwConsentChoice): void { this.answer(choice, () => this.consent.emit(choice)); }
  protected askPreferences(): void { this.ask(() => this.preferencesRequested.emit()); }
}
