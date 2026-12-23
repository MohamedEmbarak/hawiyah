import { Component, ElementRef, Input, inject } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { hostHasName, injectHostAttribute } from './host-attributes';
import { HwTexts } from './text';

/** The host is the group. role and aria-label are written only while the component has a value for them: an aria-label or
 * aria-labelledby the application writes on the host names the group when `label` is not given. */
@Component({selector: 'hw-button-group', exportAs: 'hwButtonGroup', standalone: true, host: {class: 'hw-button-group', '[attr.data-variant]': 'variant', '[attr.data-orientation]': 'orientation'}, template: `<ng-content />`})
export class HwButtonGroupComponent implements DoCheck {
  /** Name of the group. Required unless the host carries aria-label or aria-labelledby. */
  @Input() label = ''; @Input() variant?: 'default' | 'attached'; @Input() orientation?: 'horizontal' | 'vertical';
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly role = injectHostAttribute('role'); private readonly name = injectHostAttribute('aria-label');
  protected readonly texts = new HwTexts('hw-button-group');
  ngDoCheck(): void { this.role.set('group'); this.name.set(this.label || null); if (!this.label && !hostHasName(this.host)) this.texts.need('label', this.label); }
}
