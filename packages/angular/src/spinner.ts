import { Component, ElementRef, Input, inject } from '@angular/core';
import { HwTexts } from './text';
import { hostHasName } from './host-attributes';

/** The host is the spinner, a status that contains its visually hidden name. */
@Component({selector: 'hw-spinner', exportAs: 'hwSpinner', standalone: true, host: {class: 'hw-spinner', role: 'status', '[attr.data-size]': 'size'}, template: `@if (name; as text) {<span class="hw-sr-only">{{ text }}</span>}`})
export class HwSpinnerComponent {
  /** Accessible name. Required unless the host carries aria-label or aria-labelledby, or aria-hidden="true" for a decorative spinner beside visible text. */
  @Input() label = '';
  @Input() size?: 'sm' | 'lg';
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly texts = new HwTexts('hw-spinner');
  protected get name(): string | null { return this.host.getAttribute('aria-hidden') === 'true' || hostHasName(this.host) ? this.label || null : this.texts.need('label', this.label); }
}
