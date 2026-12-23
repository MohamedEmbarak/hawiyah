import { Component, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { choiceGroupTemplate, HwChoiceGroup } from './choice-group';
import { HwGroupFrameComponent } from './field';
import { HwTexts } from './text';

/** One choice from a visible list, in a fieldset. `value` is '' while nothing is chosen. The radios are native and share
 * `name`, or the control id when it is absent. A single option has no component: use a native input with the hw-radio class. */
@Component({ selector: 'hw-radio-group', exportAs: 'hwRadioGroup', standalone: true, imports: [HwGroupFrameComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwRadioGroupComponent), multi: true }],
  template: choiceGroupTemplate('radio') })
export class HwRadioGroupComponent extends HwChoiceGroup<string> {
  override value = '';
  protected readonly texts = new HwTexts('hw-radio-group');
  protected selected(value: string): boolean { return this.value === value; }
  protected choose(value: string, _checked: boolean): void { this.pick(value); }
  protected get satisfied(): boolean { return !this.required || this.disabled || this.options.some(option => option.value === this.value); }
}
