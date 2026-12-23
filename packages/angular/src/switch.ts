import { Component, forwardRef, Input, ViewChild, ElementRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { controlAria, controlFocus, HwChoiceFrameComponent } from './field';
import { HwEditableControl } from './value-control';

@Component({ selector: 'hw-switch', exportAs: 'hwSwitch', standalone: true, imports: [HwChoiceFrameComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwSwitchComponent), multi: true }],
  template: `@let field = frame;<div class="hw-field" [hw-choice-frame]="field"><input #control class="hw-switch" type="checkbox" role="switch" [id]="controlId" [attr.name]="name || null" [attr.form]="form" [attr.value]="submitValue" [checked]="value" [disabled]="disabled" [required]="required" [readOnly]="readOnly" [attr.aria-disabled]="readOnly || null" ${controlAria} (change)="!readOnly && update($any($event.target).checked)" ${controlFocus}>@if (field.parts.label === undefined) {<ng-content />}</div>` })
export class HwSwitchComponent extends HwEditableControl<boolean> {
  override value = false;
  /** The native value attribute: what a switch that is on submits. Without it the browser submits "on". */
  @Input() submitValue: string | null = null;
  @ViewChild('control') private control?: ElementRef<HTMLInputElement>;
  protected override syncDom(): void { if (this.control) this.control.nativeElement.checked = Boolean(this.value); }
}
