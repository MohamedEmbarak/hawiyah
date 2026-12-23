import { Component, Input } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { HwIconComponent } from './icon';
import type { HwPortalNavLink } from './portal-header';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

export interface HwSecondaryNavItem extends HwPortalNavLink { icon?: IconName }
@Component({selector: 'hw-secondary-nav', exportAs: 'hwSecondaryNav', standalone: true, imports: [HwIconComponent], template: `<nav class="hw-secondary-nav" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.data-variant]="variant"><ul>@for (item of items; track $index) {<li><a [href]="item.href" [attr.aria-current]="item.current ? 'page' : null">@if (variant === 'mobile' && item.icon) {<hw-icon [name]="item.icon" />}<span>{{ item.label }}</span></a></li>}</ul></nav>`})
export class HwSecondaryNavComponent<Item extends HwSecondaryNavItem = HwSecondaryNavItem> extends HwNamedRoot { @Input() variant: 'default' | 'mobile' = 'default'; @Input() items: readonly Item[] = []; protected readonly texts = new HwTexts('hw-secondary-nav'); }
