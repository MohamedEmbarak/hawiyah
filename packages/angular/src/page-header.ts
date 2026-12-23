import { Component, ElementRef, inject, Input, ViewChild } from '@angular/core';
import { NgStyle } from '@angular/common';
import type { HeadingLevel } from '@hawiyah/core';
import { getLayoutAttributes, normalizeHeadingLevel } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { injectId } from './ids';
import { HwLayout } from './layout';
import { HwTexts } from './text';

const heading = headingTemplate('titleLevel', '{{ text }}', ' #heading class="hw-page-header-title" [id]="titleId" tabindex="-1"');
/** The head of a page. Projected content: [hwBreadcrumb], [hwPageHeaderMeta] (state and facts between the title and the
 * description), [hwPageHeaderActions] (at the end of the row of the title, the main action first; below 40rem under the
 * description) and the rest after that row (tabs, filters or a search). focus() focuses the title: call it after a change of
 * the route, so that the new page is read from its start. The component never takes the focus by itself.
 *
 * The host cannot be a header element, so the page header keeps its inner header; the stylesheet makes the host a block.
 * The input named title is not a native tooltip on the wrapper element. The regions are always rendered, without
 * whitespace, because projection cannot be detected; the stylesheet hides an empty one. */
@Component({selector: 'hw-page-header', exportAs: 'hwPageHeader', standalone: true, imports: [NgStyle], host: {'[attr.title]': 'null'}, template: `<header class="hw-page-header" [attr.data-narrow-layout]="narrowLayout === 'stack' ? 'stack' : null" [attr.data-hw-query-container]="queryContainer ? '' : null" [ngStyle]="styles"><ng-content select="[hwBreadcrumb]" /><div class="hw-page-header-main"><div>@if (texts.need('title', title); as text) {${heading}}<div class="hw-page-header-meta"><ng-content select="[hwPageHeaderMeta]" /></div>@if (description) {<p>{{ description }}</p>}</div><div class="hw-page-header-actions"><ng-content select="[hwPageHeaderActions]" /></div></div><ng-content /></header>`})
export class HwPageHeaderComponent extends HwLayout {
  @Input({required: true}) title = ''; @Input() description = '';
  /** Heading level of the title, 1 to 6. A page header inside a page that already has its h1 takes 2 or lower. */
  @Input() headingLevel: HeadingLevel = 1;
  /** Below 40rem: "stack" puts the actions below each other, each over the whole width. */
  @Input() narrowLayout: 'wrap' | 'stack' = 'wrap';
  @ViewChild('heading') private heading?: ElementRef<HTMLHeadingElement>;
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly generatedId = injectId('hw-page-header');
  protected readonly texts = new HwTexts('hw-page-header');
  protected get titleId(): string { return `${this.host.getAttribute('id') || this.generatedId}-title`; }
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 1); }
  // The inner header is the container for what stands in it; the host is hidden with it.
  protected override attributes() { return getLayoutAttributes({ hideBelow: this.hideBelow, hideFrom: this.hideFrom }); }
  /** Focuses the title. */
  focus(options?: FocusOptions): void { this.heading?.nativeElement.focus(options); }
}
