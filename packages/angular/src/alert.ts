import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { HwIconComponent } from './icon';
import { HwObservedEmitter } from './platform';
import { HwTexts } from './text';

// The host is the alert. title is an input, not a native tooltip, and is removed from the host. role stays an input, so
// that a static role="status" and [role] both reach the binding; [attr.role] and [attr.data-variant] on hw-alert are not supported.
@Component({selector: 'hw-alert', exportAs: 'hwAlert', standalone: true, imports: [HwIconComponent], host: {class: 'hw-alert', '[attr.title]': 'null', '[attr.data-tone]': 'tone', '[attr.data-variant]': 'variant', '[attr.role]': "role ?? (tone === 'danger' ? 'alert' : 'status')"}, template: `<div class="hw-alert-content">@if (title) {<strong>{{ title }}</strong>}<ng-content /></div>@if (hasDismissListener()) {<button type="button" class="hw-button hw-alert-dismiss" data-variant="ghost" data-size="md" [attr.aria-label]="texts.need('closeLabel', closeLabel, 'a dismissed listener is bound')" (click)="dismissed.emit()"><hw-icon name="cancel-01" size="md" /></button>}`})
export class HwAlertComponent {
  @Input() tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger' = 'info';
  @Input() variant?: 'default' | 'outline' | 'minimal';
  @Input() title = '';
  /** Without it a danger alert is role="alert" and every other tone role="status". */
  @Input() role?: 'alert' | 'status' | 'region' | 'group';
  /** Accessible name of the dismiss button, which is rendered while a (dismissed) listener is bound. */
  @Input() closeLabel = '';
  protected readonly hasDismissListener = signal(false);
  /** The alert does not remove itself: the application removes it and places focus. */
  @Output() readonly dismissed: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasDismissListener.set(observed));
  protected readonly texts = new HwTexts('hw-alert');
}
