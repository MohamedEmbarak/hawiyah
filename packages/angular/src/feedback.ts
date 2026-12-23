import { booleanAttribute, Component, EventEmitter, Input, Output } from '@angular/core';
import { toggleOption } from '@hawiyah/core/internal';
import type { FeedbackStatus, FeedbackValue, Option } from '@hawiyah/core';
import { HwIconComponent } from './icon';
import { HwTextareaComponent } from './textarea';
import { injectId } from './ids';
import { HwSendingRoot, sendingAlert, sendingThanks } from './sending';
import { HwTexts } from './text';

export type HwFeedbackStatus = FeedbackStatus;
export type HwFeedbackValue = FeedbackValue;
/** The compiler of Angular reads this function, but no arrow function. */
function choice(helpful: string, icon: string, label: string): string { return `<button type="button" class="hw-button" data-variant="secondary" data-size="md" [disabled]="disabled" [attr.aria-disabled]="busy || null" [attr.aria-pressed]="value.helpful === ${helpful}" (click)="choose(${helpful})"><hw-icon class="hw-feedback-icon" name="${icon}" /><span class="hw-feedback-label">{{ texts.need('${label}', ${label}) }}</span></button>`; }
const reasons = `@if (reasons.length) {<fieldset class="hw-field hw-feedback-reasons" [disabled]="disabled">@if (texts.need('reasonsLabel', reasonsLabel, 'the current answer has reasons'); as legend) {<legend class="hw-label">{{ legend }}</legend>}@for (option of reasons; track option.value) {<label class="hw-choice"><input class="hw-checkbox" type="checkbox" [value]="option.value" [checked]="!!value.reasons?.includes(option.value)" [disabled]="!!option.disabled" [attr.aria-disabled]="busy || null" (change)="reason(option.value, $any($event.target))" />{{ option.label }}</label>}</fieldset>}`;
/** A named group with two pressed-state choices, then a comment field and a submit button once a choice exists. Nothing is
 * sent anywhere: (valueChange) reports each change of the value and (feedback) the value at submit. An aria-label or
 * aria-labelledby written on the host names the group in place of `label`; the host keeps none of them. */
@Component({selector: 'hw-feedback', exportAs: 'hwFeedback', standalone: true, imports: [HwIconComponent, HwTextareaComponent], template: `<div class="hw-feedback" role="group" [attr.data-choice-variant]="choiceVariant === 'text' ? null : choiceVariant" [attr.data-status]="shownStatus" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby ?? (!ariaLabel && label && !place ? id + '-label' : null)" [attr.aria-describedby]="ariaDescribedby">@if (!place) {@if (question; as text) {<p [id]="id + '-label'">{{ text }}</p>}<div class="hw-feedback-actions">${choice('true', 'thumbs-up', 'yesLabel')}${choice('false', 'thumbs-down', 'noLabel')}</div>@if (value.helpful !== null) {<div class="hw-feedback-comment">${reasons}<hw-textarea [label]="texts.need('commentLabel', commentLabel) ?? ''" [value]="value.comment" [disabled]="disabled" [readOnly]="busy" (valueChange)="comment($event)" /><button type="button" class="hw-button" data-variant="primary" data-size="md" [disabled]="disabled" [attr.aria-disabled]="busy || null" [attr.aria-busy]="busy || null" (click)="submit()">{{ texts.need('submitLabel', submitLabel) }}</button>${sendingAlert}</div>}}${sendingThanks}<ng-content /></div>`})
export class HwFeedbackComponent extends HwSendingRoot {
  @Input() choiceVariant: 'text' | 'icon' | 'icon-text' = 'text';
  /** The two answers; the label of the comment field and the text of the submit button, shown once an answer exists. `label` is the question, which also names the group. */
  @Input() yesLabel = ''; @Input() noLabel = ''; @Input() commentLabel = ''; @Input() submitLabel = '';
  /** Optional reasons offered after each answer, as checkboxes before the comment field; while either list is given the value
   * carries `reasons`, emptied when the answer changes. `reasonsLabel`, the legend, is required while the current answer has reasons. */
  @Input() yesReasons: readonly Option[] = []; @Input() noReasons: readonly Option[] = []; @Input() reasonsLabel = '';
  protected readonly texts = new HwTexts('hw-feedback');
  protected readonly parts = '.hw-feedback-actions, .hw-feedback-comment';
  protected get reasons(): readonly Option[] { return this.value.helpful === null ? [] : (this.value.helpful ? this.yesReasons : this.noReasons) ?? []; }
  /** helpful is null until an answer is chosen. */
  @Input() value: HwFeedbackValue = {helpful: null, comment: ''};
  @Input({transform: booleanAttribute}) disabled = false;
  @Output() readonly valueChange = new EventEmitter<HwFeedbackValue>();
  /** The value when the reader submits. */
  @Output() readonly feedback = new EventEmitter<HwFeedbackValue>();
  protected readonly id = injectId('hw-feedback');
  /** Moves the focus to the first of the two answers, or to the thanks that stand in their place. */
  focus(options?: FocusOptions): void { this.root.querySelector<HTMLElement>('.hw-feedback-actions button, .hw-feedback-success')?.focus(options); }
  protected get question(): string | null { return this.ariaLabel || this.ariaLabelledby ? this.label || null : this.texts.need('label', this.label); }
  /** While the answer is on its way every control keeps its place and its focus, and a press waits. */
  protected get busy(): boolean { return this.state === 'loading' && !this.disabled; }
  private get waits(): boolean { return this.disabled || this.busy; }
  private change(value: HwFeedbackValue): void { this.value = value; this.valueChange.emit(value); }
  protected choose(helpful: boolean): void { if (!this.waits && this.value.helpful !== helpful) this.change(this.yesReasons?.length || this.noReasons?.length ? {...this.value, helpful, reasons: []} : {...this.value, helpful}); }
  protected reason(value: string, box: HTMLInputElement): void {
    if (this.waits) box.checked = !!this.value.reasons?.includes(value);
    else this.change({...this.value, reasons: toggleOption(this.reasons, this.value.reasons, value, box.checked)});
  }
  protected comment(comment: string): void { if (!this.waits && comment !== this.value.comment) this.change({...this.value, comment}); }
  protected submit(): void { if (this.waits) return; this.feedback.emit(this.value); this.report(); }
}
