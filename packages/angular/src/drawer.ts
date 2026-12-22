import { Component, Input } from '@angular/core';
import { HwDialogComponent } from './dialog';
import { dialogTemplate } from './dialog-template';
import { forwardedAriaHost } from './host-attributes';
import { HwIconComponent } from './icon';
import { HwTexts } from './text';

@Component({selector: 'hw-drawer', standalone: true, imports: [HwIconComponent], host: {...forwardedAriaHost, '[attr.title]': 'null'}, template: dialogTemplate('hwDrawerFooter', true)})
export class HwDrawerComponent extends HwDialogComponent { @Input() side: 'start' | 'end' | 'bottom' = 'end'; protected override readonly texts = new HwTexts('hw-drawer'); }
