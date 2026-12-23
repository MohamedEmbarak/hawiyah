import { Component, Input } from '@angular/core';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

/** One native progress element named through aria-label: an aria-label or aria-labelledby written on the host, else `label`.
 * No visible label is rendered. Values are written as given; without a value the element is indeterminate. */
@Component({selector: 'hw-progress', exportAs: 'hwProgress', standalone: true, template: `<progress class="hw-progress" [attr.value]="value" [attr.max]="max" [attr.data-size]="size" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby"></progress>`})
export class HwProgressComponent extends HwNamedRoot {
  @Input() value: number | null = null;
  @Input() max = 100;
  @Input() size?: 'sm' | 'lg';
  protected readonly texts = new HwTexts('hw-progress');
}
