import { booleanAttribute, Directive, ElementRef, Input, inject } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { injectHostAttribute } from './host-attributes';

/** Native button keeps native form, keyboard, disabled and event semantics. A button is type="button" unless a type
 * is written; `type`, `disabled` and `loading` are inputs, so `[attr.type]`, `[attr.disabled]` and `[attr.aria-busy]`
 * bound on the element are not supported. On an anchor no type and no disabled attribute is written. */
@Directive({selector: 'button[hwButton],a[hwButton]', exportAs: 'hwButton', standalone: true, host: {'class': 'hw-button', '[attr.data-variant]': 'variant', '[attr.data-size]': 'size', '[attr.type]': "type ?? (native ? 'button' : null)", '[attr.disabled]': "native && (disabled || loading) ? '' : null"}})
export class HwButtonDirective implements DoCheck {
  @Input() variant: 'primary' | 'default' | 'secondary' | 'outline' | 'outline-white' | 'light' | 'danger' | 'ghost' | 'soft' | 'link' = 'primary';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  /** A loading button is natively disabled and has aria-busy="true"; keep its label and return focus when the operation ends. */
  @Input({transform: booleanAttribute}) loading = false;
  @Input({transform: booleanAttribute}) disabled = false;
  /** A native button is type="button" unless this says otherwise: write type="submit" on the button that submits. */
  @Input() type: string | null = null;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly native = this.host.tagName === 'BUTTON';
  // Not a host binding: an aria-busy the application wrote stays while the button is not loading.
  private readonly busy = injectHostAttribute('aria-busy');
  ngDoCheck(): void { this.busy.set(this.loading ? 'true' : null); }
  /** Moves the focus to the element, as its own method does. */
  focus(options?: FocusOptions): void { this.host.focus(options); }
}
