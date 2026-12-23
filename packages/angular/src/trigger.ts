import { booleanAttribute, Directive, ElementRef, inject, Input } from '@angular/core';
import { HwButtonDirective } from './button';
import type { HwPopoverComponent } from './popover';

/** What both trigger directives share: the disabled state, written last because hwButton writes the same attribute. */
@Directive()
export abstract class HwTriggerDirective {
  protected abstract readonly popup: HwPopoverComponent;
  protected readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly button = inject(HwButtonDirective, {self: true, optional: true});
  /** The button's own disabled state, beside the one of the popup; `[attr.disabled]` on it is not supported. */
  @Input({transform: booleanAttribute}) disabled = false;
  ngAfterViewChecked() { const disabled = this.popup.disabled || this.disabled || !!this.button?.loading; if (this.element.hasAttribute('disabled') !== disabled) { if (disabled) this.element.setAttribute('disabled', ''); else this.element.removeAttribute('disabled'); } }
  ngOnDestroy() { this.popup.dropTrigger(this.element); }
}
