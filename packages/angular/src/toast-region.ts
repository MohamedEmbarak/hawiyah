import { afterEveryRender, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import type { ToastAction, ToastMessage } from '@hawiyah/core';
import { getToastDuration, getToastIcon, observeToastRegion } from '@hawiyah/core/internal';
import type { ToastRegionObserver } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { HwObservedEmitter, observeHost } from './platform';
import { HwSpinnerComponent } from './spinner';
import { HwTexts } from './text';

export type HwToastAction = ToastAction;
export type HwToastMessage = ToastMessage;
@Component({selector: 'hw-toast-region', exportAs: 'hwToastRegion', standalone: true, imports: [HwIconComponent, HwSpinnerComponent], template: `
  <section class="hw-toast-region" tabindex="-1" [attr.data-variant]="variant || null" [attr.data-position]="position || null" [attr.aria-label]="texts.need('label', label)" [attr.aria-keyshortcuts]="shortcut || null">
    @for (group of groups; track group) {
      <div [attr.role]="group === 'polite' ? 'status' : 'alert'" [attr.aria-live]="group" [attr.data-hw-live]="group" aria-atomic="false" aria-relevant="additions text">
        @for (toast of group === 'polite' ? polite : urgent; track toast.id) {
          <article class="hw-toast" [attr.data-hw-toast]="toast.id" [attr.data-tone]="toast.tone || 'info'">
            @if (toast.loading) {<hw-spinner class="hw-toast-icon" aria-hidden="true" />} @else if (iconOf(toast); as icon) {<hw-icon class="hw-toast-icon" [name]="icon" />}
            <div class="hw-toast-content" [attr.id]="actionOf(toast) ? contentId(toast) : null" aria-atomic="true">@if (texts.own('getToneLabel', getToneLabel, [toast.tone || 'info']); as word) {<span class="hw-sr-only">{{word}} </span>}@if (toast.title) {<strong>{{toast.title}}</strong>}<p>{{toast.message}}</p></div>
            @if (actionOf(toast); as action) {
              <div class="hw-toast-actions">@if (action.href != null) {<a class="hw-link" [attr.href]="action.href" data-hw-toast-action [attr.aria-describedby]="contentId(toast)">{{action.label}}</a>} @else {<button type="button" class="hw-button" data-variant="outline" data-size="sm" data-hw-toast-action [attr.aria-describedby]="contentId(toast)" (click)="requestAction(toast, $event)">{{action.label}}</button>}</div>
            }
            @if (toast.dismissible !== false && hasDismissListener()) {
              <button type="button" class="hw-button hw-toast-dismiss" data-variant="ghost" data-size="md" data-hw-dismiss [attr.aria-label]="texts.call('getDismissLabel', getDismissLabel, [toast], 'a message can be dismissed')" (click)="requestDismiss(toast, $event)"><hw-icon name="cancel-01" size="md" /></button>
            }
          </article>
        }
      </div>
    }
  </section>`})
export class HwToastRegionComponent {
  @Input() variant?: 'default' | 'inline' | 'banner';
  /** Where the messages stand in the window: `top-end` without it. `inline` leaves them in the flow of the page, as the variant `inline` does. A page with a header that stays at the top sets `--hw-toast-header-offset`. */
  @Input() position?: 'inline' | 'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end';
  @Input({required: true}) label = '';
  @Input() messages: readonly HwToastMessage[] = [];
  /** Accessible name of a toast's dismiss button. Required when (dismissed) is handled and a message is dismissible. */
  @Input() getDismissLabel?: string | ((message: HwToastMessage) => string);
  /** A word for the tone, such as "Error:", which a screen reader hears before the message. Give it when the titles and messages do not say it
   * themselves. */
  @Input() getToneLabel?: (tone: NonNullable<HwToastMessage['tone']>) => string;
  /** Milliseconds after which a message leaves by itself, 5000 or more. A message can have a time of its own. Without one it stays, and so does
   * every message that is urgent, that has the tone `danger` or an action, or that cannot be dismissed. The time stops while the reader is
   * at the messages or away from the page. */
  @Input() duration?: number;
  /** Keys that move the focus to the messages, and back from there, in the format of `aria-keyshortcuts`: "F8", "Alt+T". They work while a message
   * is shown. Escape leads back as well. Tell people the keys, for example in the label: "Notifications, F8". */
  @Input() shortcut?: string;
  protected readonly texts = new HwTexts('hw-toast-region');
  protected readonly hasDismissListener = signal(false);
  @Output() readonly dismissed: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasDismissListener.set(observed));
  /** The time of a message is over. Without a listener for it (dismissed) hears of it. */
  @Output() readonly expired = new EventEmitter<string>();
  protected readonly hasActionListener = signal(false);
  /** The action of a message was pressed. An action without `href` is a button that is rendered while a listener is bound. When the application
   * takes the message away in response, the focus goes on to the next one. */
  @Output() readonly action: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasActionListener.set(observed));
  protected readonly groups = ['assertive', 'polite'] as const;
  private readonly id = injectId('hw-toast-region');
  /** What stays while a modal dialog is in front of the region. */
  private readonly held = signal<readonly HwToastMessage[] | null>(null);
  private observer?: ToastRegionObserver<HwToastMessage>;
  constructor() {
    observeHost(host => this.observer = observeToastRegion<HwToastMessage>(host.querySelector<HTMLElement>('.hw-toast-region')!, {
      getDuration: id => { const message = this.messages.find(item => item.id === id); return message && (this.dismissed.observed || this.expired.observed) ? getToastDuration(message, this.duration) : null; },
      onExpire: id => (this.expired.observed ? this.expired : this.dismissed).emit(id),
      onHold: messages => this.held.set(messages),
      getShortcut: () => this.shortcut,
    }));
    // Every render: the application may take a message away only after its server has answered.
    afterEveryRender(() => this.observer?.sync(this.messages));
  }
  protected readonly iconOf = getToastIcon;
  protected get polite() { return (this.held() ?? this.messages).filter(message => !message.urgent); }
  protected get urgent() { return (this.held() ?? this.messages).filter(message => message.urgent); }
  protected actionOf({ action }: HwToastMessage): HwToastAction | null { return action && (action.href != null || this.hasActionListener()) ? action : null; }
  /** Two messages can have the same action, so each action is described by its message. */
  protected contentId(toast: HwToastMessage): string { return `${this.id}-${encodeURIComponent(toast.id)}`; }
  protected requestAction(toast: HwToastMessage, event: Event) {
    this.observer?.prepareFocus(event.currentTarget as HTMLElement);
    this.action.emit(toast.id);
  }
  protected requestDismiss(toast: HwToastMessage, event: Event) {
    if (toast.dismissible === false || !this.dismissed.observed) return;
    this.observer?.prepareFocus(event.currentTarget as HTMLElement);
    this.dismissed.emit(toast.id);
  }
}
