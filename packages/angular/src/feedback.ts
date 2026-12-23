import { booleanAttribute, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { toggleOption } from '@hawiyah/core/internal';
import type { FeedbackValue, Option } from '@hawiyah/core';
import { HwTextareaComponent } from './textarea';
import { HwNamedRoot } from './root-name';
import { injectId } from './ids';
import { HwTexts } from './text';

export type HwFeedbackValue = FeedbackValue;
/** A named group with two pressed-state choices, then a comment field and a submit button once a choice exists. Nothing is
 * sent anywhere: (valueChange) reports each change of the value and (feedback) the value at submit. An aria-label or
 * aria-labelledby written on the host names the group in place of `label`; the host keeps none of them. */
@Component({selector: 'hw-feedback', exportAs: 'hwFeedback', standalone: true, imports: [HwTextareaComponent], template: `<div class="hw-feedback" role="group" [attr.data-choice-variant]="choiceVariant" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby ?? (!ariaLabel && label ? id + '-label' : null)" [attr.aria-describedby]="ariaDescribedby">@if (question; as text) {<p [id]="id + '-label'">{{ text }}</p>}<div class="hw-feedback-actions"><button #answer type="button" class="hw-button" data-variant="secondary" data-size="md" [disabled]="disabled" [attr.aria-pressed]="value.helpful === true" (click)="choose(true)"><span class="hw-icon hw-feedback-icon" data-icon="thumbs-up" aria-hidden="true"></span><span class="hw-feedback-label">{{ texts.need('yesLabel', yesLabel) }}</span></button><button type="button" class="hw-button" data-variant="secondary" data-size="md" [disabled]="disabled" [attr.aria-pressed]="value.helpful === false" (click)="choose(false)"><span class="hw-icon hw-feedback-icon" data-icon="thumbs-down" aria-hidden="true"></span><span class="hw-feedback-label">{{ texts.need('noLabel', noLabel) }}</span></button></div>@if (value.helpful !== null) {<div class="hw-feedback-comment">@if (reasons.length) {<fieldset class="hw-field hw-feedback-reasons" [disabled]="disabled">@if (texts.need('reasonsLabel', reasonsLabel, 'the current answer has reasons'); as legend) {<legend class="hw-label">{{ legend }}</legend>}@for (option of reasons; track option.value) {<label class="hw-choice"><input class="hw-checkbox" type="checkbox" [value]="option.value" [checked]="!!value.reasons?.includes(option.value)" [disabled]="!!option.disabled" (change)="reason(option.value, $any($event.target).checked)" />{{ option.label }}</label>}</fieldset>}<hw-textarea [label]="texts.need('commentLabel', commentLabel) ?? ''" [value]="value.comment" [disabled]="disabled" (valueChange)="comment($event)" /><button type="button" class="hw-button" data-variant="primary" data-size="md" [disabled]="disabled" (click)="submit()">{{ texts.need('submitLabel', submitLabel) }}</button></div>}<p role="status">{{ sent ? texts.need('successMessage', successMessage) : '' }}</p><ng-content /></div>`})
export class HwFeedbackComponent extends HwNamedRoot {
  @Input() choiceVariant: 'text' | 'icon' | 'icon-text' = 'text';
  /** The two answers; the label of the comment field and the text of the submit button, shown once an answer exists; the status text after a submit. `label` is the question, which also names the group. */
  @Input() yesLabel = ''; @Input() noLabel = ''; @Input() commentLabel = ''; @Input() submitLabel = ''; @Input({required: true}) successMessage = '';
  /** Optional reasons offered after each answer, as checkboxes before the comment field; while either list is given the value
   * carries `reasons`, emptied when the answer changes. `reasonsLabel`, the legend, is required while the current answer has reasons. */
  @Input() yesReasons: readonly Option[] = []; @Input() noReasons: readonly Option[] = []; @Input() reasonsLabel = '';
  protected readonly texts = new HwTexts('hw-feedback');
  protected get reasons(): readonly Option[] { return this.value.helpful === null ? [] : (this.value.helpful ? this.yesReasons : this.noReasons) ?? []; }
  /** helpful is null until an answer is chosen. */
  @Input() value: HwFeedbackValue = {helpful: null, comment: ''};
  @Input({transform: booleanAttribute}) disabled = false;
  @Output() readonly valueChange = new EventEmitter<HwFeedbackValue>();
  /** The value when the reader submits. */
  @Output() readonly feedback = new EventEmitter<HwFeedbackValue>();
  protected readonly id = injectId('hw-feedback');
  @ViewChild('answer') private answer?: ElementRef<HTMLButtonElement>;
  /** Moves the focus to the first of the two answers. */
  focus(options?: FocusOptions): void { this.answer?.nativeElement.focus(options); }
  protected sent = false;
  protected get question(): string | null { return this.ariaLabel || this.ariaLabelledby ? this.label || null : this.texts.need('label', this.label); }
  private change(value: HwFeedbackValue): void { this.sent = false; this.value = value; this.valueChange.emit(value); }
  protected choose(helpful: boolean): void { if (!this.disabled && this.value.helpful !== helpful) this.change(this.yesReasons?.length || this.noReasons?.length ? {...this.value, helpful, reasons: []} : {...this.value, helpful}); }
  protected reason(value: string, checked: boolean): void { if (!this.disabled) this.change({...this.value, reasons: toggleOption(this.reasons, this.value.reasons, value, checked)}); }
  protected comment(comment: string): void { if (!this.disabled && comment !== this.value.comment) this.change({...this.value, comment}); }
  protected submit(): void { if (this.disabled) return; this.feedback.emit(this.value); this.sent = true; }
}
