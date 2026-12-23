import { Component, Directive, EventEmitter, inject, Input, Output } from '@angular/core';
import type { SimpleChanges } from '@angular/core';
import { createTypeahead, getNextEnabledIndex, isDisabled, isTypeaheadKey, restoreFocus } from '@hawiyah/core/internal';
import { HwTexts } from './text';
import { HwPopoverComponent } from './popover';
import { HwTriggerDirective } from './trigger';

/** `value` is what (action) reports; an item with `href` is a link that also navigates. */
export interface HwMenuItem { value: string; label: string; disabled?: boolean; href?: string; }
@Component({selector: 'hw-menu', exportAs: 'hwMenu', standalone: true, template: `<div class="hw-menu" [attr.data-align]="align"><ng-content select="[hwMenuTrigger]" />@if (!ownTrigger) {<button #trigger type="button" class="hw-button" [attr.data-variant]="triggerVariant" aria-haspopup="menu" [disabled]="disabled" [attr.aria-expanded]="open" [attr.aria-controls]="panelId" (click)="press()" (keydown)="triggerKey($event)">{{ texts.need('triggerLabel', triggerLabel, 'no hwMenuTrigger is given') }}</button>}<div #panel class="hw-menu-content" role="menu" [id]="panelId" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [hidden]="!open" (keydown)="keydown($event)">@for (item of items; track item.value; let index = $index) {@if (item.href) {<a class="hw-menu-item" role="menuitem" [attr.href]="item.disabled ? null : item.href" [attr.aria-disabled]="item.disabled || null" [tabIndex]="index === active ? 0 : -1" (focus)="active = index" (click)="choose(item, $event)">{{ item.label }}</a>} @else {<button type="button" role="menuitem" class="hw-menu-item" [disabled]="item.disabled" [tabIndex]="index === active ? 0 : -1" (focus)="active = index" (click)="choose(item, $event)">{{ item.label }}</button>}}</div></div>`})
export class HwMenuComponent extends HwPopoverComponent {
  @Input() items: readonly HwMenuItem[] = []; @Output() readonly action = new EventEmitter<string>(); protected active = -1;
  protected override readonly texts = new HwTexts('hw-menu');
  private readonly typeahead = createTypeahead();
  private pendingFocus = false;
  /** Opened by the application: the first enabled item is the active one, and takes focus after the render unless the menu started open. */
  override ngOnChanges(changes: SimpleChanges) {
    super.ngOnChanges(changes); if (!this.open) this.typeahead.reset();
    if (this.openedByBinding && this.open) { this.active = getNextEnabledIndex(-1, 'Home', this.items, 'ltr', 'vertical'); this.pendingFocus = this.browser && !changes['open']!.firstChange; }
  }
  override ngAfterViewChecked() { super.ngAfterViewChecked(); if (!this.pendingFocus) return; this.pendingFocus = false; if (this.open) this.panel?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]')[this.active]?.focus(); }
  override ngOnDestroy() { super.ngOnDestroy(); this.typeahead.reset(); }
  override close(restore?: boolean) { this.typeahead.reset(); super.close(restore); }
  override show() { if (this.disabled) return; super.show(); this.active = getNextEnabledIndex(-1, 'Home', this.items, 'ltr', 'vertical'); this.focusActive(); }
  private focusActive() { this.changeDetector.detectChanges(); this.place(); this.panel?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]')[this.active]?.focus(); }
  /** @internal Called by the trigger directive. */ triggerKey(event: KeyboardEvent) { if (!isDisabled(event.currentTarget as Element) && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) { event.preventDefault(); this.show(); if (event.key === 'ArrowUp') { this.active = getNextEnabledIndex(-1, 'End', this.items, 'ltr', 'vertical'); this.focusActive(); } } }
  protected keydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) { event.preventDefault(); this.active = getNextEnabledIndex(this.active, event.key, this.items, 'ltr', 'vertical'); this.focusActive(); }
    else if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); this.close(true); }
    else if (event.key === 'Tab') this.close(false);
    // A link item is activated by Space as a button item is; Enter activates both natively.
    else if (event.key === ' ' && (event.target as Element).matches('a[role="menuitem"]')) { event.preventDefault(); (event.target as HTMLElement).click(); }
    else if (!event.isComposing && isTypeaheadKey(event)) { const next = this.typeahead.next(event.key, this.items.map(item => item.label), this.active, index => Boolean(this.items[index]?.disabled)); if (next >= 0) { event.preventDefault(); this.active = next; this.focusActive(); } }
  }
  /** A disabled link item does not navigate; an enabled one reports its value, closes the menu and then navigates natively.
   * The trigger takes focus before the action, so a dialog the action opens returns focus to it; an action that moves focus elsewhere wins. */
  protected choose(item: HwMenuItem, event?: Event) { if (this.disabled || item.disabled) { event?.preventDefault(); return; } restoreFocus(this.opener); this.action.emit(item.value); this.close(); }
}
/** The same for hw-menu: also aria-haspopup, and ArrowDown and ArrowUp open the menu. */
@Directive({selector: 'button[hwMenuTrigger]', exportAs: 'hwMenuTrigger', standalone: true, host: {'aria-haspopup': 'menu', '[attr.aria-expanded]': 'popup.open', '[attr.aria-controls]': 'popup.panelId', '(click)': 'popup.press()', '(keydown)': 'popup.triggerKey($event)'}})
export class HwMenuTriggerDirective extends HwTriggerDirective {
  protected readonly popup = inject(HwMenuComponent);
  constructor() { super(); this.popup.useTrigger(this.element); }
}
