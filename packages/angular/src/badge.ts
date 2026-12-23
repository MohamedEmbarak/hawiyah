import { Component, Input } from '@angular/core';

/** The host is the badge: class, id and attributes written on it are on the styled element. */
@Component({selector: 'hw-badge', exportAs: 'hwBadge', standalone: true, host: {class: 'hw-badge', '[attr.data-tone]': 'tone', '[attr.data-variant]': 'variant'}, template: `<ng-content />`})
export class HwBadgeComponent { @Input() variant?: 'soft' | 'outline' | 'dot'; @Input() tone: 'neutral' | 'success' | 'warning' | 'danger' | 'info' = 'neutral'; }
