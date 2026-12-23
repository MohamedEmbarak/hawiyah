import { Component, Input } from '@angular/core';
import { HwNamedRoot } from './root-name';
import { HwTexts } from './text';

/** One native meter named through aria-label: an aria-label or aria-labelledby written on the host, else `label`.
 * No visible label is rendered; low, high and optimum are written only when given. */
@Component({selector: 'hw-meter', exportAs: 'hwMeter', standalone: true, template: `<meter class="hw-meter" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.min]="min" [attr.max]="max" [attr.value]="value" [attr.low]="low ?? null" [attr.high]="high ?? null" [attr.optimum]="optimum ?? null"></meter>`})
export class HwMeterComponent extends HwNamedRoot { protected readonly texts = new HwTexts('hw-meter'); @Input() value = 0; @Input() min = 0; @Input() max = 100; @Input() low?: number; @Input() high?: number; @Input() optimum?: number; }
