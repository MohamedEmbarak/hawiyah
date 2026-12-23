import { ChangeDetectorRef, Component, inject, Input, ViewChild } from '@angular/core';
import type { OnInit } from '@angular/core';
import { observeFormReset } from '@hawiyah/core';
import type { HeadingLevel, Option, RatingFeedbackValue } from '@hawiyah/core';
import { getGroupControl, keepReasons, normalizeHeadingLevel, sameAnswer } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { observeHost } from './platform';
import { HwRatingComponent } from './rating';
import { answerStep, HwAnswerRoot, sendingThanks } from './sending';
import { HwTextareaComponent } from './textarea';
import { HwTexts } from './text';

export type HwRatingFeedbackValue = RatingFeedbackValue;
/** A question about a service that is answered with stars. The first star opens the step with the reasons for it, a comment and
 * the button that sends: (valueChange) reports each change and (feedback) the whole answer. A star alone sends nothing.
 * Content marked hwRatingFeedbackSummary says what others have said, for example hw-rating-display with the average and the
 * number of votes as text: it is no part of the answer and stays when the thanks take the place of the question. */
@Component({selector: 'hw-rating-feedback', exportAs: 'hwRatingFeedback', standalone: true, imports: [HwIconComponent, HwRatingComponent, HwTextareaComponent], template: `<section class="hw-rating-feedback" [attr.data-status]="shownStatus" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby ?? (!ariaLabel && label && !place ? id + '-title' : null)" [attr.aria-describedby]="ariaDescribedby">${sendingThanks}@if (!place) {@if (texts.need('label', label); as text) {${headingTemplate('titleLevel', '{{ text }}', ` [id]="id + '-title'"`)}}@if (description) {<p class="hw-rating-feedback-description" [id]="id + '-description'">{{ description }}</p>}}<div class="hw-rating-feedback-summary"><ng-content select="[hwRatingFeedbackSummary]" /></div>@if (!place) {<hw-rating [label]="label" [aria-describedby]="description ? id + '-description' : null" [value]="value.rating" [max]="max" [name]="name" [getRatingLabel]="ratingLabel" [disabled]="disabled" [readOnly]="busy" />@if (value.rating > 0) {${answerStep('hw-rating-feedback-comment')}}}<ng-content /></section>`})
export class HwRatingFeedbackComponent extends HwAnswerRoot<HwRatingFeedbackValue> implements OnInit {
  /** The question. It is the heading of the section and the name of the stars. */
  @Input({required: true}) override label = '';
  @Input() headingLevel: HeadingLevel = 2;
  /** A sentence below the question, for example what the answer is used for. It also describes the stars. */
  @Input() description = '';
  /** The number of stars. */
  @Input() max = 5;
  /** Name of the stars in a form. */
  @Input() name = '';
  /** Accessible name of each star. */
  @Input() getRatingLabel?: string | ((value: number, max: number) => string);
  /** The reasons offered for a rating, as checkboxes before the comment. With it the value carries `reasons`; another rating
   * keeps the ones that it offers too. */
  @Input() getReasons?: (rating: number) => readonly Option[] | undefined;
  /** rating is 0 until a star is chosen. */
  @Input() override value: HwRatingFeedbackValue = {rating: 0, comment: ''};
  protected readonly texts = new HwTexts('hw-rating-feedback');
  protected readonly parts = '.hw-rating, .hw-rating-feedback-comment';
  private readonly generatedId = injectId('hw-rating-feedback');
  private readonly changes = inject(ChangeDetectorRef);
  private initial!: HwRatingFeedbackValue;
  constructor() { super(); observeHost(host => observeFormReset(host, () => this.resetFromForm())); }
  ngOnInit(): void { this.initial = this.value; }
  /** Moves the focus to the chosen star, else to the first one, or to the thanks that stand in their place. */
  focus(options?: FocusOptions): void { const stars = this.root.querySelector('.hw-rating'); (stars ? getGroupControl(stars) : this.root.querySelector<HTMLElement>('.hw-feedback-success'))?.focus(options); }
  protected get id(): string { return this.root.id || this.generatedId; }
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  protected get reasons(): readonly Option[] { return (this.value.rating > 0 && this.getReasons?.(this.value.rating)) || []; }
  protected readonly ratingLabel = (value: number, max: number): string => this.texts.call('getRatingLabel', this.getRatingLabel, [value, max]) ?? '';
  /** The stars show what this component holds: like a form control they tell a choice, and take none from a reset. */
  @ViewChild(HwRatingComponent) private set stars(stars: HwRatingComponent | undefined) {
    stars?.registerOnChange(rating => { if (this.value.rating !== rating) this.change({...this.value, rating, ...(this.getReasons && {reasons: keepReasons(this.getReasons(rating), this.value.reasons)})}); });
  }
  /** The value held after the first inputs is what a native reset restores, and the question comes back with it. */
  private resetFromForm(): void { this.takeBack(); if (!sameAnswer(this.value, this.initial)) this.change(this.initial); this.changes.markForCheck(); }
}
