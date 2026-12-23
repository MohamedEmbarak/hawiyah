import { Component, ElementRef, EventEmitter, Input, Output, signal, ViewChild } from '@angular/core';
import { bindToastSwipe, prepareToastDismissFocus } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { HwObservedEmitter, observeHost } from './platform';
import { HwTexts } from './text';

export interface HwToastMessage { id: string; title?: string; message: string; tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; urgent?: boolean; dismissible?: boolean; }
@Component({selector: 'hw-toast-region', exportAs: 'hwToastRegion', standalone: true, imports: [HwIconComponent], template: `
  <section #region class="hw-toast-region" tabindex="-1" [attr.data-variant]="variant" [attr.data-position]="position || null" [attr.aria-label]="texts.need('label', label)">
    @for (group of groups; track group) {
      <div [attr.role]="group === 'polite' ? 'status' : 'alert'" [attr.aria-live]="group" [attr.data-hw-live]="group" aria-relevant="additions text">
        @for (toast of group === 'polite' ? polite : urgent; track toast.id) {
          <article #notice class="hw-toast" [attr.data-hw-toast]="toast.id" [attr.data-tone]="toast.tone || 'info'">
            @if (variant === 'banner') {<span class="hw-toast-icon" aria-hidden="true"></span>}
            <div class="hw-toast-content">@if (toast.title) {<strong>{{toast.title}}</strong>}<p>{{toast.message}}</p></div>
            @if (toast.dismissible !== false && hasDismissListener()) {
              <button type="button" class="hw-button hw-toast-dismiss" data-variant="ghost" data-hw-dismiss [attr.aria-label]="texts.call('getDismissLabel', getDismissLabel, [toast], 'a message can be dismissed')" (click)="requestDismiss(toast, notice)"><hw-icon name="cancel-01" size="md" /></button>
            }
          </article>
        }
      </div>
    }
  </section>`})
export class HwToastRegionComponent {
  @Input() variant: 'default' | 'inline' | 'banner' = 'default';
  @Input() position?: 'inline' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
  @Input({required: true}) label = '';
  @Input() messages: readonly HwToastMessage[] = [];
  /** Accessible name of a toast's dismiss button. Required when (dismissed) is handled and a message is dismissible. */
  @Input() getDismissLabel?: string | ((message: HwToastMessage) => string);
  protected readonly texts = new HwTexts('hw-toast-region');
  protected readonly hasDismissListener = signal(false);
  @Output() readonly dismissed: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasDismissListener.set(observed));
  @ViewChild('region') private region?: ElementRef<HTMLElement>;
  protected readonly groups = ['polite', 'assertive'] as const;
  private pending?: () => void;
  protected get polite() { return this.messages.filter(message => !message.urgent); }
  protected get urgent() { return this.messages.filter(message => message.urgent); }
  constructor() {
    observeHost(() => ({ destroy: bindToastSwipe(this.region!.nativeElement, notice => {
      const toast = this.messages.find(message => message.id === notice.dataset['hwToast']); if (toast) this.requestDismiss(toast, notice);
    }) }));
  }
  protected requestDismiss(toast: HwToastMessage, notice: HTMLElement) {
    if (toast.dismissible === false || !this.dismissed.observed) return;
    if (this.region) this.pending = prepareToastDismissFocus(this.region.nativeElement, notice);
    this.dismissed.emit(toast.id);
  }
  ngAfterViewChecked() { this.pending?.(); this.pending = undefined; }
}
