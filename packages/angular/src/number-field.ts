import { Component, ElementRef, forwardRef, Input, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { hasText, isNumberStepLimit, stepNumberInput } from '@hawiyah/core/internal';
import { HwTexts } from './text';
import { InputValueSync } from './input-value';
import { controlAria, controlFocus, fieldEnd, fieldLabel } from './field-templates';
import { HwExpandedValueControl } from './value-control';

// The input is the same with and without the step buttons around it.
const numberInput = `<input #input class="hw-input" [attr.data-size]="size" [attr.data-variant]="variant" type="number" [id]="controlId" [name]="name" [attr.form]="form" [attr.value]="value" [disabled]="disabled" [readOnly]="readOnly" [required]="required" [attr.min]="min" [attr.max]="max" [step]="step" ${controlAria} (input)="numberChanged($event)" ${controlFocus}>`;
@Component({selector: 'hw-number-field', exportAs: 'hwNumberField', standalone: true, providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwNumberFieldComponent), multi: true}], template: `<div class="hw-field hw-number-field">${fieldLabel}@if (steps; as names) {<div class="hw-number-field-control"><button type="button" class="hw-button hw-number-field-decrement" data-variant="secondary" [attr.data-size]="size" [disabled]="disabled" [attr.aria-disabled]="atLimit('down') || null" [attr.aria-label]="names.decrement" (click)="stepBy('down')" (blur)="touch()"><span class="hw-icon" data-icon="minus-sign" data-size="md" aria-hidden="true"></span></button>${numberInput}<button type="button" class="hw-button hw-number-field-increment" data-variant="secondary" [attr.data-size]="size" [disabled]="disabled" [attr.aria-disabled]="atLimit('up') || null" [attr.aria-label]="names.increment" (click)="stepBy('up')" (blur)="touch()"><span class="hw-icon" data-icon="add-01" data-size="md" aria-hidden="true"></span></button></div>} @else {${numberInput}}${fieldEnd}</div>`})
export class HwNumberFieldComponent extends HwExpandedValueControl<number | null> {
  override value: number | null = null; protected emptyValue() { return null; } @Input() min: number | null = null; @Input() max: number | null = null; @Input() step: number | 'any' = 1;
  @Input() size: 'sm' | 'md' | 'lg' = 'md'; @Input() variant: 'outline' | 'filled' = 'outline';
  /** Accessible names of the step buttons, which are rendered while both are given. */
  @Input() incrementLabel = ''; @Input() decrementLabel = '';
  protected readonly texts = new HwTexts('hw-number-field');
  protected get steps(): {increment: string; decrement: string} | null {
    if (!hasText(this.incrementLabel) && !hasText(this.decrementLabel)) return null;
    const increment = this.texts.need('incrementLabel', this.incrementLabel, 'decrementLabel is given'), decrement = this.texts.need('decrementLabel', this.decrementLabel, 'incrementLabel is given');
    return increment && decrement ? {increment, decrement} : null;
  }
  /** A step button at its limit, or of a read-only field, keeps its focus and does nothing. */
  protected atLimit(direction: 'up' | 'down') { return this.readOnly || isNumberStepLimit(this.value, direction, this); }
  protected stepBy(direction: 'up' | 'down') { if (this.input) stepNumberInput(this.input.nativeElement, direction); }
  @ViewChild('input') private input?: ElementRef<HTMLInputElement>;
  // Written after each render, never bound: '-' or '1e' is not a number yet, and
  // echoing the resulting null back into the input would erase what was typed.
  private readonly shown = new InputValueSync();
  private text(value: number | null) { return value == null || Number.isNaN(value) ? '' : String(value); }
  protected numberChanged(event: Event) { const typed = (event.target as HTMLInputElement).valueAsNumber, value = Number.isNaN(typed) ? null : typed; this.shown.typed(this.text(value)); if (value === this.value) this.settle(); else this.update(value); }
  ngAfterViewChecked() { this.shown.apply(this.input?.nativeElement, this.text(this.value)); }
  override writeValue(value: number | null) { super.writeValue(value); this.shown.force(); }
  protected override syncDom() { this.shown.force(); this.shown.apply(this.input?.nativeElement, this.text(this.value)); }
}
