import { Component, Input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { itemOutlet } from './item-template';

export interface HwDescriptionItem { term: string; description: string; }
@Component({selector: 'hw-description-list', exportAs: 'hwDescriptionList', standalone: true, imports: [NgTemplateOutlet], template: `<dl class="hw-description-list" [attr.data-variant]="variant">@for (item of items; track $index; let index = $index) {<div><dt>{{ item.term }}</dt><dd>@if (itemTemplate) {${itemOutlet}} @else {<ng-container>{{ item.description }}</ng-container>}</dd></div>}<ng-content /></dl>`})
export class HwDescriptionListComponent<Item extends HwDescriptionItem = HwDescriptionItem> { @Input() items: readonly Item[] = []; /** Displays the description of each item in its place. */ @Input() itemTemplate?: TemplateRef<{$implicit: Item; index: number}>; /** Stacked unless given. */ @Input() variant?: 'stacked' | 'horizontal' | 'compact'; }
