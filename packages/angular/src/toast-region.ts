import { afterEveryRender, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import type { ToastMessage } from '@hawiyah/core';
import { getToastDuration, observeToastRegion } from '@hawiyah/core/internal';
import type { ToastRegionObserver } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { HwObservedEmitter, observeHost } from './platform';
import { HwTexts } from './text';

export type HwToastMessage = ToastMessage;
@Component({selector: 'hw-toast-region', standalone: true, imports: [HwIconComponent], template: `
  <section class="hw-toast-region" tabindex="-1" [attr.data-variant]="variant" [attr.data-position]="position || null" [attr.aria-label]="texts.need('label', label)">
    @for (group of groups; track group) {
      <div [attr.role]="group === 'polite' ? 'status' : 'alert'" [attr.aria-live]="group" [attr.data-hw-live]="group" aria-atomic="false" aria-relevant="additions text">
        @for (toast of group === 'polite' ? polite : urgent; track toast.id) {
          <article class="hw-toast" [attr.data-hw-toast]="toast.id" [attr.data-tone]="toast.tone || 'info'">
            @if (variant === 'banner') {<span class="hw-toast-icon" aria-hidden="true"></span>}
            <div class="hw-toast-content" aria-atomic="true">@if (toast.title) {<strong>{{toast.title}}</strong>}<p>{{toast.message}}</p></div>
            @if (toast.dismissible !== false && hasDismissListener()) {
              <button type="button" class="hw-button hw-toast-dismiss" data-variant="ghost" data-hw-dismiss [attr.aria-label]="texts.call('getDismissLabel', getDismissLabel, [toast], 'a message can be dismissed')" (click)="requestDismiss(toast, $event)"><hw-icon name="cancel-01" size="md" /></button>
            }
          </article>
        }
      </div>
    }
  </section>`})
export class HwToastRegionComponent {
  @Input() variant: 'default' | 'inline' | 'banner' = 'default';
  /** Where the messages stand in the window: `top-end` without it. `inline` leaves them in the flow of the page, as the variant `inline` does. A page with a header that stays at the top sets `--hw-toast-header-offset`. */
  @Input() position?: 'inline' | 'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end';
  @Input({required: true}) label = '';
  @Input() messages: readonly HwToastMessage[] = [];
  /** Accessible name of a toast's dismiss button. Required when (dismissed) is handled and a message is dismissible. */
  @Input() getDismissLabel?: string | ((message: HwToastMessage) => string);
  /** Milliseconds after which a message leaves by itself, 5000 or more. A message can have a time of its own. Without one it stays, and so does
   * every message that is urgent, that has the tone `danger` or that cannot be dismissed. The time stops while the reader is at the messages
   * or away from the page. */
  @Input() duration?: number;
  protected readonly texts = new HwTexts('hw-toast-region');
  protected readonly hasDismissListener = signal(false);
  @Output() readonly dismissed: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasDismissListener.set(observed));
  /** The time of a message is over. Without a listener for it (dismissed) hears of it. */
  @Output() readonly expired = new EventEmitter<string>();
  protected readonly groups = ['assertive', 'polite'] as const;
  private observer?: ToastRegionObserver;
  constructor() {
    observeHost(host => this.observer = observeToastRegion(host.querySelector<HTMLElement>('.hw-toast-region')!, {
      getDuration: id => { const message = this.messages.find(item => item.id === id); return message && (this.dismissed.observed || this.expired.observed) ? getToastDuration(message, this.duration) : null; },
      onExpire: id => (this.expired.observed ? this.expired : this.dismissed).emit(id),
    }));
    // Every render: the application may take a message away only after its server has answered.
    afterEveryRender(() => this.observer?.sync());
  }
  protected get polite() { return this.messages.filter(message => !message.urgent); }
  protected get urgent() { return this.messages.filter(message => message.urgent); }
  protected requestDismiss(toast: HwToastMessage, event: Event) {
    if (toast.dismissible === false || !this.dismissed.observed) return;
    this.observer?.prepareFocus(event.currentTarget as HTMLElement);
    this.dismissed.emit(toast.id);
  }
}
