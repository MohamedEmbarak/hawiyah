import { Component, ElementRef, EventEmitter, forwardRef, Input, Output, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { normalizePinInput } from '@hawiyah/core';
import { reportViolation } from '@hawiyah/core/internal';
import { controlAria, HwFieldFrameComponent } from './field';
import { HwExpandedValueControl } from './value-control';

@Component({selector: 'hw-pin-input', exportAs: 'hwPinInput', standalone: true, imports: [HwFieldFrameComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwPinInputComponent), multi: true}], template: `@let field = frame;<div class="hw-field hw-pin-input" [hw-field-frame]="field"><input #input class="hw-input" type="text" inputmode="numeric" autocomplete="one-time-code" [attr.pattern]="'[0-9]{' + normalizedLength + '}'" [id]="controlId" [attr.name]="name || null" [attr.form]="form" [value]="normalizedValue" [disabled]="disabled" [readOnly]="readOnly" [required]="required" ${controlAria} (input)="inputChanged($event)" (focus)="focusEvents.emit($event)" (blur)="blurred($event)"></div>`})
export class HwPinInputComponent extends HwExpandedValueControl<string> {
  override value = ''; protected emptyValue() { return ''; } @Input() length = 6;
  @ViewChild('input') private input?: ElementRef<HTMLInputElement>;
  /** The reader's change filled the last digit; emits after (valueChange). */
  @Output() readonly completed = new EventEmitter<string>();
  /** Focus left the input with some, but not all, of the digits. */
  private incomplete = false;
  protected get normalizedLength() { return Math.max(1, Math.floor(this.length) || 6); }
  // The input carries no maxlength: the browser would cut a pasted code before its separators are removed.
  protected get normalizedValue() { return normalizePinInput(this.value ?? '', this.normalizedLength); }
  protected override resolveFrame() { const frame = super.resolveFrame(); return this.incomplete ? reportViolation(frame) : frame; }
  protected inputChanged(event: Event) {
    const input = event.target as HTMLInputElement, previous = this.normalizedValue;
    const next = normalizePinInput(input.value, this.normalizedLength, previous, (event as InputEvent).inputType);
    if (next !== previous) this.update(next);
    input.value = this.normalizedValue;
    if (!next.length || next.length === this.normalizedLength) this.incomplete = false;
    if (input.validity?.valid) this.submissionInvalid = false;
    // A read-only or disabled input keeps its value.
    if (next !== previous && next.length === this.normalizedLength && this.value === next) this.completed.emit(next);
  }
  protected blurred(event: FocusEvent) { const length = this.normalizedValue.length; this.incomplete = length > 0 && length < this.normalizedLength; this.touch(); this.blurEvents.emit(event); }
  override writeValue(value: string | null) { super.writeValue(value); this.incomplete = false; this.submissionInvalid = false; }
  protected override afterReset() { this.incomplete = false; }
  protected override syncDom() { if (this.input) this.input.nativeElement.value = this.normalizedValue; }
}
