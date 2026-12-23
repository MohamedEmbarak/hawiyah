import { Component, ElementRef, forwardRef, Input, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { clampRange, isDisabled, moveRangeThumb } from '@hawiyah/core/internal';
import type { RangeThumb } from '@hawiyah/core/internal';
import { groupFocus, HwGroupFrameComponent } from './field';
import { HwSliderControl, sliderLegend, sliderScale } from './slider-parts';
import { HwTexts } from './text';

@Component({selector: 'hw-range-slider', exportAs: 'hwRangeSlider', standalone: true, imports: [HwGroupFrameComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwRangeSliderComponent), multi: true}], template: `@let field = frame;<fieldset class="hw-field hw-range-slider" [hw-group-frame]="field" [attr.id]="field.givenId" [attr.aria-label]="ariaLabel" ${groupFocus}><div class="hw-range-slider-labels">@for (thumb of thumbs; track thumb) {<span><label class="hw-label" [for]="controlId + '-' + thumb">{{ thumb === 'lower' ? texts.need('lowerLabel', lowerLabel) : texts.need('upperLabel', upperLabel) }}</label>@if (showValue) {<output class="hw-slider-value" [attr.for]="controlId + '-' + thumb" aria-live="off">{{ print(shown[$index]) }}</output>}</span>}</div><div #track class="hw-range-slider-track" data-joined="true" [attr.data-equal]="shown[0] === shown[1] || null" [attr.data-readonly]="readOnly || null" [style.--hw-range-start]="place(shown[0])" [style.--hw-range-end]="place(shown[1])">@for (thumb of thumbs; track thumb) {<input class="hw-slider" type="range" [id]="controlId + '-' + thumb" [attr.name]="(thumb === 'lower' ? lowerName : upperName) || name || null" [attr.form]="form" ${sliderScale} [value]="shown[$index]" [attr.aria-readonly]="readOnly || null" [attr.aria-describedby]="limitIds" [attr.aria-valuetext]="valueText(shown[$index])" (input)="changed($event, thumb)" (blur)="touch()">}</div>${sliderLegend}@if (rangeText; as text) {<output class="hw-range-slider-value" [attr.for]="controlId + '-lower ' + controlId + '-upper'" aria-live="off">{{ text }}</output>}</fieldset>`})
export class HwRangeSliderComponent extends HwSliderControl<[number, number], readonly [number, number]> {
  /** Visible labels of the lower and upper thumbs. */
  @Input({required: true}) lowerLabel = ''; @Input({required: true}) upperLabel = '';
  @Input() lowerName = ''; @Input() upperName = '';
  /** The smallest distance between the two values, in the unit of the value. A thumb stops there and never pushes the other one. */
  @Input() minDistance = 0;
  /** Visible text of the whole range. The output element is rendered only when this is given; no separator is built in.
   * In a string `{lower}` and `{upper}` are the values as `formatValue` prints them. */
  @Input() getRangeLabel?: string | ((lower: number, upper: number) => string);
  @ViewChild('track') protected readonly track?: ElementRef<HTMLElement>;
  protected readonly component = 'hw-range-slider';
  protected readonly thumbs = ['lower', 'upper'] as const;
  protected readonly texts = new HwTexts('hw-range-slider');
  protected override resolveFrame() { return super.resolveFrame({ group: true }); }
  protected emptyValue(): [number, number] { const { min, max, nearest } = this.scale; return [nearest(min), nearest(max)]; }
  protected get shown(): [number, number] { const { min, max } = this.scale; return clampRange(this.value ?? this.emptyValue(), min, max, 'lower'); }
  protected get filled(): readonly [number, number] { return this.shown; }
  protected get rangeText(): string | null {
    const { getRangeLabel } = this, printed = (value: number) => typeof getRangeLabel === 'string' ? this.formatValue?.(value) ?? value : value;
    return this.texts.own('getRangeLabel', getRangeLabel as string | ((...pair: (number | string)[]) => string) | undefined, this.shown.map(printed));
  }
  protected override syncDom(): void {
    Array.from(this.track?.nativeElement.querySelectorAll('input') ?? [], (input, index) => { const value = String(this.shown[index]); if (input.value !== value) input.value = value; });
  }
  protected changed(event: Event, thumb: RangeThumb): void {
    const input = event.target as HTMLInputElement, held = this.shown, fixed = this.readOnly || isDisabled(input);
    const next = fixed ? held : moveRangeThumb(held, thumb, input.valueAsNumber, this.scale, this.minDistance);
    input.value = String(next[thumb === 'lower' ? 0 : 1]);
    if (!fixed) this.move(next);
  }
}
