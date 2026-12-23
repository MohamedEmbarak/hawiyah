import { booleanAttribute, Directive, ElementRef, EventEmitter, Input, Output } from '@angular/core';
import type { AfterViewChecked } from '@angular/core';
import { sameValue } from '@hawiyah/core';
import type { SliderMark } from '@hawiyah/core';
import { bindSlider, getRangeProgress, getSliderMarks, getSliderScale, hasText, joinIds } from '@hawiyah/core/internal';
import type { PlacedMark, SliderBinding, SliderScale } from '@hawiyah/core/internal';
import { observeHost } from './platform';
import { HwExpandedValueControl } from './value-control';

/** The marks and the two ends of the scale, below the track. */
export const sliderLegend = `@if (marks) {<div class="hw-slider-marks" aria-hidden="true">@for (mark of placedMarks; track mark.value) {<span class="hw-slider-mark" [attr.data-active]="mark.active || null" [style.--hw-slider-mark]="mark.place">@if (mark.label) {<span class="hw-slider-mark-label">{{ mark.label }}</span>}</span>}</div>}@if (limits[0] || limits[1]) {<div class="hw-slider-limits">@if (limits[0]) {<span class="hw-slider-min" [id]="controlId + '-min'">{{ minLabel }}</span>}@if (limits[1]) {<span class="hw-slider-max" [id]="controlId + '-max'">{{ maxLabel }}</span>}</div>}`;
/** The scale on a native input. It stands before the value, which the browser limits to it. */
export const sliderScale = `[min]="scale.min" [max]="scale.max" [attr.step]="scale.step ?? null"`;

/** What hw-slider and hw-range-slider have in common. */
@Directive()
export abstract class HwSliderControl<T extends Given, Given = T> extends HwExpandedValueControl<T, Given> implements AfterViewChecked {
  /** 0 without it, and the lowest mark with `snapToMarks`. */
  @Input() min?: number;
  /** 100 without it, and the highest mark with `snapToMarks`. */
  @Input() max?: number;
  @Input() step?: number | 'any';
  /** The text at the start of the scale, below the track. It is not made from `min`. */
  @Input() minLabel = '';
  /** The text at the end of the scale, below the track. */
  @Input() maxLabel = '';
  /** Ticks below the track, each with or without a text. */
  @Input() marks?: readonly SliderMark[];
  /** Only the values of the marks can be chosen. */
  @Input({transform: booleanAttribute}) snapToMarks = false;
  /** Shows the value. */
  @Input({transform: booleanAttribute}) showValue = false;
  /** Text of a value for the output and for aria-valuetext. Without it a value on a mark is read by the label of the mark. */
  @Input() formatValue?: (value: number) => string;
  /** Once when the reader has finished a change: at the release of the pointer, and after each key. */
  @Output() readonly committed = new EventEmitter<T>();
  protected abstract readonly component: string;
  /** The input, or the track that holds the lower and the upper one. */
  protected abstract readonly track?: ElementRef<HTMLElement>;
  /** The value as the thumbs show it. */
  protected abstract get shown(): T;
  /** The ends of the filled part. */
  protected abstract get filled(): readonly [number, number];
  private binding?: SliderBinding<T>;
  constructor() {
    super();
    observeHost(() => this.binding = bindSlider<T>(this.track!.nativeElement, {
      stops: () => this.scale.stops,
      onFinish: from => { if (!sameValue(from, this.shown)) { this.committed.emit(this.shown); this.changeDetector.markForCheck(); } },
    }));
  }
  /** A slider that was given no value starts in the middle, and a range with the whole scale. That is no change, and a reset leads back to it. */
  override ngOnInit(): void { this.value ??= this.emptyValue(); super.ngOnInit(); }
  /** The browser limits a value to its scale. A scale that has grown leaves the thumb where it is until it is set again. */
  ngAfterViewChecked(): void { this.syncDom(); }
  protected get scale(): SliderScale { return getSliderScale(this); }
  protected get placedMarks(): PlacedMark[] { return getSliderMarks(this.component, this.marks ?? [], this.scale, ...this.filled); }
  /** The two texts at the ends of the scale, which describe a thumb, as parts of the frame and as a list of ids. */
  protected get limits() { return [hasText(this.minLabel) && 'min', hasText(this.maxLabel) && 'max'] as const; }
  protected get limitIds(): string | null { return joinIds(...this.limits.map(part => part && `${this.controlId}-${part}`)) ?? null; }
  protected place(value: number): number { const { min, max } = this.scale; return getRangeProgress(value, min, max); }
  protected print(value: number): string { return this.formatValue ? this.formatValue(value) : String(value); }
  protected valueText(value: number): string | null { return this.formatValue ? this.formatValue(value) : this.marks?.find(mark => mark.value === value)?.label ?? null; }
  /** The value that the reader has set, reported when it is another one. */
  protected move(value: T): void {
    const held = this.shown;
    this.binding?.step(held);
    if (!sameValue(held, value)) this.update(value);
  }
}
