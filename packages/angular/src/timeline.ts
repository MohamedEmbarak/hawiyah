import { Component, Input, TemplateRef } from '@angular/core';
import { normalizeHeadingLevel, toneHasMeaning } from '@hawiyah/core/internal';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { NgTemplateOutlet } from '@angular/common';
import { HwBadgeComponent } from './badge';
import { headingTemplate } from './heading-template';
import { HwIconComponent } from './icon';
import { HwNamedRoot } from './root-name';
import { HwTexts } from './text';
import { itemOutlet } from './item-template';

/** `dateLabel` is the visible date and `dateTime` its machine-readable value; `id` keys the item. */
export interface HwTimelineItem {
  id: string; title: string; description?: string; dateTime?: string; dateLabel?: string; status?: 'complete' | 'current' | 'upcoming';
  /** An icon in the marker. When one item has an icon, the marker of every item is a circle, with a dot where there is no icon. */
  icon?: IconName;
  /** The colour of the marker. Without it the status decides. A tone other than neutral and primary needs a statusLabel. */
  tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  /** The state of this item in words, in place of completeLabel or upcomingLabel. With a tone it is a badge after the title, and
   * otherwise visually hidden. */
  statusLabel?: string;
  /** The person or the office. It stands before the date; bylineTemplate takes more than a text. */
  byline?: string;
}
const title = '<ng-container [ngTemplateOutlet]="title" [ngTemplateOutletContext]="{$implicit: item}" />';
/** Named by an aria-label or aria-labelledby written on the host, else by `label`. A dateTime without dateLabel shows no date. */
@Component({selector: 'hw-timeline', exportAs: 'hwTimeline', standalone: true, imports: [HwBadgeComponent, HwIconComponent, NgTemplateOutlet], template: `@let icons = hasIcons;<ol class="hw-timeline" role="list" [attr.data-size]="size || null" [attr.data-markers]="icons ? 'icon' : null" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">@for (item of items; track item.id; let index = $index) {<li class="hw-timeline-item" [attr.data-state]="item.status || null" [attr.aria-current]="item.status === 'current' ? 'step' : null">@if (icons || item.tone) {<span class="hw-timeline-marker" [attr.data-tone]="item.tone || null" aria-hidden="true">@if (item.icon) {<hw-icon [name]="item.icon" />}</span>}${headingTemplate('titleLevel', title)}@if (bylineTemplate) {<span class="hw-timeline-byline"><ng-container [ngTemplateOutlet]="bylineTemplate" [ngTemplateOutletContext]="{$implicit: item, index: index}" /></span>} @else if (item.byline) {<span class="hw-timeline-byline">{{ item.byline }}</span>}@if (item.dateLabel) {@if (bylineTemplate || item.byline) {&ngsp;}<time [attr.datetime]="item.dateTime || null">{{ item.dateLabel }}</time>}@if (item.description) {<p>{{ item.description }}</p>}@if (itemTemplate) {${itemOutlet}}</li>}</ol><ng-template #title let-item>@let own = ownState(item);{{ item.title }}@if (own && item.tone) {&ngsp;<hw-badge [tone]="item.tone">{{ own }}</hw-badge>} @else if (own || stateText(item.status); as words) {<span class="hw-sr-only" data-hw-timeline-status> {{ words }}</span>}</ng-template>`})
export class HwTimelineComponent extends HwNamedRoot {
  protected readonly texts = new HwTexts('hw-timeline'); @Input() items: readonly HwTimelineItem[] = [];
  /** Displays further content of each item after its description. */
  @Input() itemTemplate?: TemplateRef<{$implicit: HwTimelineItem; index: number}>;
  /** Displays the person or the office of each item before its date, for example with a picture. */
  @Input() bylineTemplate?: TemplateRef<{$implicit: HwTimelineItem; index: number}>;
  /** Level of the item titles, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  /** sm for a side column or a card; md when not given. */
  @Input() size?: 'sm' | 'md';
  /** State text of a complete item and of an upcoming item, for readers who do not see the marker. */
  @Input() completeLabel = ''; @Input() upcomingLabel = '';
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  protected get hasIcons(): boolean { return this.items.some(item => item.icon); }
  /** The state that the item itself says in words. */
  protected ownState({ tone, statusLabel }: HwTimelineItem): string | null { return toneHasMeaning(tone) ? this.texts.need('statusLabel', statusLabel, `an item has the tone "${tone}"`) : this.texts.shared('statusLabel', statusLabel); }
  /** The current item is exposed by aria-current; the other two states by their text. */
  protected stateText(status: HwTimelineItem['status']): string | null { return status === 'complete' ? this.texts.need('completeLabel', this.completeLabel) : status === 'upcoming' ? this.texts.need('upcomingLabel', this.upcomingLabel) : null; }
}
