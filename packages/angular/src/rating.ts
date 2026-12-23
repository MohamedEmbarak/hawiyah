import { booleanAttribute, Component, forwardRef, Input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { normalizeRatingMax, normalizeRatingValue } from '@hawiyah/core';
import { isDisabled } from '@hawiyah/core/internal';
import { HwButtonComponent } from './button';
import { choiceClear, HwChoiceAnswer } from './choice-answer';
import { controlAria, fieldEnd, groupFocus } from './field-templates';
import { HwTexts } from './text';

/** A choice of one to `max` stars. 0 is no answer. */
@Component({selector: 'hw-rating', standalone: true, imports: [HwButtonComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwRatingComponent), multi: true}], template: `<fieldset class="hw-field hw-rating" role="radiogroup" [attr.aria-required]="required || null" [disabled]="disabled" [attr.data-hw-readonly]="readOnly || null" ${controlAria} ${groupFocus}>@if (label) {<legend class="hw-label" [id]="decorationId + '-legend'">{{ label }}@if (required) {<span class="hw-required-marker" aria-hidden="true"> *</span>}</legend>}@for (rating of ratings; track rating) {<label [attr.data-selected]="rating <= currentInput || null"><input type="radio" [name]="name || controlId" [attr.form]="form" [value]="rating" [checked]="currentInput === rating" [required]="required" [attr.aria-label]="texts.call('getRatingLabel', getRatingLabel, [rating, total]) || null" [attr.aria-disabled]="readOnly || null" (click)="guardClick($event)" (keydown)="guardKey($event)" (change)="changed($event, rating)" (blur)="touch()"><span aria-hidden="true">★</span></label>}${choiceClear}${fieldEnd}</fieldset>`})
export class HwRatingComponent extends HwChoiceAnswer<number> {
  override value = 0; protected emptyValue() { return 0; }
  @Input() max = 5;
  /** Accessible name of each rating option. */
  @Input() getRatingLabel?: string | ((value: number, max: number) => string);
  protected readonly texts = new HwTexts('hw-rating');
  constructor() { super(); this.texts.watch(() => this.checkAnswer()); }
  protected get hasAnswer() { return this.currentInput > 0; }
  protected get total() { return normalizeRatingMax(this.max); }
  protected get currentInput() { return Math.floor(normalizeRatingValue(this.value, this.total)); }
  protected get ratings() { return Array.from({length: this.total}, (_, i) => i + 1); }
  private show(fieldset: Element | null | undefined) { fieldset?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(radio => { radio.checked = Number(radio.value) === this.currentInput; }); }
  private restore(input: HTMLInputElement) { this.show(input.closest('fieldset')); }
  protected override syncDom() { this.show(this.hostElement); }
  protected guardClick(event: MouseEvent) { if (this.readOnly) { event.preventDefault(); this.restore(event.currentTarget as HTMLInputElement); } }
  protected guardKey(event: KeyboardEvent) { if (this.readOnly && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault(); }
  protected changed(event: Event, rating: number) { const input = event.currentTarget as HTMLInputElement; if (this.readOnly || isDisabled(input)) { this.restore(input); return; } this.update(rating); }
}
/** Aggregate score with fractional fill; this component has no form controls. */
@Component({selector: 'hw-rating-display', standalone: true, template: `<div class="hw-rating-display" role="img" [attr.aria-label]="texts.call('getValueLabel', getValueLabel, [score, total])"><span class="hw-rating-stars" aria-hidden="true">@for (star of stars; track star) {<span class="hw-rating-star">★<span class="hw-rating-fill" [style.--hw-rating-fill]="fill(star) + '%'"></span></span>}</span>@if (showValue) {<span class="hw-rating-score" aria-hidden="true">{{ score }}/{{ total }}</span>}</div>`})
export class HwRatingDisplayComponent {
  @Input() value = 0;
  @Input() max = 5;
  @Input({transform: booleanAttribute}) showValue = true;
  /** The whole text alternative of the display, for example the subject and its score. */
  @Input({required: true}) getValueLabel!: string | ((value: number, max: number) => string);
  protected readonly texts = new HwTexts('hw-rating-display');
  protected get total() { return normalizeRatingMax(this.max); }
  protected get score() { return normalizeRatingValue(this.value, this.total); }
  protected get stars() { return Array.from({length: this.total}, (_, index) => index); }
  protected fill(index: number) { return Math.min(1, Math.max(0, this.score - index)) * 100; }
}
