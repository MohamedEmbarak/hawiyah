import { Component, ElementRef, forwardRef, Input, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { getRangeOrigin, isDisabled } from '@hawiyah/core/internal';
import { controlAria, controlFocus, HwFieldFrameComponent } from './field';
import { HwSliderControl, sliderLegend, sliderScale } from './slider-parts';

@Component({selector: 'hw-slider', exportAs: 'hwSlider', standalone: true, imports: [HwFieldFrameComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwSliderComponent), multi: true}], template: `@let field = frame;<div class="hw-field" [hw-field-frame]="field" [attr.data-value-placement]="showValue ? valuePlacement : null"><input #track class="hw-slider" type="range" [id]="controlId" [attr.name]="name || null" [attr.form]="form" ${sliderScale} [value]="shown" [style.--hw-slider-value]="place(shown)" [style.--hw-slider-origin]="originPlace" [disabled]="disabled" [attr.aria-readonly]="readOnly || null" [attr.aria-valuetext]="valueText(shown)" ${controlAria} (input)="changed($event)" ${controlFocus}>${sliderLegend}@if (showValue) {<output class="hw-slider-value" [attr.for]="controlId" aria-live="off" [style.--hw-slider-value]="place(shown)">{{ print(shown) }}</output>}</div>`})
export class HwSliderComponent extends HwSliderControl<number> {
  /** Where the value stands with `showValue`: at the end of the line of the label, or over the thumb. */
  @Input() valuePlacement: 'label' | 'thumb' = 'label';
  /** The value at which the filled part begins, such as 0 on a scale from -10 to 10. Without it that is `min`. */
  @Input() origin?: number | null;
  @ViewChild('track') protected readonly track?: ElementRef<HTMLInputElement>;
  protected readonly component = 'hw-slider';
  protected emptyValue(): number { return this.scale.start; }
  protected get shown(): number { return this.value ?? this.emptyValue(); }
  protected get filled(): readonly [number, number] { return [this.origin ?? this.scale.min, this.shown]; }
  protected get originPlace(): number | null { const { min, max } = this.scale; return this.origin == null ? null : getRangeOrigin(this.origin, min, max); }
  protected override resolveFrame() { return super.resolveFrame({ more: this.limits }); }
  protected override syncDom(): void { const input = this.track?.nativeElement; if (input && input.value !== String(this.shown)) input.value = String(this.shown); }
  protected changed(event: Event): void {
    const input = event.target as HTMLInputElement, held = this.shown, value = this.readOnly || isDisabled(input) ? held : this.scale.nearest(input.valueAsNumber);
    input.value = String(value);
    if (!this.readOnly && !isDisabled(input)) this.move(value);
  }
}
