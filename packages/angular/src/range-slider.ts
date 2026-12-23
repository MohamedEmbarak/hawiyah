import { Component, ElementRef, forwardRef, Input, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { clampRange, isDisabled } from '@hawiyah/core/internal';
import { HwTexts } from './text';
import { groupFocus, HwGroupFrameComponent } from './field';
import { HwExpandedValueControl } from './value-control';

@Component({selector: 'hw-range-slider', exportAs: 'hwRangeSlider', standalone: true, imports: [HwGroupFrameComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwRangeSliderComponent), multi: true}], template: `@let field = frame;<fieldset class="hw-field hw-range-slider" [hw-group-frame]="field" [attr.data-size]="field.size" [attr.id]="field.givenId" [attr.aria-label]="ariaLabel" ${groupFocus}><label class="hw-label">{{ texts.need('lowerLabel', lowerLabel) }}<input #lower class="hw-slider" type="range" [id]="controlId + '-lower'" [attr.name]="lowerName || name || null" [attr.form]="form" [min]="min" [max]="pair[1]" [step]="step" [value]="pair[0]" [disabled]="disabled" [attr.aria-readonly]="readOnly || null" [attr.aria-valuetext]="formatValue ? formatValue(pair[0]) : null" (pointerdown)="guardPointer($event)" (keydown)="guardKey($event)" (input)="changed($event, 'lower')" (blur)="touch()"></label><label class="hw-label">{{ texts.need('upperLabel', upperLabel) }}<input #upper class="hw-slider" type="range" [id]="controlId + '-upper'" [attr.name]="upperName || name || null" [attr.form]="form" [min]="pair[0]" [max]="max" [step]="step" [value]="pair[1]" [disabled]="disabled" [attr.aria-readonly]="readOnly || null" [attr.aria-valuetext]="formatValue ? formatValue(pair[1]) : null" (pointerdown)="guardPointer($event)" (keydown)="guardKey($event)" (input)="changed($event, 'upper')" (blur)="touch()"></label>@if (getRangeLabel) {<output class="hw-range-slider-value" [attr.for]="controlId + '-lower ' + controlId + '-upper'">{{ rangeText }}</output>}</fieldset>`})
export class HwRangeSliderComponent extends HwExpandedValueControl<[number, number], readonly [number, number]> {
  override value: readonly [number, number] = [0, 100]; protected emptyValue(): [number, number] { return [this.min, this.max]; }
  @Input() min = 0; @Input() max = 100; @Input() step = 1; /** Visible labels of the lower and upper thumbs. */ @Input({required: true}) lowerLabel = ''; @Input({required: true}) upperLabel = ''; @Input() lowerName = ''; @Input() upperName = '';
  /** 'sm' makes each row lower. The thumbs and the tracks stay as they are. */
  @Input() override size?: 'sm' | 'md';
  /** Text of one thumb's value for its aria-valuetext, which is written only when this is given. */
  @Input() formatValue?: (value: number) => string;
  /** Visible text of the whole range. The output element is rendered only when this is given; no separator is built in.
   * In a string `{lower}` and `{upper}` are the values as `formatValue` prints them. */
  @Input() getRangeLabel?: string | ((lower: number, upper: number) => string);
  @ViewChild('lower') private lower?: ElementRef<HTMLInputElement>; @ViewChild('upper') private upper?: ElementRef<HTMLInputElement>;
  protected readonly texts = new HwTexts('hw-range-slider');
  protected override resolveFrame() { return super.resolveFrame({ group: true }); }
  protected get rangeText(): string | null {
    const { getRangeLabel } = this, printed = (value: number) => typeof getRangeLabel === 'string' ? this.formatValue?.(value) ?? value : value;
    return this.texts.own('getRangeLabel', getRangeLabel as string | ((...pair: (number | string)[]) => string) | undefined, this.pair.map(printed));
  }
  // Each thumb is limited by the other one: both limits are widened before the two values are written.
  protected override syncDom() {
    const lower = this.lower?.nativeElement, upper = this.upper?.nativeElement, [low, high] = this.pair;
    if (!lower || !upper) return;
    lower.max = String(this.max); upper.min = String(this.min); lower.value = String(low); upper.value = String(high); lower.max = String(high); upper.min = String(low);
  }
  protected get pair(): [number, number] { return clampRange(this.value ?? [this.min, this.max], this.min, this.max, 'lower'); }
  protected guardPointer(event: PointerEvent) { if (this.readOnly) event.preventDefault(); }
  protected guardKey(event: KeyboardEvent) { if (this.readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) event.preventDefault(); }
  protected changed(event: Event, changed: 'lower' | 'upper') {
    const input = event.target as HTMLInputElement; const index = changed === 'lower' ? 0 : 1;
    if (this.readOnly || isDisabled(input)) { input.value = String(this.pair[index]); return; }
    const next = [...this.pair] as [number, number]; next[index] = input.valueAsNumber;
    const pair = clampRange(next, this.min, this.max, changed); this.update(pair); input.value = String(pair[index]);
  }
}
