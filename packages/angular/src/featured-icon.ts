import { Component, Input } from '@angular/core';
import type { DoCheck, OnChanges, SimpleChanges } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { isDirectionalIcon } from '@hawiyah/core/internal';
import { injectIconCheck, injectIconRole } from './icon';

/** The Featured icon of the Platforms Code, for an icon that is larger than 24px. It is decoration: the text beside it says
 * what it means. The host is the tile. */
@Component({selector: 'hw-featured-icon', standalone: true, host: {class: 'hw-icon-background', 'data-variant': 'featured', '[attr.data-size]': 'size', '[attr.data-tone]': 'tone', '[attr.data-style]': 'iconStyle', '[attr.data-shape]': 'shape'}, template: `<span class="hw-icon" [attr.data-icon]="icon" [attr.data-directional]="turns ? 'true' : null"></span>`})
export class HwFeaturedIconComponent implements OnChanges, DoCheck {
  @Input({required: true}) icon: IconName = '';
  /** 32, 40, 48 or 56px; `md` without it. */
  @Input() size?: 'sm' | 'md' | 'lg' | 'xl';
  /** `primary` without it. */
  @Input() tone?: 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger';
  /** A light ground, an outline or a filled ground; `light` without it. */
  @Input() iconStyle?: 'light' | 'outline' | 'dark';
  /** `circle` without it. */
  @Input() shape?: 'circle' | 'square';
  private readonly writeRole = injectIconRole();
  private readonly check = injectIconCheck('hw-featured-icon', host => host.firstElementChild);
  protected get turns(): boolean { return isDirectionalIcon(this.icon); }
  ngOnChanges(changes: SimpleChanges): void { if (changes['icon']) this.check(); }
  ngDoCheck(): void { this.writeRole(); }
}
