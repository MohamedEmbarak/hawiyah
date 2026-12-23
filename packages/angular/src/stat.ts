import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, inject, Input, ViewChild } from '@angular/core';
import type { AfterContentChecked } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { HwFeaturedIconComponent } from './featured-icon';
import { HwIconComponent } from './icon';
import { isFilled } from './projected';
import { HwTexts } from './text';

const number = '<ng-container [ngTemplateOutlet]="number" />';
/** The host is the stat. [hwStatValue] and [hwStatTrend] project rich content into the value and the trend, after the string
 * input: pass one of the two. [hwStatLabelEnd] is help beside the label, which is not read as part of it, [hwStatUnit] a unit
 * that is more than a text, [hwStatChart] a chart that the application draws, and [hwStatActions] one link or one quiet button
 * at the end. The regions are always rendered, without whitespace; the stylesheet hides an empty one. */
@Component({
  selector: 'hw-stat', exportAs: 'hwStat', standalone: true, imports: [HwFeaturedIconComponent, HwIconComponent, NgTemplateOutlet],
  host: { class: 'hw-stat', '[attr.data-tone]': 'tone', '[attr.data-variant]': 'variant' },
  template: `@if (icon) {<hw-featured-icon [icon]="icon" size="sm" tone="primary" />}<span class="hw-stat-label">{{ label }}</span><span class="hw-stat-label-end"><ng-content select="[hwStatLabelEnd]" /></span><strong class="hw-stat-value">@if (!leads) {${number}@if (measured) {&ngsp;}}<span #unitRegion class="hw-stat-unit">@if (unit) {<ng-container>{{ unit }}</ng-container>}<ng-content select="[hwStatUnit]" /></span>@if (leads) {&ngsp;${number}}</strong>@if (description) {<p class="hw-stat-description">{{ description }}</p>}<span #trendRegion class="hw-stat-trend" [attr.data-tone]="trendTone" [attr.data-direction]="trendDirection">@if (arrow) {<hw-icon #arrowIcon [name]="arrow" />}@if (direction) {<span #directionWords class="hw-sr-only">{{ direction }}&ngsp;</span>}@if (trend) {<ng-container>{{ trend }}</ng-container>}<ng-content select="[hwStatTrend]" /></span><div #chartRegion class="hw-stat-chart" [attr.role]="picture ? 'img' : null" [attr.aria-label]="picture" [attr.data-placement]="chartPlacement"><ng-content select="[hwStatChart]" /></div><ng-content /><div class="hw-stat-actions"><ng-content select="[hwStatActions]" /></div><ng-template #number>@if (value !== '' && measured) {<bdi>{{ value }}</bdi>} @else if (value !== '') {<ng-container>{{ value }}</ng-container>}<ng-content select="[hwStatValue]" /></ng-template>`,
})
export class HwStatComponent implements AfterContentChecked {
  @Input({ required: true }) label = '';
  /** An icon before the label. It is decoration. */
  @Input() icon?: IconName;
  @Input() value: string | number = '';
  /** The unit of the value, such as "days", with a real space between the two. */
  @Input() unit = '';
  /** Whether the unit stands before or after the value. */
  @Input() unitPlacement: 'start' | 'end' = 'end';
  @Input() description = '';
  @Input() trend = '';
  /** The arrow before the trend. What is good and what is bad says trendTone: fewer complaints are down and success. */
  @Input() trendDirection?: 'up' | 'down' | 'none';
  /** The direction in words, such as "Up:". It is read before the trend, because the arrow is hidden from a screen reader. */
  @Input() trendLabel = '';
  @Input() trendTone?: 'success' | 'danger';
  /** What the chart shows, as a result: "Requests rose from 200 in January to 1,240 in June". A screen reader finds one picture
   * with this name. */
  @Input() chartLabel = '';
  /** end is a small chart beside the value, and below it where there is little room; bottom has the whole width. */
  @Input() chartPlacement?: 'end' | 'bottom';
  @Input() tone?: 'neutral' | 'success' | 'danger';
  @Input() variant?: 'plain';
  protected readonly texts = new HwTexts('hw-stat');
  @ViewChild('unitRegion', { static: true }) private unitRegion?: ElementRef<HTMLElement>;
  @ViewChild('trendRegion', { static: true }) private trendRegion?: ElementRef<HTMLElement>;
  @ViewChild('chartRegion', { static: true }) private chartRegion?: ElementRef<HTMLElement>;
  @ViewChild('arrowIcon', { read: ElementRef }) private arrowIcon?: ElementRef<HTMLElement>;
  @ViewChild('directionWords') private directionWords?: ElementRef<HTMLElement>;
  private readonly changeDetector = inject(ChangeDetectorRef);
  /** Which regions the application fills with content of its own. */
  private filled = { unit: false, trend: false, chart: false };
  protected get measured(): boolean { return !!this.unit || this.filled.unit; }
  protected get leads(): boolean { return this.measured && this.unitPlacement === 'start'; }
  private get hasTrend(): boolean { return !!this.trend || this.filled.trend; }
  protected get arrow(): IconName | undefined { return !this.hasTrend ? undefined : this.trendDirection === 'up' ? 'arrow-up-02' : this.trendDirection === 'down' ? 'arrow-down-02' : undefined; }
  protected get direction(): string | null { return !this.hasTrend ? null : this.arrow ? this.texts.need('trendLabel', this.trendLabel, `trendDirection is "${this.trendDirection}"`) : this.texts.own('trendLabel', this.trendLabel, []); }
  protected get picture(): string | null { return this.filled.chart ? this.texts.need('chartLabel', this.chartLabel, 'a chart is given') : null; }
  ngAfterContentChecked(): void {
    const { filled } = this;
    const next = { unit: isFilled(this.unitRegion?.nativeElement) && !this.unit, trend: !this.trend && isFilled(this.trendRegion?.nativeElement, this.arrowIcon?.nativeElement, this.directionWords?.nativeElement), chart: isFilled(this.chartRegion?.nativeElement) };
    if (next.unit === filled.unit && next.trend === filled.trend && next.chart === filled.chart) return;
    this.filled = next; this.changeDetector.markForCheck();
  }
}
