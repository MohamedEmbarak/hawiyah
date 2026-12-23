import { booleanAttribute, Component, forwardRef, Input, ViewChild, ElementRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { controlAria, controlFocus, fieldEnd } from './field-templates';
import { HwValueControl } from './value-control';

@Component({ selector: 'hw-switch', exportAs: 'hwSwitch', standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwSwitchComponent), multi: true }],
  template: `<div class="hw-field"><label class="hw-choice" [for]="controlId"><input #control class="hw-switch" type="checkbox" role="switch" [id]="controlId" [name]="name" [attr.form]="form" [attr.value]="submitValue" [checked]="value" [disabled]="disabled" [required]="required" [readOnly]="readOnly" [attr.aria-disabled]="readOnly || null" ${controlAria} (change)="!readOnly && update($any($event.target).checked)" ${controlFocus}>@if (label) {{{ label }}} @else {<ng-content />}</label>${fieldEnd}</div>` })
export class HwSwitchComponent extends HwValueControl<boolean> {
  @Input({transform: booleanAttribute}) readOnly = false; override value = false;
  /** The native value attribute: what a switch that is on submits. Without it the browser submits "on". */
  @Input() submitValue: string | null = null;
  @ViewChild('control') private control?: ElementRef<HTMLInputElement>;
  protected override syncDom(): void { if (this.control) this.control.nativeElement.checked = Boolean(this.value); }
}
