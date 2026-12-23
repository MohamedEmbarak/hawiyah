import { Component, inject, Input } from '@angular/core';
import { HwDialogComponent } from './dialog';
import { dialogTemplate } from './dialog-template';
import { forwardedAriaHost } from './host-attributes';
import { HwIconComponent } from './icon';
import { HW_TEXT_OWNER, HwTexts } from './text';

@Component({selector: 'hw-drawer', exportAs: 'hwDrawer', standalone: true, imports: [HwIconComponent], host: {...forwardedAriaHost, '[attr.title]': 'null'}, template: dialogTemplate('hwDrawerFooter', true)})
export class HwDrawerComponent extends HwDialogComponent {
  @Input() side: 'start' | 'end' | 'bottom' = 'end';
  private readonly owner = inject(HW_TEXT_OWNER, { optional: true });
  /** The dialog of hw-navigation-drawer has the class of that component. */
  protected readonly navigation = this.owner === 'hw-navigation-drawer';
  protected override readonly texts = new HwTexts(this.owner ?? 'hw-drawer');
}
