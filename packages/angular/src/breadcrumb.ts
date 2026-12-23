import { Component, Input } from '@angular/core';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

/** `current` marks the page the reader is on; without it the last item is the current one. */
export interface HwBreadcrumbItem { label: string; href?: string; current?: boolean; disabled?: boolean }
@Component({ selector: 'hw-breadcrumb', exportAs: 'hwBreadcrumb', standalone: true, template: `<nav class="hw-breadcrumb" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby"><ol>@for (item of items; track $index; let i = $index) {<li>@if (i === currentIndex) {<span aria-current="page">{{ item.label }}</span>} @else if (item.href && !item.disabled) {<a [href]="item.href">{{ item.label }}</a>} @else {<span [attr.role]="item.disabled ? 'link' : null" [attr.aria-disabled]="item.disabled || null">{{ item.label }}</span>}</li>}</ol></nav>` })
export class HwBreadcrumbComponent<Item extends HwBreadcrumbItem = HwBreadcrumbItem> extends HwNamedRoot {
  @Input() items: readonly Item[] = [];
  protected readonly texts = new HwTexts('hw-breadcrumb');
  /** The first item flagged current, else the last item. It is text: never a link and never a tab stop. */
  protected get currentIndex(): number { const flagged = this.items.findIndex(item => item.current); return flagged === -1 ? this.items.length - 1 : flagged; }
}
