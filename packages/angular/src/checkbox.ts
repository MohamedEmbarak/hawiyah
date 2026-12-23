import { booleanAttribute, Component, forwardRef, Input, ViewChild, ElementRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { controlAria, controlFocus, HwChoiceFrameComponent } from './field';
import { HwEditableControl } from './value-control';

/** The label is `label`, else the projected content. `value` is the boolean model; `submitValue` is what a checked box submits. */
@Component({ selector: 'hw-checkbox', exportAs: 'hwCheckbox', standalone: true, imports: [HwChoiceFrameComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwCheckboxComponent), multi: true }],
  template: `@let field = frame;<div class="hw-field" [hw-choice-frame]="field"><input #control class="hw-checkbox" type="checkbox" [id]="controlId" [attr.name]="name || null" [attr.form]="form" [attr.value]="submitValue" [checked]="value" [disabled]="disabled" [required]="required" [readOnly]="readOnly" [attr.aria-disabled]="readOnly || null" [indeterminate]="indeterminate" ${controlAria} (change)="!readOnly && update($any($event.target).checked)" ${controlFocus}>@if (field.parts.label === undefined) {<ng-content />}</div>` })
export class HwCheckboxComponent extends HwEditableControl<boolean> {
  override value = false;
  @Input({transform: booleanAttribute}) indeterminate = false;
  /** The native value attribute: what a checked box submits. Without it the browser submits "on". */
  @Input() submitValue: string | null = null;
  @ViewChild('control') private control?: ElementRef<HTMLInputElement>;
  protected override syncDom(): void { const input = this.control?.nativeElement; if (input) { input.checked = Boolean(this.value); input.indeterminate = this.indeterminate; } }
}
