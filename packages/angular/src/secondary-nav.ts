import { Component, Input } from '@angular/core';
import type { HwPortalNavLink } from './portal-header';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

export interface HwSecondaryNavItem extends HwPortalNavLink { icon?: string }
@Component({selector: 'hw-secondary-nav', exportAs: 'hwSecondaryNav', standalone: true, template: `<nav class="hw-secondary-nav" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.data-variant]="variant"><ul>@for (item of items; track $index) {<li><a [href]="item.href" [attr.aria-current]="item.current ? 'page' : null">@if (variant === 'mobile' && item.icon) {<span class="hw-icon" [attr.data-icon]="item.icon" aria-hidden="true"></span>}<span>{{ item.label }}</span></a></li>}</ul></nav>`})
export class HwSecondaryNavComponent<Item extends HwSecondaryNavItem = HwSecondaryNavItem> extends HwNamedRoot { @Input() variant: 'default' | 'mobile' = 'default'; @Input() items: readonly Item[] = []; protected readonly texts = new HwTexts('hw-secondary-nav'); }
