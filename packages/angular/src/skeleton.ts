import { Component, Input } from '@angular/core';

/** The host is the skeleton, which is decorative: size it with style or class on the element. */
@Component({selector: 'hw-skeleton', exportAs: 'hwSkeleton', standalone: true, host: {class: 'hw-skeleton', 'aria-hidden': 'true', '[attr.data-variant]': 'variant'}, template: ''})
export class HwSkeletonComponent {
  @Input() variant?: 'text' | 'circle';
}
