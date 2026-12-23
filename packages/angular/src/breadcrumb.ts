import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, ElementRef, EventEmitter, inject, Input, Output } from '@angular/core';
import type { AfterViewChecked, OnChanges, SimpleChanges, TemplateRef } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { focusRevealedItem, getBreadcrumbTrail } from '@hawiyah/core/internal';
import type { BreadcrumbTrail } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { HwNamedRoot } from './root-name';
import { HwTexts } from './text';

export interface HwBreadcrumbItem {
  label: string;
  href?: string;
  /** An icon before the label. It is decoration: the label names the link. */
  icon?: IconName;
  /** The page the reader is on. Without a flagged item it is the last one. */
  current?: boolean;
  disabled?: boolean;
}
/** What an item shows. The constant stands in a template where `item`, `index` and `trail` are in scope. */
const content = `<ng-container [ngTemplateOutlet]="itemTemplate ?? own" [ngTemplateOutletContext]="{ $implicit: item, index: index, current: index === trail.current }" />`;
/** The current item is text with aria-current="page", never a link. */
@Component({
  selector: 'hw-breadcrumb', exportAs: 'hwBreadcrumb', standalone: true, imports: [HwIconComponent, NgTemplateOutlet],
  template: `<ng-template #own let-item>@if (item.icon) {<hw-icon [name]="item.icon" size="sm" />}{{ item.label }}</ng-template>
@let moreLabel = visibleItems === false ? null : texts.need('expandLabel', expandLabel, 'visibleItems is not false'); @let trail = trailOf(moreLabel !== null); @let parent = items[trail.parent];
<nav class="hw-breadcrumb" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.data-truncated]="trail.truncated ? 'true' : null" [attr.data-on-color]="onColor ? 'true' : null">
@if (parent) {<a class="hw-breadcrumb-back" [attr.href]="parent.href"><hw-icon name="arrow-left-01" size="sm" />{{ texts.own('getBackLabel', getBackLabel, [parent]) || parent.label }}</a>}
<ol>@for (item of items; track $index; let index = $index) {<li [attr.data-hw-middle]="trail.middle.includes(index) ? '' : null">@if (index === trail.current) {<span aria-current="page">${content}</span>} @else if (item.href && !item.disabled) {<a [href]="item.href">${content}</a>} @else {<span [attr.role]="item.disabled ? 'link' : null" [attr.aria-disabled]="item.disabled || null">${content}</span>}</li>@if (index === 0 && trail.middle.length) {<li data-hw-more><button type="button" class="hw-breadcrumb-more" aria-expanded="false" [attr.aria-label]="moreLabel" (click)="expand()">…</button></li>}}</ol></nav>`,
})
export class HwBreadcrumbComponent extends HwNamedRoot implements AfterViewChecked, OnChanges {
  @Input() items: readonly HwBreadcrumbItem[] = [];
  /** A trail of more items than this, at least 2, shows the first and the last one with a button between them. `false` never shortens it. */
  @Input() visibleItems: number | false = 5;
  /** Names the button that shows the hidden items. Required unless `visibleItems` is false. */
  @Input() expandLabel = '';
  /** Whether every item shows. */
  @Input({ transform: booleanAttribute }) expanded = false;
  @Output() readonly expandedChange = new EventEmitter<boolean>();
  /** The words of the link that stands in place of the trail on a phone and leads to the parent page. Without it they are the label of that page. */
  @Input() getBackLabel?: string | ((item: HwBreadcrumbItem) => string);
  /** The trail stands on a coloured surface. */
  @Input({ transform: booleanAttribute }) onColor = false;
  /** What an item shows, inside its link or text. */
  @Input() itemTemplate?: TemplateRef<{ $implicit: HwBreadcrumbItem; index: number; current: boolean }>;
  protected readonly texts = new HwTexts('hw-breadcrumb');
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private focusMoves = false;
  protected trailOf(named: boolean): BreadcrumbTrail { return getBreadcrumbTrail(this.items, named ? this.visibleItems : false, this.expanded); }
  protected expand(): void { this.expanded = this.focusMoves = true; this.expandedChange.emit(true); }
  /** The button goes away with the items it hid, so the focus that was on it goes on to them. */
  ngOnChanges(changes: SimpleChanges): void {
    const more = changes['expanded'] && this.expanded && this.host.querySelector('.hw-breadcrumb-more');
    if (more && more === more.ownerDocument.activeElement) this.focusMoves = true;
  }
  ngAfterViewChecked(): void {
    if (!this.focusMoves) return;
    this.focusMoves = false; const list = this.host.querySelector('ol');
    if (this.expanded && list) focusRevealedItem(list);
  }
}
