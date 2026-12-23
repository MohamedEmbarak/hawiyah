import { booleanAttribute, AfterContentChecked, AfterViewInit, ChangeDetectorRef, Component, Directive, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, PLATFORM_ID, ViewChild, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type { HeadingLevel } from '@hawiyah/core';
import { normalizeHeadingLevel, restoreFocusAfterClose } from '@hawiyah/core/internal';
import { injectId } from './ids';
import { HwTexts } from './text';
import { dialogTemplate } from './dialog-template';
import { forwardedAriaHost } from './host-attributes';

// The input named title is not a native tooltip on the wrapper element. aria-label, aria-labelledby and
// aria-describedby written on the host are inputs: they reach the native dialog and leave the wrapper.
@Component({ selector: 'hw-dialog', standalone: true, host: {...forwardedAriaHost, '[attr.title]': 'null'}, template: dialogTemplate('hwDialogFooter') })
export class HwDialogComponent implements AfterContentChecked, AfterViewInit, OnChanges, OnDestroy {
  @Input({required: true}) title = '';
  /** Replaces the title as the name of the dialog, or names it without reference to the title. */
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  /** Id of the element that describes the dialog, in place of `description`. */
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  @Input() titleId = injectId('hw-dialog-title');
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  /** A paragraph at the start of the body that describes the dialog. */
  @Input() description = '';
  protected get descriptionId(): string { return `${this.titleId}-description`; }
  @Input({transform: booleanAttribute}) open = false;
  /** Accessible name of the header close button. */
  @Input({required: true}) closeLabel = '';
  @Input({transform: booleanAttribute}) closeOnBackdrop = true;
  @Output() readonly openChange = new EventEmitter<boolean>();
  @Output() readonly cancelled = new EventEmitter<void>();
  /** The dialog closed; carries the `returnValue` of the native dialog. */
  @Output() readonly closed = new EventEmitter<string>();
  /** @internal Read by hw-date-picker. */ @ViewChild('dialog') dialog?: ElementRef<HTMLDialogElement>;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly changeDetector = inject(ChangeDetectorRef);
  private trigger: HTMLElement | null = null;
  /** The element that had focus before the dialog opened: the browser returns focus to it. */
  private previous: Element | null = null;
  private ready = false;
  private changed = false;
  private backdropStarted = false;
  protected readonly texts = new HwTexts('hw-dialog');
  ngAfterViewInit(): void { this.ready = true; this.sync(); }
  ngOnChanges(): void { this.changed = true; }
  /** The projected content of the same pass exists by now, so an [autofocus] that is created with the opening takes the first focus. */
  ngAfterContentChecked(): void { if (this.changed) { this.changed = false; this.sync(); } }
  private sync(): void {
    if (!this.ready || !this.browser) return;
    const dialog = this.dialog!.nativeElement;
    if (this.open && !dialog.open) {
      this.resetBackdrop();
      this.trigger = dialog.ownerDocument.activeElement as HTMLElement | null;
      this.previous = this.trigger;
      // The browser keeps the value of an earlier close: Escape would report it again.
      dialog.returnValue = '';
      dialog.showModal();
    } else if (!this.open && dialog.open) { this.resetBackdrop(); dialog.close(); }
  }
  /** Opens the dialog and reports it; focus returns to `trigger`, or to the element that had it, when the dialog closes. */
  show(trigger?: HTMLElement): void { const opened = !this.open; this.open = true; this.sync(); if (trigger) this.trigger = trigger; if (opened) this.openChange.emit(true); }
  close(value = ''): void { this.resetBackdrop(); if (this.browser) this.dialog?.nativeElement.close(value); this.report(); }
  /** Only a dialog that was open until now has news for the application: a close that it bound itself is not reported back. */
  private report(): void { if (!this.open) return; this.open = false; this.openChange.emit(false); this.changeDetector.markForCheck(); }
  /** The native event comes in a later task: a dialog that is open again by then has not closed. */
  protected nativeClosed(): void { if (this.dialog?.nativeElement.open) return; this.resetBackdrop(); this.report(); this.closed.emit(this.dialog?.nativeElement.returnValue ?? ''); this.returnFocus(); this.changeDetector.markForCheck(); }
  private returnFocus(): void { if (this.dialog) restoreFocusAfterClose(this.dialog.nativeElement, this.trigger, this.previous); this.trigger = this.previous = null; }
  protected resetBackdrop(): void { this.backdropStarted = false; }
  protected cancelledBackdrop(): void { this.resetBackdrop(); this.cancelled.emit(); }
  protected backdropStart(event: PointerEvent): void {
    this.resetBackdrop();
    const dialog = this.dialog?.nativeElement;
    if (!dialog || event.defaultPrevented || event.button !== 0 || event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    this.backdropStarted = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
  }
  protected backdrop(event: MouseEvent): void {
    const started = this.backdropStarted; this.resetBackdrop();
    const dialog = this.dialog?.nativeElement;
    if (!dialog || event.defaultPrevented || !started || !this.closeOnBackdrop || event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) this.close();
  }
  ngOnDestroy(): void { if (this.dialog?.nativeElement.open) this.dialog.nativeElement.close(); this.returnFocus(); }
}

// The host is the positioned wrapper; the one focusable element projected into it is marked hwTooltipTrigger.
// The input named align is not the legacy presentational attribute of the wrapper element.
@Component({ selector: 'hw-tooltip', standalone: true, host: {class: 'hw-tooltip-anchor', '[attr.align]': 'null', '(focusin)': 'focusEntered()', '(focusout)': 'focusLeft($event)', '(mouseenter)': 'pointerEntered()', '(mouseleave)': 'pointerLeft()', '(keydown)': 'escape($event)'}, template: `<ng-content /><span class="hw-tooltip" role="tooltip" [id]="tooltipId" [attr.data-placement]="placement" [attr.data-align]="align" [hidden]="!visible">{{ content }}</span>` })
export class HwTooltipComponent implements OnDestroy {
  @Input() placement: 'top' | 'bottom' | 'start' | 'end' = 'top';
  @Input() align: 'start' | 'center' | 'end' = 'start';
  @Input({required: true}) content = '';
  /** Id of the tooltip element. Named tooltipId so that no id attribute is left on the wrapper element. */
  @Input() tooltipId = injectId('hw-tooltip');
  protected visible = false;
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private hovered = false;
  private focused = false;
  private hideTimer?: ReturnType<typeof setTimeout>;
  private show() {
    clearTimeout(this.hideTimer);
    if (this.visible) return;
    this.visible = true;
    const doc = this.host.nativeElement.ownerDocument;
    doc.addEventListener('keydown', this.escape);
    doc.addEventListener('pointerdown', this.outside);
  }
  private hide() {
    clearTimeout(this.hideTimer);
    if (!this.visible) return;
    this.visible = false;
    const doc = this.host.nativeElement.ownerDocument;
    doc.removeEventListener('keydown', this.escape);
    doc.removeEventListener('pointerdown', this.outside);
    this.changeDetector.markForCheck();
  }
  protected pointerEntered() { this.hovered = true; this.show(); }
  protected pointerLeft() {
    this.hovered = false;
    if (!this.focused) this.hideTimer = setTimeout(() => this.hide(), 120);
  }
  protected focusEntered() { this.focused = true; this.show(); }
  protected focusLeft(event: FocusEvent) {
    if (this.host.nativeElement.contains(event.relatedTarget as Node | null)) return;
    this.focused = false;
    if (!this.hovered) this.hide();
  }
  protected readonly escape = (event: KeyboardEvent) => {
    if (!this.visible || event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault(); event.stopPropagation(); this.hide();
  };
  private readonly outside = (event: Event) => { if (!this.host.nativeElement.contains(event.target as Node)) this.hide(); };
  ngOnDestroy() { this.hide(); }
}

/** Marks the one focusable element inside an hw-tooltip that the tooltip describes: a button, a link,
 * or text with tabindex="0". An aria-describedby written on that element is kept, before the tooltip id. */
@Directive({ selector: '[hwTooltipTrigger]', standalone: true, host: {class: 'hw-tooltip-trigger', '[attr.aria-describedby]': 'ids'} })
export class HwTooltipTriggerDirective {
  private readonly tooltip = inject(HwTooltipComponent);
  @Input({alias: 'aria-describedby'}) describedBy: string | null = null;
  protected get ids(): string { return [...new Set(`${this.describedBy ?? ''} ${this.tooltip.tooltipId}`.trim().split(/\s+/))].join(' '); }
}
