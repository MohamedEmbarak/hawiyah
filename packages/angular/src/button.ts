import { booleanAttribute, Component, Input } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { HwButtonRoot } from './button-root';
import { HwIconComponent } from './icon';
import { HwTexts } from './text';

/** The host is the application's own button or anchor; its content is the label. */
@Component({selector: 'button[hwButton],a[hwButton]', exportAs: 'hwButton', standalone: true, imports: [HwIconComponent], providers: [{provide: HwButtonRoot, useExisting: HwButtonComponent}], host: {'[attr.data-full-width]': 'fullWidth || null'}, template: `@if (icon) {<hw-icon [name]="icon" />}<ng-content />@if (iconEnd) {<hw-icon [name]="iconEnd" />}@if (external && !native) {<span class="hw-sr-only"> {{ texts.need('externalLabel', externalLabel, 'external is set') }}</span>}`})
export class HwButtonComponent extends HwButtonRoot {
  /** An icon before the label: what the action is. It is decoration, so the label says everything. */
  @Input() icon?: IconName;
  /** An icon after the label: where the action leads, or "arrow-down-01" on a button that opens a menu. */
  @Input() iconEnd?: IconName;
  /** As wide as its container; "narrow" below 40rem only. */
  @Input({transform: (value: unknown): boolean | 'narrow' => value === 'narrow' ? 'narrow' : booleanAttribute(value)}) fullWidth: boolean | 'narrow' = false;
  protected readonly texts = new HwTexts('hwButton');
}
