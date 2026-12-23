import { afterNextRender, Component, ElementRef, inject, Injector, Input } from '@angular/core';
import type { OnChanges, SimpleChanges } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { checkBadgeText } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';

declare const ngDevMode: unknown;

/** The host is the badge: class, id and attributes written on it are on the styled element. */
@Component({selector: 'hw-badge', exportAs: 'hwBadge', standalone: true, imports: [HwIconComponent], host: {class: 'hw-badge', '[attr.data-tone]': 'tone', '[attr.data-variant]': 'variant'}, template: `@if (icon) {<hw-icon [name]="icon" />}<ng-content />@if (iconEnd) {<hw-icon [name]="iconEnd" />}`})
export class HwBadgeComponent implements OnChanges {
  /** soft when not given. For a kind take neutral or outline, for a state soft or dot; inverted is for the one thing on a page
   * that must be seen, and ghost for a place that has a fill of its own. */
  @Input() variant?: 'soft' | 'neutral' | 'outline' | 'inverted' | 'ghost' | 'dot';
  /** What the badge says of its subject; primary is the colour of the brand. */
  @Input() tone: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' = 'neutral';
  /** An icon before the text. It is decoration: the text says the same. */
  @Input() icon?: IconName;
  /** An icon after the text. */
  @Input() iconEnd?: IconName;
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['icon'] || changes['iconEnd']) && (this.icon || this.iconEnd) && (typeof ngDevMode === 'undefined' || ngDevMode !== false)) afterNextRender(() => { checkBadgeText('hw-badge', this.host); }, { injector: this.injector });
  }
}
