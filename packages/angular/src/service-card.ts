import { booleanAttribute, Component, inject, Input } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { HwCardLinkDirective, HwCardState, stopWhile } from './card';
import { headingTemplate } from './heading-template';
import { HwLinkDirective } from './link';
import { HwTexts } from './text';
import type { HwDescriptionItem } from './description-list';

// The input named title is not a native tooltip on the wrapper element.
// The Card anatomy: header with icon, category and title, body, footer with the one action. The icon region and the
// footer are always rendered, without white space, and the stylesheet hides an empty one: projection cannot be detected.
@Component({selector: 'hw-service-card', exportAs: 'hwServiceCard', standalone: true, imports: [HwCardLinkDirective, HwLinkDirective], providers: [HwCardState], host: {'[attr.title]': 'null'}, template: `<article class="hw-card hw-service-card" [class.hw-card-action]="card.links() > 0" [attr.data-variant]="variant || null" [attr.data-disabled]="disabled || null" (click)="guard($event)"><header class="hw-card-header"><div class="hw-icon-background hw-card-icon hw-service-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true"><ng-content select="[hwServiceIcon]" /></div><div>@if (category) {<span class="hw-badge" data-tone="neutral">{{ category }}</span>}${headingTemplate('titleLevel', '{{ title }}', ' class="hw-card-title" [attr.id]="card.titleId"')}</div></header><div class="hw-card-body">@if (description) {<p>{{ description }}</p>}@if (metadata.length) {<dl class="hw-description-list">@for (item of metadata; track $index) {<div><dt>{{ item.term }}</dt><dd>{{ item.description }}</dd></div>}</dl>}<ng-content /></div><footer class="hw-card-footer"><ng-content select="[hwServiceAction]">@if (href) {<a hwLink hwCardLink [attr.href]="href" [attr.target]="target || null" [attr.rel]="rel || null">{{ texts.need('actionLabel', actionLabel, 'href is set and no [hwServiceAction] content is projected') }}</a>}</ng-content></footer></article>`})
export class HwServiceCardComponent implements DoCheck {
  @Input({required: true}) title = '';
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  /** Target of the packaged action link, which is rendered only when this is given and no [hwServiceAction] content is projected. The whole card is its target. */
  @Input() href = ''; @Input() target = ''; @Input() rel = '';
  @Input() description = ''; @Input() category = '';
  /** Service facts, printed as the application wrote them, as one description list. */
  @Input() metadata: readonly HwDescriptionItem[] = [];
  /** The whole text of the action link, which is read with the title. Required when href is given, unless [hwServiceAction] content replaces the link. */
  @Input() actionLabel = '';
  @Input() variant?: 'default' | 'flat' | 'elevated' | 'outlined' | 'ghost' | 'compact' | 'featured';
  @Input({transform: booleanAttribute}) disabled = false;
  protected readonly texts = new HwTexts('hw-service-card');
  protected readonly card = inject(HwCardState, {self: true});
  constructor() { this.card.packaged = true; }
  /** Moves the focus to the packaged link of the card; without it to the card itself. */
  focus(options?: FocusOptions): void { this.card.focus(options); }
  ngDoCheck(): void { this.card.disabled = this.disabled; }
  protected guard(event: Event): void { stopWhile(this.disabled, event); }
}
