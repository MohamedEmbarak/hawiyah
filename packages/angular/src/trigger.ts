import { booleanAttribute, Directive, ElementRef, inject, Input } from '@angular/core';
import { HwButtonRoot } from './button-root';
import type { HwPopoverComponent } from './popover';

/** What both trigger directives share: the disabled state. A button of the package writes it itself, because it knows whether
 * an unavailable button stays in the tab order. */
@Directive()
export abstract class HwTriggerDirective {
  protected abstract readonly popup: HwPopoverComponent;
  protected readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly button = inject(HwButtonRoot, {self: true, optional: true});
  /** The button's own disabled state, beside the one of the popup; `[attr.disabled]` on it is not supported. */
  @Input({transform: booleanAttribute}) disabled = false;
  constructor() { if (this.button) this.button.popupDisabled = () => this.popup.disabled; }
  ngAfterViewChecked() { if (this.button) return; const disabled = this.popup.disabled || this.disabled; if (this.element.hasAttribute('disabled') !== disabled) { if (disabled) this.element.setAttribute('disabled', ''); else this.element.removeAttribute('disabled'); } }
  ngOnDestroy() { this.popup.dropTrigger(this.element); }
}
