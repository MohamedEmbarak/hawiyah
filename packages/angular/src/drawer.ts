import { Component, forwardRef, inject, Input } from '@angular/core';
import { HwDialogPanelDirective } from './dialog';
import { dialogTemplate } from './dialog-template';
import { HwFeaturedIconComponent } from './featured-icon';
import { HwIconComponent } from './icon';
import { HwModalDirective } from './modal';
import { HW_TEXT_OWNER, HwTexts } from './text';

@Component({selector: 'hw-drawer', exportAs: 'hwDrawer', standalone: true, imports: [HwFeaturedIconComponent, HwIconComponent], providers: [{provide: HwModalDirective, useExisting: forwardRef(() => HwDrawerComponent)}], template: dialogTemplate('hwDrawerFooter', true)})
export class HwDrawerComponent extends HwDialogPanelDirective {
  /** Edge of the window at which the drawer stands. */
  @Input() override side: 'start' | 'end' | 'bottom' = 'end';
  /** On a window narrower than 40rem: a sheet at the lower edge, or the whole window; `side` without it. */
  @Input() override narrowLayout?: 'side' | 'sheet' | 'full';
  /** Ground of the drawer: white, which suits a dark or busy page, or grey for a light one; `default` without it. */
  @Input() surface?: 'default' | 'muted';
  protected readonly component = inject(HW_TEXT_OWNER, { optional: true }) ?? 'hw-drawer';
  protected readonly texts = new HwTexts(this.component);
}
