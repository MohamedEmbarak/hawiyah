import { afterNextRender, booleanAttribute, Component, ElementRef, inject, Injector, Input } from '@angular/core';
import type { AfterContentChecked, OnChanges } from '@angular/core';
import { checkIndicatorLabel, getIndicatorText, hasText } from '@hawiyah/core/internal';

declare const ngDevMode: unknown;

/** A count or a dot on the corner of the element inside it, or alone in a line of text. The host is the wrapper. It is no live
 * region: the application says once and in words what is new. */
@Component({
  selector: 'hw-indicator', exportAs: 'hwIndicator', standalone: true,
  host: { class: 'hw-indicator', '[attr.data-inline]': "alone ? '' : null", '[attr.data-placement]': 'alone ? null : placement', '[attr.data-anchor]': 'alone ? null : anchor || null' },
  template: `<ng-content />@if (text) {<span class="hw-indicator-mark hw-badge" [attr.data-tone]="tone" data-size="sm" [attr.aria-hidden]="alone && !words ? null : 'true'">{{ text }}</span>} @else if (text === '') {<span class="hw-indicator-mark" data-dot [attr.data-tone]="tone" aria-hidden="true"></span>}@if (words) {<span class="hw-sr-only">{{ words }}</span>}`,
})
export class HwIndicatorComponent implements OnChanges, AfterContentChecked {
  /** The number to show. Zero shows nothing. */
  @Input() count?: number | null;
  /** The highest number that is written out. Above it the mark says 99+. */
  @Input() max = 99;
  @Input({ transform: booleanAttribute }) showZero = false;
  /** A word in place of the number, or the number in other digits. */
  @Input() content?: string | null;
  /** A dot in place of the number. Its meaning in words is label. */
  @Input({ transform: booleanAttribute }) dot = false;
  @Input() tone: 'danger' | 'primary' | 'neutral' | 'success' | 'warning' | 'info' = 'danger';
  /** The corner of the element that it stands on. */
  @Input() placement: 'top-end' | 'top-start' | 'bottom-end' | 'bottom-start' = 'top-end';
  /** circle moves it from the corner of the box onto the edge of a round element, such as an avatar. */
  @Input() anchor?: 'square' | 'circle';
  /** The meaning in words, read in place of the mark. On a button or a link leave it out and put the words into the name of the
   * control. */
  @Input() label = '';
  protected alone = true;
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected get text(): string | undefined { return getIndicatorText(this); }
  protected get words(): string { return this.text !== undefined && hasText(this.label) ? this.label : ''; }
  ngOnChanges(): void {
    if (this.text !== '' || this.words || (typeof ngDevMode !== 'undefined' && ngDevMode === false)) return;
    afterNextRender(() => { if (this.text === '' && !this.words) checkIndicatorLabel('hw-indicator', this.host); }, { injector: this.injector });
  }
  /** The element of the application stands before the mark. It is in place before the bindings of the host are checked. */
  ngAfterContentChecked(): void {
    const first = Array.from(this.host.childNodes).find(node => node.nodeType === 1 || (node.nodeType === 3 && !!node.textContent?.trim()));
    this.alone = !first || (first.nodeType === 1 && (first as Element).classList.contains('hw-indicator-mark'));
  }
}
