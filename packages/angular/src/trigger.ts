import { booleanAttribute, Directive, ElementRef, inject, Input } from '@angular/core';
import { HwButtonDirective } from './button';
import type { HwPanelDirective } from './popover';

/** What both trigger directives share: the disabled state, written last because hwButton writes the same attribute. */
@Directive()
export abstract class HwTriggerDirective {
  protected abstract readonly popup: HwPanelDirective;
  protected readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly button = inject(HwButtonDirective, {self: true, optional: true});
  /** The button's own disabled state, beside the one of the popup; `[attr.disabled]` on it is not supported. */
  @Input({transform: booleanAttribute}) disabled = false;
  ngAfterViewChecked() { const disabled = this.popup.disabled || this.disabled || !!this.button?.loading; if (this.element.hasAttribute('disabled') !== disabled) { if (disabled) this.element.setAttribute('disabled', ''); else this.element.removeAttribute('disabled'); } }
  ngOnDestroy() { this.popup.dropTrigger(this.element); }
}

/** Marks the application's own button as the one that opens a dialog, wherever it stands: it gets `aria-haspopup="dialog"`, and
 * the focus comes back to it when the dialog closes. */
@Directive({selector: 'button[hwDialogTrigger]', exportAs: 'hwDialogTrigger', standalone: true, host: {'aria-haspopup': 'dialog', '(click)': 'press($event)'}})
export class HwDialogTriggerDirective {
  /** The dialog, as a template reference: `#part` on hw-dialog, hw-drawer or hw-navigation-drawer, `#part="hwDialogRoot"` or
   * `#part="hwDrawerRoot"` on an authored dialog. */
  @Input({alias: 'hwDialogTrigger', required: true}) dialog!: { show(trigger?: HTMLElement): void };
  protected press(event: Event): void { if (!event.defaultPrevented) this.dialog.show(event.currentTarget as HTMLElement); }
}
