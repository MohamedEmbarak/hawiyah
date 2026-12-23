import { Component, forwardRef, Input, ViewChild, ElementRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import type { Option } from '@hawiyah/core';
import { controlAria, controlFocus, fieldEnd, fieldLabel } from './field-templates';
import { HwValueControl } from './value-control';

/** Options come from `options`, from projected option and optgroup elements, which follow them, or from both. */
@Component({ selector: 'hw-select', exportAs: 'hwSelect', standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwSelectComponent), multi: true }],
  template: `<div class="hw-field">${fieldLabel}<select #control class="hw-select" [attr.data-size]="size" [attr.data-variant]="variant" [id]="controlId" [name]="name" [attr.form]="form" [value]="value || ''" [disabled]="disabled" [required]="required" ${controlAria} (change)="update($any($event.target).value)" ${controlFocus}>@if (showPrompt) {<option value="">{{ placeholder }}</option>}@for (option of options; track option.value) {<option [value]="option.value" [disabled]="option.disabled ?? false" [selected]="option.value === value">{{ option.label }}</option>}<ng-content /></select>${fieldEnd}</div>` })
export class HwSelectComponent extends HwValueControl<string> {
  override value = '';
  @ViewChild('control') private control?: ElementRef<HTMLSelectElement>;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() variant: 'outline' | 'filled' = 'outline';
  @Input() options: readonly Option[] = [];
  /** Text of the empty prompt option. Without it no prompt is rendered and the first option is selected, as in a native select.
   * Projected content is not visible to the component: with a projected empty option, leave `placeholder` unset. */
  @Input() placeholder = '';
  protected get showPrompt(): boolean { return Boolean(this.placeholder) && !this.options.some(option => option.value === ''); }
  // A projected option may be rendered after the value was set: the select shows the value as soon as an option carries it.
  ngAfterViewChecked(): void {
    const select = this.control?.nativeElement, value = this.value || '';
    if (select && select.value !== value && Array.from(select.options).some(option => option.value === value)) select.value = value;
  }
  protected override syncDom(): void { if (this.control) this.control.nativeElement.value = this.value || ''; }
}
