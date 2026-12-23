import { booleanAttribute, Component, forwardRef, Input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { normalizeRatingMax, normalizeRatingValue } from '@hawiyah/core';
import { isDisabled, normalizeRatingStep, observeRatingPointer } from '@hawiyah/core/internal';
import { HwTexts } from './text';
import { groupFocus, HwGroupFrameComponent } from './field';
import { observeHost } from './platform';
import { HwExpandedValueControl } from './value-control';

/** One choice of the value in the variable `rating`. */
const choice = `<input type="radio" [name]="name || controlId" [attr.form]="form" [value]="rating" [checked]="answer === rating" [required]="required" [attr.aria-label]="texts.call('getRatingLabel', getRatingLabel, [rating, total])" [attr.aria-disabled]="readOnly || null" (click)="guardClick($event)" (keydown)="guardKey($event)" (change)="changed($event, rating)" (blur)="touch()"><span aria-hidden="true"></span>`;

@Component({selector: 'hw-rating', exportAs: 'hwRating', standalone: true, imports: [HwGroupFrameComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwRatingComponent), multi: true}], template: `@let field = frame;<fieldset class="hw-field hw-rating" [hw-group-frame]="field" [attr.id]="field.givenId" [attr.data-size]="size ?? null" [attr.data-variant]="variant ?? null" [attr.data-hw-readonly]="readOnly || null" [attr.aria-label]="ariaLabel" ${groupFocus}>@for (star of stars; track star) {@if (step === 0.5) {<span class="hw-rating-item">@for (rating of [star - 0.5, star]; track rating) {<label [attr.data-half]="$first ? 'start' : 'end'">${choice}</label>}</span>} @else {@let rating = star; <label>${choice}</label>}}@if (getValueMessage) {<span class="hw-rating-text" aria-hidden="true">{{ word }}</span>}</fieldset>`})
export class HwRatingComponent extends HwExpandedValueControl<number> {
  override value = 0; protected emptyValue() { return 0; }
  @Input() max = 5;
  /** 0.5 makes each half of a star a choice of its own. Without it only whole stars can be chosen. */
  @Input() step: 1 | 0.5 = 1;
  /** The size of the stars; md without it. */
  @Input() size?: 'sm' | 'md' | 'lg';
  /** The type of the stars; default without it. brand has the brand color. */
  @Input() variant?: 'default' | 'brand';
  /** Accessible name of each star. */
  @Input() getRatingLabel?: string | ((value: number, max: number) => string);
  /** The word for a value, such as "Good", after the stars: for the star under the pointer, else for the answer. It is hidden
   * from assistive technology, which reads the name of each star. */
  @Input() getValueMessage?: (value: number, max: number) => string;
  private pointed?: number;
  protected readonly texts = new HwTexts('hw-rating');
  protected override resolveFrame() { return super.resolveFrame({ group: true }); }
  constructor() {
    super();
    observeHost(host => observeRatingPointer(host.querySelector('fieldset')!, value => { this.pointed = value; if (this.getValueMessage) this.changeDetector.markForCheck(); }));
  }
  protected get total() { return normalizeRatingMax(this.max); }
  /** The value as the stars show it. */
  protected get answer() { return normalizeRatingStep(this.value, this.total, this.step); }
  protected get stars() { return Array.from({length: this.total}, (_, i) => i + 1); }
  protected get word() { const value = this.readOnly || this.disabled ? this.answer : this.pointed ?? this.answer; return value ? this.getValueMessage?.(value, this.total) : ''; }
  private show(fieldset: Element | null | undefined) { fieldset?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(radio => { radio.checked = Number(radio.value) === this.answer; }); }
  private restore(input: HTMLInputElement) { this.show(input.closest('fieldset')); }
  protected override syncDom() { this.show(this.hostElement); }
  protected guardClick(event: MouseEvent) { if (this.readOnly) { event.preventDefault(); this.restore(event.currentTarget as HTMLInputElement); } }
  protected guardKey(event: KeyboardEvent) { if (this.readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault(); }
  protected changed(event: Event, rating: number) { const input = event.currentTarget as HTMLInputElement; if (this.readOnly || isDisabled(input)) { this.restore(input); return; } this.update(rating); }
}
/** Aggregate score with fractional fill; this component has no form controls. */
@Component({selector: 'hw-rating-display', exportAs: 'hwRatingDisplay', standalone: true, template: `<div class="hw-rating-display" [attr.data-size]="size ?? null" [attr.data-variant]="variant ?? null" role="img" [attr.aria-label]="texts.call('getValueLabel', getValueLabel, [score, total])"><span class="hw-rating-stars" aria-hidden="true">@for (star of stars; track star) {<span class="hw-rating-star"><span class="hw-rating-fill" [style.--hw-rating-fill]="fill(star) + '%'"></span></span>}</span>@if (showValue) {<span class="hw-rating-score" aria-hidden="true">{{ formatValue ? formatValue(score, total) : score + '/' + total }}</span>}</div>`})
export class HwRatingDisplayComponent {
  @Input() value = 0;
  @Input() max = 5;
  @Input({transform: booleanAttribute}) showValue = true;
  /** The size of the stars; md without it. */
  @Input() size?: 'sm' | 'md' | 'lg';
  /** The type of the stars; default without it. brand has the brand color. */
  @Input() variant?: 'default' | 'brand';
  /** The whole text alternative of the display, for example the subject and its score. */
  @Input({required: true}) getValueLabel!: string | ((value: number, max: number) => string);
  /** The text of the shown score. Without it that is the value, a slash and the maximum. */
  @Input() formatValue?: (value: number, max: number) => string;
  protected readonly texts = new HwTexts('hw-rating-display');
  protected get total() { return normalizeRatingMax(this.max); }
  protected get score() { return normalizeRatingValue(this.value, this.total); }
  protected get stars() { return Array.from({length: this.total}, (_, index) => index); }
  protected fill(index: number) { return Math.min(1, Math.max(0, this.score - index)) * 100; }
}
