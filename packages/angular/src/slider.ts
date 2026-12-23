import { booleanAttribute, Component, ElementRef, forwardRef, Input, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { isDisabled } from '@hawiyah/core/internal';
import { controlAria, controlFocus, HwFieldFrameComponent } from './field';
import { HwExpandedValueControl } from './value-control';

@Component({selector: 'hw-slider', exportAs: 'hwSlider', standalone: true, imports: [HwFieldFrameComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwSliderComponent), multi: true}], template: `@let field = frame;<div class="hw-field" [hw-field-frame]="field"><input #control class="hw-slider" [attr.data-size]="field.size" type="range" [id]="controlId" [attr.name]="name || null" [attr.form]="form" [value]="value" [min]="min" [max]="max" [step]="step" [disabled]="disabled" [attr.aria-readonly]="readOnly || null" [attr.aria-valuetext]="formatValue ? formatValue(value) : null" ${controlAria} (pointerdown)="guardPointer($event)" (keydown)="guardKey($event)" (input)="changed($event)" ${controlFocus}>@if (showValue) {<output class="hw-slider-value" [attr.for]="controlId">{{ formatValue ? formatValue(value) : value }}</output>}</div>`})
export class HwSliderComponent extends HwExpandedValueControl<number> {
  override value = 0; protected emptyValue() { return this.min; }
  @Input() min = 0; @Input() max = 100; @Input() step = 1;
  /** 'sm' makes the row lower. The thumb and the track stay as they are. */
  @Input() override size?: 'sm' | 'md';
  /** Shows the value in an output element after the slider. */
  @Input({transform: booleanAttribute}) showValue = false;
  /** Text of the value for the output and for aria-valuetext, which is written only when this is given. */
  @Input() formatValue?: (value: number) => string;
  @ViewChild('control') private control?: ElementRef<HTMLInputElement>;
  protected override syncDom() { if (this.control) this.control.nativeElement.value = String(this.value); }
  protected guardPointer(event: PointerEvent) { if (this.readOnly) event.preventDefault(); }
  protected guardKey(event: KeyboardEvent) { if (this.readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) event.preventDefault(); }
  protected changed(event: Event) {
    const input = event.target as HTMLInputElement;
    if (this.readOnly || isDisabled(input)) { input.value = String(this.value); return; }
    this.update(input.valueAsNumber);
  }
}
