import { ChangeDetectorRef, Component, Directive, ElementRef, Input, OnDestroy, inject } from '@angular/core';
import { injectId } from './ids';

// The host is the positioned wrapper; the one focusable element projected into it is marked hwTooltipTrigger.
// The input named align is not the legacy presentational attribute of the wrapper element.
@Component({ selector: 'hw-tooltip', exportAs: 'hwTooltip', standalone: true, host: {class: 'hw-tooltip-anchor', '[attr.align]': 'null', '(focusin)': 'focusEntered()', '(focusout)': 'focusLeft($event)', '(mouseenter)': 'pointerEntered()', '(mouseleave)': 'pointerLeft()', '(keydown)': 'escape($event)'}, template: `<ng-content /><span class="hw-tooltip" role="tooltip" [id]="tooltipId" [attr.data-placement]="placement" [attr.data-align]="align" [hidden]="!visible">{{ content }}</span>` })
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
@Directive({ selector: '[hwTooltipTrigger]', exportAs: 'hwTooltipTrigger', standalone: true, host: {class: 'hw-tooltip-trigger', '[attr.aria-describedby]': 'ids'} })
export class HwTooltipTriggerDirective {
  private readonly tooltip = inject(HwTooltipComponent);
  @Input({alias: 'aria-describedby'}) describedBy: string | null = null;
  protected get ids(): string { return [...new Set(`${this.describedBy ?? ''} ${this.tooltip.tooltipId}`.trim().split(/\s+/))].join(' '); }
}
