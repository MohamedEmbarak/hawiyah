import { booleanAttribute, ChangeDetectorRef, Component, Directive, ElementRef, EventEmitter, HostListener, inject, Input, Output, ViewChild } from '@angular/core';
import type { SimpleChanges } from '@angular/core';
import { focusClickedTrigger, keepPanelInView, restoreFocus } from '@hawiyah/core/internal';
import { HwButtonDirective } from './button';
import { injectIsBrowser } from './platform';
import { injectId } from './ids';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';
import { HwTriggerDirective } from './trigger';

@Component({selector: 'hw-popover', exportAs: 'hwPopover', standalone: true, template: `<div class="hw-popover" [attr.data-align]="align"><ng-content select="[hwPopoverTrigger]" />@if (!ownTrigger) {<button #trigger class="hw-button" type="button" [attr.data-variant]="triggerVariant" data-size="md" [disabled]="disabled" [attr.aria-expanded]="open" [attr.aria-controls]="panelId" (click)="press()">{{ texts.need('triggerLabel', triggerLabel, 'no hwPopoverTrigger is given') }}</button>}<div #panel class="hw-popover-panel" role="region" [id]="panelId" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [hidden]="!open"><ng-content /></div></div>`})
export class HwPopoverComponent extends HwNamedRoot {
  /** Id of the panel. Named panelId so that no id attribute is left on the wrapper element. */
  @Input() panelId = injectId('hw-popover');
  /** Visible text of the packaged trigger button. Required unless the application's own button has the trigger directive. */
  @Input() triggerLabel = '';
  /** Look of the packaged trigger button. A disclosure trigger is rarely the primary action of a view. */
  @Input() triggerVariant: HwButtonDirective['variant'] = 'secondary';
  /** The edge of the trigger that the panel lines up with. */
  @Input() align: 'start' | 'end' = 'start';
  /** The application's own button, which registers itself; the packaged one is rendered only without it. */
  protected ownTrigger?: HTMLElement;
  /** @internal Called by the trigger directives. */
  useTrigger(trigger: HTMLElement) { this.ownTrigger = trigger; this.changeDetector.markForCheck(); }
  /** @internal A trigger that has already replaced the destroyed one stays. */
  dropTrigger(trigger: HTMLElement) { if (this.ownTrigger !== trigger) return; this.ownTrigger = undefined; this.changeDetector.markForCheck(); }
  protected readonly texts = new HwTexts('hw-popover');
  @Input({transform: booleanAttribute}) disabled = false; @Input({transform: booleanAttribute}) open = false; @Output() readonly openChange = new EventEmitter<boolean>(); @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>; @ViewChild('panel') protected panel?: ElementRef<HTMLElement>;
  protected readonly host: ElementRef<HTMLElement> = inject(ElementRef); protected readonly changeDetector = inject(ChangeDetectorRef);
  protected readonly browser = injectIsBrowser();
  protected get opener(): HTMLElement | undefined { return this.ownTrigger ?? this.trigger?.nativeElement; }
  private placed = ''; private release?: () => void;
  /** Shifts the panel back inside the viewport once it is rendered open; the shift goes when it closes. */
  protected place() { const next = this.open ? this.align : ''; if (!this.browser || next === this.placed) return; this.release?.(); this.placed = next; this.release = next && this.panel ? keepPanelInView(this.panel.nativeElement) : undefined; }
  ngAfterViewChecked() { this.place(); if (this.closedByBinding) { this.closedByBinding = false; if (this.holdsFocus) restoreFocus(this.opener); } }
  ngOnDestroy() { this.release?.(); }
  /** The open state the component itself last produced; a different bound value was written by the application. */
  private settled = false;
  /** True during ngOnChanges when the application, not the reader, opened the popup. */
  protected openedByBinding = false;
  /** True until the render, when the application closed the popup. */
  private closedByBinding = false;
  ngOnChanges(changes: SimpleChanges) {
    this.openedByBinding = Boolean(changes['open']) && this.open && !this.settled; this.closedByBinding = Boolean(changes['open']) && !this.open && this.settled; this.settled = this.open;
    // Closed by `disabled`. The report follows this change detection, in which the application may have shown the state already.
    if (this.disabled && this.open) { this.open = this.settled = false; queueMicrotask(() => this.openChange.emit(false)); }
  }
  toggle() { if (this.open) this.close(); else this.show(); }
  /** @internal The click of the trigger. */
  press() { focusClickedTrigger(this.opener); this.toggle(); }
  /** Moves the focus to the trigger; the panel stays as it is. */
  focus(options?: FocusOptions): void { this.opener?.focus(options); }
  show() { if (this.disabled || this.open) return; this.open = this.settled = true; this.changeDetector.markForCheck(); this.openChange.emit(true); }
  private get holdsFocus() { return Boolean(this.panel?.nativeElement.contains(this.host.nativeElement.ownerDocument.activeElement)); }
  /** Focus that is inside the panel returns to the trigger; `restore` true or false decides it instead. */
  close(restore = this.holdsFocus) { if (!this.open) return; this.open = this.settled = false; this.changeDetector.markForCheck(); if (restore) restoreFocus(this.opener); this.openChange.emit(false); }
  @HostListener('document:pointerdown', ['$event']) protected outside(event: Event) { if (!this.host.nativeElement.contains(event.target as Node)) this.close(false); }
  /** Focus moved to an element outside trigger and panel: the popup closes and focus stays where it went. Focus that goes nowhere closes nothing. */
  @HostListener('focusout', ['$event']) protected left(event: FocusEvent) { const next = event.relatedTarget as Node | null; if (next && !this.host.nativeElement.contains(next)) this.close(false); }
  @HostListener('document:keydown.escape', ['$event']) protected escape(event: Event) { if (this.open && !event.defaultPrevented && this.host.nativeElement.contains(event.target as Node) && !this.nestedOpen(event.target as Element)) { event.preventDefault(); event.stopPropagation(); this.close(true); } }
  /** An open popover or menu between the target and this host takes the Escape first: one level closes per key. */
  private nestedOpen(target: Element) {
    for (let node = target.parentElement?.closest('hw-popover, hw-menu'); node && node !== this.host.nativeElement; node = node.parentElement?.closest('hw-popover, hw-menu')) if (node.querySelector(':scope > div > .hw-popover-panel:not([hidden]), :scope > div > .hw-menu-content:not([hidden])')) return true;
    return false;
  }
}
/** Marks the application's own button, a direct child of hw-popover, as its trigger: it gets aria-expanded, aria-controls
 * and the disabled state, toggles the panel and takes focus back. The packaged button is then not rendered. */
@Directive({selector: 'button[hwPopoverTrigger]', exportAs: 'hwPopoverTrigger', standalone: true, host: {'[attr.aria-expanded]': 'popup.open', '[attr.aria-controls]': 'popup.panelId', '(click)': 'popup.press()'}})
export class HwPopoverTriggerDirective extends HwTriggerDirective {
  protected readonly popup = inject(HwPopoverComponent);
  constructor() { super(); this.popup.useTrigger(this.element); }
}
