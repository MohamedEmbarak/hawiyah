// What hw-feedback and hw-rating-feedback do alike: an answer waits, is on its way, has failed, or is thanked for.
// Internal: not exported from public-api.ts.
import { booleanAttribute, Directive, ElementRef, EventEmitter, inject, Input, Output, ViewChild } from '@angular/core';
import type { AfterViewChecked, OnChanges, SimpleChanges } from '@angular/core';
import { announce } from '@hawiyah/core';
import type { FeedbackStatus, Option } from '@hawiyah/core';
import { focusedBeside, getGroupControl, prepareAnnouncer, toggleOption } from '@hawiyah/core/internal';
import { injectIsBrowser } from './platform';
import { HwNamedRoot } from './root-name';
import { HwTextareaComponent } from './textarea';

const paragraph = `@if (texts.need('successMessage', successMessage); as text) {<p class="hw-feedback-success" tabindex="-1"><hw-icon name="checkmark-circle-02" /> {{ text }}</p>}`;
/** The thanks. The status element is in the page from the first render, so that what comes into it is announced. */
export const sendingThanks = `@if (place === 'focus') {${paragraph}}<div role="status">@if (place === 'status') {${paragraph}}</div>`;
/** The place of the alert is below the button that sends. */
const alert = `@if (state === 'error') {@if (texts.need('errorMessage', errorMessage, 'status is "error"'); as text) {<p class="hw-error" role="alert">{{ text }}</p>}}`;
const reasons = `@if (reasons.length) {<fieldset class="hw-field hw-feedback-reasons" [disabled]="disabled">@if (texts.need('reasonsLabel', reasonsLabel, 'the current answer has reasons'); as legend) {<legend class="hw-label">{{ legend }}</legend>}@for (option of reasons; track option.value) {<label class="hw-choice"><input class="hw-checkbox" type="checkbox" [value]="option.value" [checked]="!!value.reasons?.includes(option.value)" [disabled]="!!option.disabled" [attr.aria-disabled]="busy || null" (change)="reason(option.value, $any($event.target))" />{{ option.label }}</label>}</fieldset>}`;
/** The step after the choice: its reasons as checkboxes, a comment and the button that sends. A component that uses it imports
 * HwTextareaComponent. The compiler of Angular reads this function, but no arrow function. */
export function answerStep(name: string): string { return `<div class="${name}">${reasons}<hw-textarea [label]="texts.need('commentLabel', commentLabel) ?? ''" [value]="value.comment" [disabled]="disabled" [readOnly]="busy" /><button type="button" class="hw-button" data-variant="primary" data-size="md" [disabled]="disabled" [attr.aria-disabled]="busy || null" [attr.aria-busy]="busy || null" (click)="submit()">{{ texts.need('submitLabel', submitLabel) }}</button>${alert}</div>`; }

const holdsFocus = (element: Element | null) => !!element && element.contains(focusedBeside(element));
/** What an answer holds besides the choice itself. */
interface Answer { comment: string; reasons?: string[] }

@Directive()
export abstract class HwAnswerRoot<Value extends Answer> extends HwNamedRoot implements OnChanges, AfterViewChecked {
  /** The label of the comment field and the text of the button that sends, shown once an answer exists. */
  @Input() commentLabel = ''; @Input() submitLabel = '';
  /** Legend of the reasons; required while the current answer has reasons. */
  @Input() reasonsLabel = '';
  @Input({transform: booleanAttribute}) disabled = false;
  @Input() value!: Value;
  @Output() readonly valueChange = new EventEmitter<Value>();
  /** The value when the reader submits. */
  @Output() readonly feedback = new EventEmitter<Value>();
  /** The reasons offered for the current answer. */
  protected abstract get reasons(): readonly Option[];
  /** Where the answer is that (feedback) reported: the application sets it. Without it the thanks come right after the report. */
  @Input() status?: FeedbackStatus;
  /** What a screen reader hears once when `status` becomes "loading". Required then. */
  @Input() loadingMessage = '';
  /** The thanks, which replace the question and the answer. */
  @Input({required: true}) successMessage = '';
  /** Shown below the button while `status` is "error": the answer stays, and can be sent again. Required then. */
  @Input() errorMessage = '';
  /** What the thanks replace, as a selector. */
  protected abstract readonly parts: string;
  /** Where the thanks stand; nothing while the question and the answer are there. */
  protected place?: 'focus' | 'status';
  private reported = false; private settle?: () => void;
  private readonly browser = injectIsBrowser();
  protected readonly root: HTMLElement = inject(ElementRef).nativeElement;
  protected get state(): FeedbackStatus { return this.status ?? (this.reported ? 'success' : 'idle'); }
  /** For data-status: nothing while the application uses no `status` and nothing has been sent. */
  protected get shownStatus(): FeedbackStatus | null { return this.status ?? (this.reported ? 'success' : null); }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['status']) return;
    if (this.status) { this.reported = false; if (this.browser) prepareAnnouncer(); }
    const message = this.state === 'loading' && this.texts.need('loadingMessage', this.loadingMessage, 'status is "loading"');
    if (message && this.browser) announce(message);
    this.follow();
  }
  /** While the answer is on its way every control keeps its place and its focus, and a press waits. */
  protected get busy(): boolean { return this.state === 'loading' && !this.disabled; }
  protected get waits(): boolean { return this.disabled || this.busy; }
  protected change(value: Value): void { this.value = value; this.valueChange.emit(value); }
  protected reason(value: string, box: HTMLInputElement): void {
    if (this.waits) box.checked = !!this.value.reasons?.includes(value);
    else this.change({...this.value, reasons: toggleOption(this.reasons, this.value.reasons, value, box.checked)});
  }
  /** The comment field shows what this component holds: like a form control it tells a change, and takes none from a reset. */
  @ViewChild(HwTextareaComponent) private set field(field: HwTextareaComponent | undefined) {
    field?.registerOnChange(comment => { if (!this.waits && comment !== this.value.comment) this.change({...this.value, comment}); });
  }
  protected submit(): void {
    if (this.waits) return;
    this.feedback.emit(this.value);
    if (!this.status) { this.reported = true; this.follow(); }
  }
  /** The question comes back, unless the application says where the answer is. */
  protected takeBack(): void { this.reported = false; this.follow(); }
  /** Before the render, so that the focus is still found in the question and the answer. A reader who had it there gets it
   * back on the thanks and hears them so; for everybody else the status element says them. */
  private follow(): void {
    const sent = this.state === 'success'; if (sent === !!this.place) return;
    const replaced = () => [...this.root.querySelectorAll<HTMLElement>(this.parts)], thanks = () => this.root.querySelector<HTMLElement>('.hw-feedback-success');
    const returns = !sent && holdsFocus(thanks());
    this.place = sent ? replaced().some(holdsFocus) ? 'focus' : 'status' : undefined;
    this.settle = this.place === 'focus' ? () => thanks()?.focus() : returns ? () => { const [answers] = replaced(); if (answers) getGroupControl(answers)?.focus(); } : undefined;
  }
  ngAfterViewChecked(): void { const { settle } = this; this.settle = undefined; settle?.(); }
}
