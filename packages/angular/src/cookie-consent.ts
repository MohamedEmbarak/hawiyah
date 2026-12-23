import { booleanAttribute, Component, ElementRef, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { ConsentChoice, HeadingLevel } from '@hawiyah/core';
import { headingTemplate } from './heading-template';
import { injectHostAttribute } from './host-attributes';
import { injectId } from './ids';
import { HwObservedEmitter } from './platform';
import { HwTexts } from './text';

export type HwConsentChoice = ConsentChoice;
/** The host is the consent region: it carries role="region", is labelled by its heading and is hidden while closed. An
 * aria-label or aria-labelledby the application writes on the host replaces the reference to the heading. Nothing is persisted. */
@Component({selector: 'hw-cookie-consent', exportAs: 'hwCookieConsent', standalone: true, host: {class: 'hw-cookie-consent', '[attr.title]': 'null', '[attr.hidden]': "open ? null : ''", '[attr.data-variant]': 'variant'}, template: `@if (texts.need('title', title); as text) {${headingTemplate('titleLevel', '{{ text }}', ' [id]="titleId"')}}<p>{{ texts.need('description', description) }}</p>@if (policyHref) {<a class="hw-link" [href]="policyHref">{{ texts.need('policyLabel', policyLabel, 'policyHref is set') }}</a>}<ng-content /><div class="hw-button-group"><button type="button" class="hw-button" data-variant="primary" data-size="md" (click)="choose('accepted')">{{ texts.need('acceptLabel', acceptLabel) }}</button><button type="button" class="hw-button" data-variant="secondary" data-size="md" (click)="choose('rejected')">{{ texts.need('rejectLabel', rejectLabel) }}</button>@if (hasPreferencesListener()) {<button type="button" class="hw-button" data-variant="ghost" data-size="md" (click)="preferencesRequested.emit()">{{ texts.need('preferencesLabel', preferencesLabel, 'a preferencesRequested listener is bound') }}</button>}</div>`})
export class HwCookieConsentComponent implements DoCheck {
  protected readonly texts = new HwTexts('hw-cookie-consent');
  /** Heading and accessible name of the region. */
  @Input({required: true}) title = ''; @Input({required: true}) description = ''; @Input({required: true}) acceptLabel = ''; @Input({required: true}) rejectLabel = '';
  /** Text of the preferences button, which is rendered while a (preferencesRequested) listener is bound. */
  @Input() preferencesLabel = '';
  /** A policy link is rendered when policyHref is set, and then needs policyLabel. */
  @Input() policyHref = ''; @Input() policyLabel = '';
  /** The fixed banner at the block end of the viewport. */
  @Input() variant?: 'banner';
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  protected readonly hasPreferencesListener = signal(false);
  @Input({transform: booleanAttribute}) open = true;
  @Output() readonly openChange = new EventEmitter<boolean>();
  @Output() readonly consent = new EventEmitter<HwConsentChoice>();
  /** The reader asked for the detailed choices. */
  @Output() readonly preferencesRequested: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasPreferencesListener.set(observed));
  protected readonly titleId = injectId('hw-cookie-consent') + '-title';
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly role = injectHostAttribute('role'); private readonly labelledby = injectHostAttribute('aria-labelledby');
  private written: string | null = null;
  // The reference to the heading is written unless the application named the host; its own value is told apart from the application's.
  ngDoCheck(): void {
    const labelledby = this.host.getAttribute('aria-labelledby');
    const named = !!this.host.getAttribute('aria-label')?.trim() || (!!labelledby?.trim() && labelledby !== this.written);
    this.written = named || !this.title ? null : this.titleId;
    this.role.set('region'); this.labelledby.set(this.written);
  }
  protected choose(choice: HwConsentChoice): void { this.consent.emit(choice); this.open = false; this.openChange.emit(false); }
}
