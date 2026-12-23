import { Component, Input, TemplateRef } from '@angular/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { NgTemplateOutlet } from '@angular/common';
import { headingTemplate } from './heading-template';
import { HwNamedRoot } from './root-name';
import { HwTexts } from './text';
import { itemOutlet } from './item-template';

/** `dateLabel` is the visible date and `dateTime` its machine-readable value; `id` keys the item. */
export interface HwTimelineItem { id: string; title: string; description?: string; dateTime?: string; dateLabel?: string; status?: 'complete' | 'current' | 'upcoming' }
const title = '{{ item.title }}@if (stateText(item.status); as words) {<span class="hw-sr-only" data-hw-timeline-status> {{ words }}</span>}';
/** Named by an aria-label or aria-labelledby written on the host, else by `label`. A dateTime without dateLabel shows no date. */
@Component({selector: 'hw-timeline', exportAs: 'hwTimeline', standalone: true, imports: [NgTemplateOutlet], template: `<ol class="hw-timeline" role="list" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">@for (item of items; track item.id; let index = $index) {<li class="hw-timeline-item" [attr.data-state]="item.status || null" [attr.aria-current]="item.status === 'current' ? 'step' : null">${headingTemplate('titleLevel', title)}@if (item.dateLabel) {<time [attr.datetime]="item.dateTime || null">{{ item.dateLabel }}</time>}@if (item.description) {<p>{{ item.description }}</p>}@if (itemTemplate) {${itemOutlet}}</li>}</ol>`})
export class HwTimelineComponent extends HwNamedRoot {
  protected readonly texts = new HwTexts('hw-timeline'); @Input() items: readonly HwTimelineItem[] = [];
  /** Displays further content of each item after its description. */
  @Input() itemTemplate?: TemplateRef<{$implicit: HwTimelineItem; index: number}>;
  /** Level of the item titles, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  /** State text of a complete item and of an upcoming item, for readers who do not see the marker. */
  @Input() completeLabel = ''; @Input() upcomingLabel = '';
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  /** The current item is exposed by aria-current; the other two states by their text. */
  protected stateText(status: HwTimelineItem['status']): string | null { return status === 'complete' ? this.texts.need('completeLabel', this.completeLabel) : status === 'upcoming' ? this.texts.need('upcomingLabel', this.upcomingLabel) : null; }
}
