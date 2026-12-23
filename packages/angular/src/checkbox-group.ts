import { Component, forwardRef, Input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { setCheckboxGroupValidity, toggleOption } from '@hawiyah/core/internal';
import { choiceGroupTemplate, HwChoiceGroup } from './choice-group';
import { HwGroupFrameComponent } from './field';
import { HwTexts } from './text';

/** Any number of choices from a visible list, in a fieldset. `value` holds the checked values, reported in option order.
 * `required` means at least one; `requiredMessage` is then the custom validity message of a group without a choice. */
@Component({ selector: 'hw-checkbox-group', exportAs: 'hwCheckboxGroup', standalone: true, imports: [HwGroupFrameComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwCheckboxGroupComponent), multi: true }],
  template: choiceGroupTemplate('checkbox') })
export class HwCheckboxGroupComponent extends HwChoiceGroup<string[], readonly string[]> {
  override value: readonly string[] = [];
  /** Required text when `required` is set. */
  @Input() requiredMessage = '';
  protected readonly texts = new HwTexts('hw-checkbox-group');
  constructor() { super(); this.texts.watch(() => this.validate()); }
  protected selected(value: string): boolean { return this.value.includes(value); }
  protected choose(value: string, checked: boolean): void { this.pick(toggleOption(this.options, this.value, value, checked)); }
  protected get satisfied(): boolean { const enabled = this.options.filter(option => !option.disabled); return !this.required || this.disabled || !enabled.length || enabled.some(option => this.selected(option.value)); }
  /** Null, as a form model writes on reset, is the empty list. */
  override writeValue(value: readonly string[] | null): void { super.writeValue(value ?? []); }
  override ngDoCheck(): void {
    super.ngDoCheck();
    if (this.required) this.texts.need('requiredMessage', this.requiredMessage, 'required is set');
  }
  ngAfterViewChecked(): void { this.validate(); }
  protected override settle(): void { this.validate(); super.settle(); }
  protected override syncDom(): void { super.syncDom(); this.validate(); }
  // A missing message still blocks submission.
  private validate(): void { if (this.browser) setCheckboxGroupValidity(this.inputs(), this.required ? this.texts.need('requiredMessage', this.requiredMessage, 'required is set') ?? ' ' : ''); }
}
