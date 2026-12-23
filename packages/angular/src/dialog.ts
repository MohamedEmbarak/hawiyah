import { booleanAttribute, AfterContentChecked, AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, PLATFORM_ID, ViewChild, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type { HeadingLevel } from '@hawiyah/core';
import { normalizeHeadingLevel, restoreFocusAfterClose } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { HW_TEXT_OWNER, HwTexts } from './text';
import { dialogTemplate } from './dialog-template';
import { forwardedAriaHost } from './host-attributes';

// The input named title is not a native tooltip on the wrapper element. aria-label, aria-labelledby and
// aria-describedby written on the host are inputs: they reach the native dialog and leave the wrapper.
@Component({ selector: 'hw-dialog', exportAs: 'hwDialog', standalone: true, imports: [HwIconComponent], host: {...forwardedAriaHost, '[attr.title]': 'null'}, template: dialogTemplate('hwDialogFooter') })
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
  @Input() closeLabel = '';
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
  protected readonly texts = new HwTexts(inject(HW_TEXT_OWNER, { optional: true }) ?? 'hw-dialog');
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
