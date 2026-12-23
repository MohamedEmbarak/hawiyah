import { Component, Input } from '@angular/core';
import { NgStyle } from '@angular/common';
import type { HeadingLevel } from '@hawiyah/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { HwLayout } from './layout';

// The host cannot be a header element, so the page header keeps its inner header; the stylesheet makes the host a block.
// The input named title is not a native tooltip on the wrapper element. The actions region is always rendered, without
// whitespace, because projection cannot be detected; the stylesheet hides it while it is empty.
@Component({selector: 'hw-page-header', standalone: true, imports: [NgStyle], host: {'[attr.title]': 'null'}, template: `<header class="hw-page-header" [ngStyle]="styles"><ng-content select="[hwBreadcrumb]" /><div class="hw-page-header-main"><div>${headingTemplate('titleLevel', '{{ title }}')}@if (description) {<p>{{ description }}</p>}</div><div class="hw-page-header-actions"><ng-content select="[hwPageHeaderActions]" /></div></div><ng-content /></header>`})
export class HwPageHeaderComponent extends HwLayout {
  @Input({required: true}) title = ''; @Input() description = '';
  /** Heading level of the title, 1 to 6. A page header inside a page that already has its h1 takes 2 or lower. */
  @Input() headingLevel: HeadingLevel = 1;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 1); }
}
