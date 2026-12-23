import { Component, Input } from '@angular/core';
import type { HeadingLevel } from '@hawiyah/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { HwIconComponent } from './icon';
import { HwTexts } from './text';

// The input named title is not a native tooltip on the wrapper element.
@Component({ selector: 'hw-mobile-top-bar', exportAs: 'hwMobileTopBar', standalone: true, imports: [HwIconComponent], host: { '[attr.title]': 'null' }, template: `
  <header class="hw-mobile-top-bar" [attr.data-variant]="variant">
    <div class="hw-mobile-top-bar-leading"><ng-content select="[hwTopBarLeading]">@if (backHref) {<a class="hw-mobile-top-bar-back" [href]="backHref" [attr.aria-label]="texts.need('backLabel', backLabel, 'backHref is set')"><hw-icon name="arrow-left-01" /></a>}</ng-content></div>
    <div class="hw-mobile-top-bar-copy">${headingTemplate('titleLevel', '{{ title }}', ' class="hw-mobile-top-bar-title"')}@if (subtitle) {<p class="hw-mobile-top-bar-subtitle">{{ subtitle }}</p>}</div>
    <div class="hw-mobile-top-bar-actions"><ng-content select="[hwTopBarActions]" /></div>
  </header>` })
export class HwMobileTopBarComponent {
  @Input({ required: true }) title = ''; @Input() subtitle = '';
  @Input() variant: 'main' | 'internal' = 'internal'; @Input() headingLevel: HeadingLevel = 1;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 1); }
  @Input() backHref = '';
  /** Accessible name of the back link. Required when backHref is set. */
  @Input() backLabel = '';
  protected readonly texts = new HwTexts('hw-mobile-top-bar');
}
