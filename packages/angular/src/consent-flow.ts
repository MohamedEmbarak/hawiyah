import { afterNextRender, booleanAttribute, Directive, ElementRef, EventEmitter, inject, Input, Output, signal } from '@angular/core';
import type { AfterViewChecked, DoCheck, OnDestroy } from '@angular/core';
import { announce } from '@hawiyah/core';
import type { ConsentStatus, FocusTarget } from '@hawiyah/core';
import { createConsentFocus, getConsentView, hasText, prepareAnnouncer, reserveConsentSpace } from '@hawiyah/core/internal';
import type { ConsentFocus, ConsentView } from '@hawiyah/core/internal';
import { injectHostAttribute } from './host-attributes';
import { HwObservedEmitter, injectIsBrowser } from './platform';
import type { HwTexts } from './text';

export type HwConsentStatus = ConsentStatus;

/** What stands in the place of the question once the choice is saved: the message, and the buttons that take it back and hide it. */
export const consentAnswer = `@if (texts.need('successMessage', successMessage, 'hideLabel is given'); as text) {<p class="hw-cookie-consent-message" tabindex="-1">{{ text }}</p>}<div class="hw-button-group">@if (hasUndoListener()) {@if (texts.needOwn('undoLabel', undoLabel, 'an undone listener is bound'); as text) {<button type="button" class="hw-button" data-variant="secondary" data-size="md" (click)="undo()">{{ text }}</button>}}@if (texts.needOwn('hideLabel', hideLabel, 'successMessage is given'); as text) {<button type="button" class="hw-button" data-variant="secondary" data-size="md" (click)="hide()">{{ text }}</button>}</div>`;
export const consentError = `@if (state === 'error') {@if (texts.need('errorMessage', errorMessage, 'status is "error"'); as text) {<p class="hw-error" role="alert">{{ text }}</p>}}`;
/** The attributes of a button of the question: while the choice is being saved the pressed one says so, and none does anything. */
export function consentChoice(name: string): string { return `[attr.aria-busy]="state === 'loading' && pressed === '${name}' || null" [attr.aria-disabled]="state === 'loading' || null"`; }

/** Saving a choice about cookies, the message after it and the way back, for hw-cookie-consent and hw-cookie-preferences. The
 * host is the region: it has role="region" and is labelled by its heading, unless the application writes an aria-label or
 * aria-labelledby on it. */
@Directive({host: {'[attr.title]': 'null', '[attr.hidden]': "view === 'closed' ? '' : null"}})
export abstract class HwConsentFlow implements DoCheck, AfterViewChecked, OnDestroy {
  @Input({transform: booleanAttribute}) open = true;
  @Output() readonly openChange = new EventEmitter<boolean>();
  /** How far saving the choice has come. Without it the component shows `successMessage` right after the choice; with it,
   * "idle" from the start, the application decides when. */
  @Input() status?: HwConsentStatus;
  /** Said to screen readers while `status` is "loading". Required then. */
  @Input() loadingMessage = '';
  /** Replaces the question after the choice. It should say what was chosen. */
  @Input() successMessage = '';
  /** Shown above the buttons, which work again, while `status` is "error". Required then. */
  @Input() errorMessage = '';
  /** Text of the button that closes the region after the choice. Required with `successMessage`, and read from the component alone. */
  @Input() hideLabel = '';
  /** Text of the button that takes the choice back, so that the question shows again. It is rendered while an (undone) listener
   * is bound, required then, and read from the component alone. */
  @Input() undoLabel = '';
  /** Where the focus goes when the region closes or leaves the page while the focus is in it. */
  @Input() finalFocus?: FocusTarget | ElementRef<HTMLElement>;
  protected readonly hasUndoListener = signal(false);
  /** The reader took the choice back: the application takes back what it stored. */
  @Output() readonly undone: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasUndoListener.set(observed));

  abstract title: string;
  protected abstract readonly titleId: string;
  protected abstract readonly texts: HwTexts;
  /** Settings stay after a choice that gets no message: they may stand on a page. */
  protected readonly stays: boolean = false;
  protected pressed: string | undefined;
  private held: 'idle' | 'success' = 'idle';
  protected get state(): HwConsentStatus { return this.status ?? this.held; }
  // The message may depend on the choice, so it can still be missing when the button is pressed. The label is there before.
  private get answers(): boolean { return hasText(this.successMessage) || hasText(this.hideLabel); }
  /** Whether the message stands in the place of the question. The title stays then, hidden, because it names the region. */
  protected get answered(): boolean { return this.state === 'success' && this.answers; }
  protected get view(): ConsentView { return getConsentView(this.open, this.state, this.answers, this.stays); }

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly role = injectHostAttribute('role'); private readonly labelledby = injectHostAttribute('aria-labelledby');
  private readonly browser = injectIsBrowser();
  private written: string | null = null;
  /** Whether the application names the region itself. */
  protected named = false;
  private wasOpen = true; private wasSaving = false;
  private focus?: ConsentFocus; private release?: () => void;
  constructor() { afterNextRender(() => { this.focus = createConsentFocus(this.host, this.view); this.release = reserveConsentSpace(this.host); if (this.status !== undefined) prepareAnnouncer(); }); }

  ngDoCheck(): void {
    // The reference to the heading is written unless the application named the host; its own value is told apart from the application's.
    const labelledby = this.host.getAttribute('aria-labelledby');
    this.named = !!this.host.getAttribute('aria-label')?.trim() || (!!labelledby?.trim() && labelledby !== this.written);
    this.written = this.named || !this.title ? null : this.titleId;
    this.role.set('region'); this.labelledby.set(this.written);
    // A region that opens again asks again.
    if (this.open !== this.wasOpen) { this.wasOpen = this.open; if (this.open) this.held = 'idle'; }
    const saving = this.state === 'loading';
    if (saving && !this.wasSaving) { const message = this.texts.need('loadingMessage', this.loadingMessage, 'status is "loading"'); if (message && this.browser) announce(message); }
    this.wasSaving = saving;
  }
  ngAfterViewChecked(): void { this.focus?.follow(this.view, this.focusAfter); }
  ngOnDestroy(): void { this.release?.(); this.focus?.leave(this.focusAfter); }
  private get focusAfter(): FocusTarget | undefined { return this.finalFocus instanceof ElementRef ? this.finalFocus.nativeElement : this.finalFocus; }

  protected answer(name: string, report: () => void): void {
    if (this.state === 'loading') return;
    this.focus?.pressed(); this.pressed = name; report();
    if (this.status !== undefined) return;
    if (this.answers) this.held = 'success'; else if (!this.stays) this.close();
  }
  /** The same for a button that is no choice. */
  protected ask(report: () => void): void { if (this.state === 'loading') return; this.focus?.pressed(); report(); }
  /** Runs before (undone) is reported. */
  protected restore(): void {}
  protected undo(): void { this.focus?.pressed(); this.pressed = undefined; this.restore(); this.held = 'idle'; this.undone.emit(); }
  protected hide(): void { this.focus?.pressed(); this.held = 'idle'; this.close(); }
  private close(): void { this.open = false; this.openChange.emit(false); }
}
