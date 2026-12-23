import { Component, Input } from '@angular/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { headingTemplate } from './heading-template';
import { HwTexts } from './text';
import type { HwDescriptionItem } from './description-list';

// The input named title is not a native tooltip on the wrapper element.
// The Card anatomy: header with icon, category and title, body, footer with the one action. The icon region and the
// footer are always rendered, without white space, and the stylesheet hides an empty one: projection cannot be detected.
@Component({selector: 'hw-service-card', exportAs: 'hwServiceCard', standalone: true, host: {'[attr.title]': 'null'}, template: `<article class="hw-card hw-service-card" [attr.data-variant]="variant"><header class="hw-card-header"><div class="hw-service-card-icon" aria-hidden="true"><ng-content select="[hwServiceIcon]" /></div><div>@if (category) {<span class="hw-badge" data-tone="neutral">{{ category }}</span>}${headingTemplate('titleLevel', '{{ title }}')}</div></header><div class="hw-card-body">@if (description) {<p>{{ description }}</p>}@if (metadata.length) {<dl class="hw-description-list">@for (item of metadata; track $index) {<div><dt>{{ item.term }}</dt><dd>{{ item.description }}</dd></div>}</dl>}<ng-content /></div><footer class="hw-card-footer"><ng-content select="[hwServiceAction]">@if (href) {<a class="hw-link" [href]="href">{{ texts.need('actionLabel', actionLabel, 'href is set and no [hwServiceAction] content is projected') }}</a>}</ng-content></footer></article>`})
export class HwServiceCardComponent {
  @Input({required: true}) title = '';
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  /** Target of the packaged action link, which is rendered only when this is given and no [hwServiceAction] content is projected. */
  @Input() href = '';
  @Input() description = ''; @Input() category = '';
  /** Service facts, printed as the application wrote them, as one description list. */
  @Input() metadata: readonly HwDescriptionItem[] = [];
  /** The whole text and accessible name of the action link; nothing is appended to it. Required when href is given, unless [hwServiceAction] content replaces the link. */
  @Input() actionLabel = ''; @Input() variant: 'default' | 'flat' | 'elevated' | 'outlined' | 'ghost' | 'compact' | 'featured' = 'default'; protected readonly texts = new HwTexts('hw-service-card');
}
