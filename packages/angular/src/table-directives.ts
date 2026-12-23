import { booleanAttribute, Directive, ElementRef, inject, Input, Renderer2 } from '@angular/core';
import type { AfterContentChecked, DoCheck } from '@angular/core';
import { checkTableVariant, observeTableArea } from '@hawiyah/core/internal';
import { injectHostAttribute } from './host-attributes';
import { injectId } from './ids';
import { observeHost } from './platform';

/** The scrolling area around a table whose rows the application writes itself: `<div hwTableWrap><table hwTable>…</table></div>`.
 * It is a tab stop, with a role and the caption of the table as its name, only while it hides something at one of its sides. */
@Directive({selector: '[hwTableWrap]', exportAs: 'hwTableWrap', standalone: true, host: {
  class: 'hw-table-wrap', '[attr.data-responsive]': "responsive === 'stack' ? 'stack' : null", '[attr.data-stack-at]': "responsive === 'stack' ? stackAt : null",
  '[attr.data-container]': "container ? null : 'false'", '[attr.data-max-height]': "maxHeight ? 'true' : null", '[style.--hw-table-max-block-size]': 'maxHeight || null',
}})
export class HwTableWrapDirective implements AfterContentChecked {
  /** `stack` shows each row as a block of labels and values while the table is narrower than `stackAt`. The author writes the
   * roles of the rows and a `span.hw-table-cell-label` in each cell. */
  @Input() responsive: 'scroll' | 'stack' = 'scroll';
  /** 40, 48 or 64rem, measured on the table itself. Default `sm`. */
  @Input() stackAt?: 'sm' | 'md' | 'lg';
  /** `false` takes the border and the surface away and lines the text up with the page. */
  @Input({transform: booleanAttribute}) container = true;
  /** A CSS length. The table then scrolls in both directions inside it. */
  @Input() maxHeight = '';
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly captionId = injectId('hw-table');
  private readonly tabindex = injectHostAttribute('tabindex');
  private readonly role = injectHostAttribute('role');
  private readonly labelledby = injectHostAttribute('aria-labelledby');
  /** Until the first measurement it counts as scrolling, so that a table without script stays usable. */
  private scrolls = true;
  constructor() {
    observeHost(host => observeTableArea(host, ({ overflow, scrolls }) => { this.renderer.setAttribute(host, 'data-overflow', overflow); this.scrolls = scrolls; this.name(); }));
  }
  ngAfterContentChecked(): void { this.name(); }
  /** A name that the application has given to the area wins over the caption. */
  private name(): void {
    const caption = Array.from(this.host.querySelector('table')?.children ?? []).find(({ localName }) => localName === 'caption'), given = this.host.getAttribute('aria-labelledby');
    if (caption && !caption.id) this.renderer.setAttribute(caption, 'id', this.captionId);
    const named = Boolean(this.host.getAttribute('aria-label')?.trim() || (given && given !== caption?.id));
    this.tabindex.set(this.scrolls ? '0' : null);
    this.role.set(this.scrolls && (named || caption) ? 'region' : null);
    this.labelledby.set(this.scrolls && !named && caption ? caption.id : null);
  }
}

/** The look of a table whose rows the application writes itself. Its scrolling area is `[hwTableWrap]` around it. */
@Directive({selector: 'table[hwTable]', exportAs: 'hwTable', standalone: true, host: {
  class: 'hw-table', '[attr.role]': "wrap?.responsive === 'stack' ? 'table' : null", '[attr.data-variant]': 'variant', '[attr.data-size]': 'size', '[attr.data-dividers]': 'dividers', '[attr.data-sticky-header]': "stickyHeader ? 'true' : null",
}})
export class HwTableDirective implements DoCheck {
  @Input() variant?: 'default' | 'striped';
  /** `sm` is the compact and `lg` the spacious row of the Platforms Code. */
  @Input() size?: 'sm' | 'md' | 'lg';
  /** The lines between the cells. Default `rows`. */
  @Input() dividers?: 'rows' | 'columns' | 'grid' | 'none';
  /** Keeps the header in view: at the top of the area with `maxHeight`, else at the top of the page while the table fits its width. */
  @Input({transform: booleanAttribute}) stickyHeader = false;
  protected readonly wrap = inject(HwTableWrapDirective, {optional: true});
  ngDoCheck(): void { checkTableVariant('hwTable', this.variant); }
}
