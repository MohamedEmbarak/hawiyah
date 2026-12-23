import { NgTemplateOutlet } from '@angular/common';
import { afterNextRender, Component, DestroyRef, ElementRef, inject, Injector, Input, ViewChild } from '@angular/core';
import type { DoCheck, TemplateRef } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { isNavigationLinkCurrent, reserveStickySpace, revealNavigationRow } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { externalTemplate, linkContentTemplate } from './link-content';
import type { HwPortalNavLink } from './portal-header';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

export interface HwSecondaryNavItem extends HwPortalNavLink { /** Decorative icon name from the Hawiyah icon stylesheet, shown in the mobile variant. */ icon?: IconName }

const icon = `@if (variant === 'mobile' && item.icon) {@if (marked(item)) {<span class="hw-navigation-icon"><hw-icon [name]="item.icon" /><span class="hw-indicator-mark" [attr.data-tone]="isCurrent(item) ? 'primary' : 'neutral'" [attr.aria-hidden]="item.badgeLabel ? 'true' : null">{{ item.badge }}</span></span>} @else {<hw-icon [name]="item.icon" />}}`;
const label = `<span>@if (itemTemplate) {<ng-container [ngTemplateOutlet]="itemTemplate" [ngTemplateOutletContext]="{ $implicit: item, index: index, level: 1, current: isCurrent(item) }" />} @else {{{ item.label }}}</span>`;
/** Ordinary page links: Tab navigates links, without tablist/menu keyboard semantics. */
@Component({selector: 'hw-secondary-nav', exportAs: 'hwSecondaryNav', standalone: true, imports: [HwIconComponent, NgTemplateOutlet], host: {'[attr.data-placement]': 'placement'}, template: `<nav #navigation class="hw-secondary-nav" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.data-variant]="variant" [attr.data-overflow]="overflow" [attr.data-placement]="placement"><ul>@for (item of items; track $index; let index = $index) {<li><a [href]="item.href" ${externalTemplate('item.external')} [attr.aria-current]="isCurrent(item) ? 'page' : null">${linkContentTemplate('item', icon, label, "(item.external ? texts.need('externalLabel', externalLabel, 'a link is external') : null)", 'marked(item)')}</a></li>}</ul></nav>`})
export class HwSecondaryNavComponent extends HwNamedRoot implements DoCheck {
  /** `mobile` is the bar of a phone: an icon over each label. */
  @Input() variant?: 'default' | 'mobile';
  @Input() items: readonly HwSecondaryNavItem[] = [];
  /** `scroll` keeps the links in one row, `wrap` puts what does not fit into more rows. Without it the row scrolls below 48rem
   * and wraps from there. The mobile variant always has one row. */
  @Input() overflow?: 'wrap' | 'scroll';
  /** `bottom` keeps the mobile variant at the lower edge of the window below 48rem. It is the last child of the element that
   * holds the whole page. */
  @Input() placement?: 'static' | 'bottom';
  /** Words after a link of another site, for a screen reader, such as "(opens in a new tab)". Required when an item is external. */
  @Input() externalLabel = '';
  /** Displays the inside of each link between its icon and its badge: text and artwork, with the words of the label. */
  @Input() itemTemplate?: TemplateRef<{ $implicit: HwSecondaryNavItem; index: number; level: number; current: boolean }>;
  protected readonly texts = new HwTexts('hw-secondary-nav');
  protected readonly isCurrent = isNavigationLinkCurrent;
  protected marked(item: HwSecondaryNavItem): boolean { return this.variant === 'mobile' && Boolean(item.icon && item.badge); }
  @ViewChild('navigation') private navigation?: ElementRef<HTMLElement>;
  private readonly injector = inject(Injector);
  private revealed?: string; private placed?: string; private release?: () => void;
  constructor() { super(); inject(DestroyRef).onDestroy(() => this.release?.()); }
  /** In the browser only, once the DOM shows it: a new current link comes into view, and a bar at the bottom says how much of
   * the window it takes. */
  ngDoCheck(): void {
    const current = this.items.find(isNavigationLinkCurrent)?.href;
    if (current !== this.revealed) { this.revealed = current; afterNextRender(() => { revealNavigationRow(this.navigation?.nativeElement); }, { injector: this.injector }); }
    if (this.placement === this.placed) return;
    this.placed = this.placement;
    afterNextRender(() => { this.release?.(); this.release = this.placement === 'bottom' && this.navigation ? reserveStickySpace(this.navigation.nativeElement) : undefined; }, { injector: this.injector });
  }
}
