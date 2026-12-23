import { Component, Input } from '@angular/core';
import type { FeedbackStatus, FeedbackValue, Option } from '@hawiyah/core';
import { HwIconComponent } from './icon';
import { HwTextareaComponent } from './textarea';
import { injectId } from './ids';
import { answerStep, HwAnswerRoot, sendingThanks } from './sending';
import { HwTexts } from './text';

export type HwFeedbackStatus = FeedbackStatus;
export type HwFeedbackValue = FeedbackValue;
/** The compiler of Angular reads this function, but no arrow function. */
function choice(helpful: string, icon: string, label: string): string { return `<button type="button" class="hw-button" data-variant="secondary" data-size="md" [disabled]="disabled" [attr.aria-disabled]="busy || null" [attr.aria-pressed]="value.helpful === ${helpful}" (click)="choose(${helpful})"><hw-icon class="hw-feedback-icon" name="${icon}" /><span class="hw-feedback-label">{{ texts.need('${label}', ${label}) }}</span></button>`; }
/** A named group with two pressed-state choices, then a comment field and a submit button once a choice exists. Nothing is
 * sent anywhere: (valueChange) reports each change of the value and (feedback) the value at submit. An aria-label or
 * aria-labelledby written on the host names the group in place of `label`; the host keeps none of them. */
@Component({selector: 'hw-feedback', exportAs: 'hwFeedback', standalone: true, imports: [HwIconComponent, HwTextareaComponent], template: `<div class="hw-feedback" role="group" [attr.data-choice-variant]="choiceVariant === 'text' ? null : choiceVariant" [attr.data-status]="shownStatus" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby ?? (!ariaLabel && label && !place ? id + '-label' : null)" [attr.aria-describedby]="ariaDescribedby">@if (!place) {@if (question; as text) {<p [id]="id + '-label'">{{ text }}</p>}<div class="hw-feedback-actions">${choice('true', 'thumbs-up', 'yesLabel')}${choice('false', 'thumbs-down', 'noLabel')}</div>@if (value.helpful !== null) {${answerStep('hw-feedback-comment')}}}${sendingThanks}<ng-content /></div>`})
export class HwFeedbackComponent extends HwAnswerRoot<HwFeedbackValue> {
  @Input() choiceVariant: 'text' | 'icon' | 'icon-text' = 'text';
  /** The two answers. `label` is the question, which also names the group. */
  @Input() yesLabel = ''; @Input() noLabel = '';
  /** Optional reasons offered after each answer, as checkboxes before the comment field; while either list is given the value
   * carries `reasons`, emptied when the answer changes. */
  @Input() yesReasons: readonly Option[] = []; @Input() noReasons: readonly Option[] = [];
  /** helpful is null until an answer is chosen. */
  @Input() override value: HwFeedbackValue = {helpful: null, comment: ''};
  protected readonly texts = new HwTexts('hw-feedback');
  protected readonly parts = '.hw-feedback-actions, .hw-feedback-comment';
  protected readonly id = injectId('hw-feedback');
  /** Moves the focus to the first of the two answers, or to the thanks that stand in their place. */
  focus(options?: FocusOptions): void { this.root.querySelector<HTMLElement>('.hw-feedback-actions button, .hw-feedback-success')?.focus(options); }
  protected get reasons(): readonly Option[] { return this.value.helpful === null ? [] : (this.value.helpful ? this.yesReasons : this.noReasons) ?? []; }
  protected get question(): string | null { return this.ariaLabel || this.ariaLabelledby ? this.label || null : this.texts.need('label', this.label); }
  protected choose(helpful: boolean): void { if (!this.waits && this.value.helpful !== helpful) this.change(this.yesReasons?.length || this.noReasons?.length ? {...this.value, helpful, reasons: []} : {...this.value, helpful}); }
}
