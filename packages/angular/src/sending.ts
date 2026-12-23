// What hw-feedback and hw-rating-feedback do alike: an answer waits, is on its way, has failed, or is thanked for.
// Internal: not exported from public-api.ts.
import { Directive, ElementRef, inject, Input } from '@angular/core';
import type { AfterViewChecked, OnChanges, SimpleChanges } from '@angular/core';
import { announce } from '@hawiyah/core';
import type { FeedbackStatus } from '@hawiyah/core';
import { focusedBeside, prepareAnnouncer } from '@hawiyah/core/internal';
import { injectIsBrowser } from './platform';
import { HwNamedRoot } from './root-name';

const paragraph = `@if (texts.need('successMessage', successMessage); as text) {<p class="hw-feedback-success" tabindex="-1"><hw-icon name="checkmark-circle-02" /> {{ text }}</p>}`;
/** The thanks. The status element is in the page from the first render, so that what comes into it is announced. */
export const sendingThanks = `@if (place === 'focus') {${paragraph}}<div role="status">@if (place === 'status') {${paragraph}}</div>`;
/** The place of the alert is below the button that sends. */
export const sendingAlert = `@if (state === 'error') {@if (texts.need('errorMessage', errorMessage, 'status is "error"'); as text) {<p class="hw-error" role="alert">{{ text }}</p>}}`;

const holdsFocus = (element: Element | null) => !!element && element.contains(focusedBeside(element));

@Directive()
export abstract class HwSendingRoot extends HwNamedRoot implements OnChanges, AfterViewChecked {
  /** Where the answer is that (feedback) reported: the application sets it. Without it the thanks come right after the report. */
  @Input() status?: FeedbackStatus;
  /** What a screen reader hears once when `status` becomes "loading". Required then. */
  @Input() loadingMessage = '';
  /** The thanks, which replace the question and the answer. */
  @Input({required: true}) successMessage = '';
  /** Shown below the button while `status` is "error": the answer stays, and can be sent again. Required then. */
  @Input() errorMessage = '';
  /** What the thanks replace, as a selector. */
  protected abstract readonly parts: string;
  /** Where the thanks stand; nothing while the question and the answer are there. */
  protected place?: 'focus' | 'status';
  private reported = false; private settle?: () => void;
  private readonly browser = injectIsBrowser();
  protected readonly root: HTMLElement = inject(ElementRef).nativeElement;
  protected get state(): FeedbackStatus { return this.status ?? (this.reported ? 'success' : 'idle'); }
  /** For data-status: nothing while the application uses no `status` and nothing has been sent. */
  protected get shownStatus(): FeedbackStatus | null { return this.status ?? (this.reported ? 'success' : null); }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['status']) return;
    if (this.status) { this.reported = false; if (this.browser) prepareAnnouncer(); }
    const message = this.state === 'loading' && this.texts.need('loadingMessage', this.loadingMessage, 'status is "loading"');
    if (message && this.browser) announce(message);
    this.follow();
  }
  /** Call it after (feedback). */
  protected report(): void { if (!this.status) { this.reported = true; this.follow(); } }
  /** Before the render, so that the focus is still found in the question and the answer. A reader who had it there gets it
   * back on the thanks and hears them so; for everybody else the status element says them. */
  private follow(): void {
    const sent = this.state === 'success'; if (sent === !!this.place) return;
    const replaced = () => [...this.root.querySelectorAll<HTMLElement>(this.parts)], thanks = () => this.root.querySelector<HTMLElement>('.hw-feedback-success');
    const returns = !sent && holdsFocus(thanks());
    this.place = sent ? replaced().some(holdsFocus) ? 'focus' : 'status' : undefined;
    this.settle = this.place === 'focus' ? () => thanks()?.focus() : returns ? () => replaced()[0]?.querySelector<HTMLElement>('button, input')?.focus() : undefined;
  }
  ngAfterViewChecked(): void { const { settle } = this; this.settle = undefined; settle?.(); }
}
