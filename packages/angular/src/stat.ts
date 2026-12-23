import { Component, Input } from '@angular/core';

/** The host is the stat. [hwStatValue] and [hwStatTrend] project rich content into the value and the trend, after the string
 * input: pass one of the two. Both regions are always rendered, without whitespace; the stylesheet hides an empty trend. */
@Component({selector: 'hw-stat', exportAs: 'hwStat', standalone: true, host: {class: 'hw-stat', '[attr.data-tone]': 'tone', '[attr.data-variant]': 'variant'}, template: `<span class="hw-stat-label">{{ label }}</span><strong class="hw-stat-value">@if (value !== '') {<ng-container>{{ value }}</ng-container>}<ng-content select="[hwStatValue]" /></strong>@if (description) {<p class="hw-stat-description">{{ description }}</p>}<span class="hw-stat-trend" [attr.data-tone]="trendTone">@if (trend) {<ng-container>{{ trend }}</ng-container>}<ng-content select="[hwStatTrend]" /></span><ng-content />`})
export class HwStatComponent { @Input({required: true}) label = ''; @Input() value: string | number = ''; @Input() description = ''; @Input() trend = ''; @Input() trendTone?: 'success' | 'danger'; @Input() tone?: 'neutral' | 'success' | 'danger'; @Input() variant?: 'plain'; }
