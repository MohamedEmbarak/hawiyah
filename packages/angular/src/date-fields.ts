import { booleanAttribute, Component, forwardRef, Input, type AfterViewChecked, type OnChanges, type SimpleChanges } from '@angular/core';
import { NG_VALIDATORS, NG_VALUE_ACCESSOR, type AbstractControl, type ValidationErrors, type Validator } from '@angular/forms';
import { parseDateFields, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE, type CalendarSystem, type DateFieldPart, type DateFieldParts, type DateFieldsViolation } from '@hawiyah/core';
import { bindGroupLabel, DATE_FIELD_PARTS, getDateFieldAutocomplete, getDateFieldsState, isDisabled, normalizeDateFieldText, observeFieldFocus, rewriteInputText, splitDateMessage, type DateFieldsDraft, type DateFieldsState, type DateFieldsStateOptions } from '@hawiyah/core/internal';
import { HwExpandedValueControl } from './value-control';
import { groupFocus } from './field-templates';
import { observeHost, setConstraintValidity } from './platform';
import { HwTexts } from './text';

/** A known date, such as a birth date, typed as day, month and year. The value is the Gregorian ISO date in either
 * calendar, '' while the inputs are empty or hold no valid date. As a validator it reports `required`,
 * `dateIncomplete`, `calendarUnsupported` and `calendarDate`. */
@Component({
  selector: 'hw-date-fields', standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwDateFieldsComponent), multi: true }, { provide: NG_VALIDATORS, useExisting: forwardRef(() => HwDateFieldsComponent), multi: true }],
  template: `<fieldset class="hw-field hw-date-fields" [attr.data-size]="size" [attr.data-variant]="variant" [id]="controlId" [disabled]="disabled" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="labelledBy" [attr.aria-describedby]="descriptionIds" [attr.aria-invalid]="invalid" ${groupFocus}>
    @let shown = state;
    @if (label) {<legend class="hw-label" [class.hw-sr-only]="labelHidden">{{ label }}@if (required) {<span class="hw-required-marker" aria-hidden="true"> *</span>}</legend>}
    <div class="hw-date-fields-inputs">@for (part of partNames; track part) {<label class="hw-date-fields-part" [attr.data-part]="part">
      @if (partLabel(part); as text) {<span class="hw-label">{{ text }}</span>}
      <input class="hw-input" [attr.data-size]="size" [attr.data-variant]="variant" type="text" inputmode="numeric" [id]="controlId + '-' + part" [attr.form]="form" [readOnly]="readOnly" [attr.autocomplete]="partAutocomplete(part)" [attr.aria-required]="required || null" [attr.aria-invalid]="(reported ? shown.part === part : submissionInvalid) || null" [value]="shown.parts[part]"
        (input)="type(part, $any($event.target))" (compositionstart)="composing = true" (compositionend)="composing = false; type(part, $any($event.target))">
    </label>}</div>
    @if (name) {<input type="hidden" [name]="name" [attr.form]="form" [value]="shown.value">}
    @if (hint) {<p class="hw-hint" [id]="decorationId + '-hint'">{{ hint }}</p>}
    @if (error) {<p class="hw-error" [id]="decorationId + '-error'">{{ error }}</p>}
    @else if (shownError) {<p class="hw-error" [id]="decorationId + '-error'" role="alert">@for (text of messageParts; track $index) {@if (text.date) {<bdi dir="ltr">{{ text.text }}</bdi>} @else {<ng-container>{{ text.text }}</ng-container>}}</p>}
  </fieldset>`,
})
export class HwDateFieldsComponent extends HwExpandedValueControl<string> implements OnChanges, AfterViewChecked, Validator {
  override value = '';
  protected emptyValue(): string { return ''; }
  /** Name of the group. Required unless aria-label, aria-labelledby or a surrounding hw-field names it. */
  @Input() override label = '';
  /** Hides the legend visually; it stays the accessible name of the group. */
  @Input({ transform: booleanAttribute }) labelHidden = false;
  /** Visible labels of the three inputs. */
  @Input() dayLabel = '';
  @Input() monthLabel = '';
  @Input() yearLabel = '';
  /** Without it the calendar of provideHawiyah, else the Gregorian. */
  @Input() calendar?: CalendarSystem;
  /** Inclusive bounds, Gregorian ISO dates. A date outside them is reported with `invalidMessage`. */
  @Input() min = '';
  @Input() max = '';
  /** "bday" becomes the token of each input, in the Gregorian calendar only. */
  @Input() autocomplete = '';
  /** Required with `required`. */
  @Input() requiredMessage = '';
  @Input({ required: true }) incompleteMessage = '';
  @Input({ required: true }) invalidMessage = '';
  /** For a date outside the Umm al-Qura table. Required with that calendar. */
  @Input() unsupportedMessage = '';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() variant: 'outline' | 'filled' = 'outline';
  protected readonly texts = new HwTexts('hw-date-fields');
  private get system(): CalendarSystem { return this.texts.shared('calendar', this.calendar) ?? 'gregory'; }
  protected readonly partNames = DATE_FIELD_PARTS;
  protected composing = false;
  private draft?: DateFieldsDraft;
  // Shown once focus left the group with it, or after a failed submission; an unshown value is reported at once.
  private committed: DateFieldsViolation = '';
  private validatorChanged: () => void = () => {};

  constructor() {
    super();
    observeHost(host => observeFieldFocus(host, { leave: () => {
      if (this.readOnly) return;
      const { violation } = this.state; this.committed = violation === 'empty' ? '' : violation; this.changeDetector.markForCheck();
    } }));
    observeHost(host => bindGroupLabel(host.querySelector('fieldset')!, () => this.focus()));
    // Not while the view of the application is being rendered: its form reads the new state in the next render. Another language is no news for the form.
    this.texts.watch(calendar => queueMicrotask(() => { this.follow(); this.constrain(); if (calendar && !this.calendar) this.validatorChanged(); this.changeDetector.markForCheck(); }));
  }
  override ngDoCheck(): void { super.ngDoCheck(); if (!this.named) this.texts.need('label', this.label); }
  private get rules(): DateFieldsStateOptions { return { calendar: this.system, min: this.min || undefined, max: this.max || undefined, required: this.required, readOnly: this.readOnly }; }
  protected get state(): DateFieldsState { return getDateFieldsState(this.value, this.draft, this.rules); }
  protected get reported(): boolean { const { violation, unshown } = this.state; return violation !== '' && (this.submissionInvalid || unshown || this.committed === violation); }
  /** The application's message for the violated rule, or '' when it supplied none. */
  protected get message(): string {
    const { violation } = this.state;
    return (violation === 'empty' ? this.texts.need('requiredMessage', this.requiredMessage, 'required is set') : violation === 'incomplete' ? this.texts.need('incompleteMessage', this.incompleteMessage)
      : violation === 'invalid' ? this.texts.need('invalidMessage', this.invalidMessage) : violation === 'unsupported' ? this.texts.need('unsupportedMessage', this.unsupportedMessage, "calendar is 'islamic-umalqura'") : null) ?? '';
  }
  protected get messageParts() { return splitDateMessage(this.message); }
  protected override get shownError(): string { return this.error || (this.reported ? this.message : ''); }
  /** An error of the application names no input, so the group carries it; a violation is marked on the input to correct. */
  protected override get invalid(): true | null { return this.error || this.ariaInvalid || this.field?.invalid ? true : null; }
  protected partLabel(part: DateFieldPart): string | null { return this.texts.need(`${part}Label`, part === 'day' ? this.dayLabel : part === 'month' ? this.monthLabel : this.yearLabel); }
  protected partAutocomplete(part: DateFieldPart): string | null { return getDateFieldAutocomplete(this.autocomplete, part, this.system) ?? null; }
  private input(part: DateFieldPart): HTMLInputElement | undefined { return this.hostElement.querySelector<HTMLInputElement>(`[data-part="${part}"] input`) ?? undefined; }
  focus(): void { const day = this.input('day'); if (day && !isDisabled(day)) day.focus(); }

  // The inputs have no maxlength: the browser would cut a pasted ' 15' before the space is removed.
  protected type(part: DateFieldPart, input: HTMLInputElement): void {
    // A composed text is rewritten when its composition ends, so that the input method keeps its place.
    const typed = this.composing ? input.value : rewriteInputText(input, normalizeDateFieldText), shown = this.state.parts;
    if (typed === shown[part]) return;
    const parts = { ...shown, [part]: typed }, next = parseDateFields(parts, this.rules);
    if (next.violation !== this.committed) this.committed = '';
    this.write(parts, next.value);
    // Enter can follow before Angular renders, as from a barcode scanner: a form reads the date in the hidden input.
    this.changeDetector.detectChanges();
  }
  private write(parts: DateFieldParts, value: string): void {
    this.draft = { parts, value, calendar: this.system };
    if (value !== this.value) { this.value = value; this.onChange(value); this.valueChange.emit(value); }
    this.settle(); this.validatorChanged(); this.changeDetector.markForCheck();
  }
  protected override left(event: FocusEvent): void {
    if (!(event.currentTarget as Node).contains(event.relatedTarget as Node | null)) this.touch();
    super.left(event);
  }
  /** Texts that were no date before can be one under new rules, and the other way round. */
  private follow(): void {
    const { parts, value } = this.state;
    if (this.draft && parts === this.draft.parts && value !== this.value) this.write(this.draft.parts, value);
  }
  ngOnChanges(changes: SimpleChanges): void {
    // Another value of the application ends the draft, so that its texts do not return with a later value. The reader did not commit that value.
    if (changes['value'] && this.draft?.value !== this.value) { this.draft = undefined; this.committed = ''; }
    // The application is rendering: a value reported now would change what its view has already bound.
    if (this.draft && (changes['calendar'] || changes['min'] || changes['max'])) queueMicrotask(() => this.follow());
    this.validatorChanged();
  }
  // The rules only: the base class ends a failed submission after the render, and asks for the render that shows it.
  ngAfterViewChecked(): void { this.constrain(); }
  protected override settle(): void { this.constrain(); super.settle(); }
  private constrain(): void {
    const { part } = this.state;
    for (const name of DATE_FIELD_PARTS) setConstraintValidity(this.input(name), part === name, part === name ? this.message : '');
  }
  override writeValue(value: string | null): void { this.draft = undefined; this.committed = ''; super.writeValue(value); }
  protected override afterReset(): void { this.draft = undefined; this.committed = ''; this.validatorChanged(); }
  protected override syncDom(): void { const { parts } = this.state; for (const part of DATE_FIELD_PARTS) { const input = this.input(part); if (input) input.value = parts[part]; } }

  validate(control: AbstractControl): ValidationErrors | null {
    if (this.disabled || control.disabled || this.readOnly) return null;
    const { violation, part, parts, unshown } = this.state, actual = unshown ? this.value : parts;
    if (violation === 'empty') return { required: true };
    if (violation === 'incomplete') return { dateIncomplete: { part, actual } };
    if (violation === 'unsupported') return { calendarUnsupported: { calendar: this.system, min: UMALQURA_MIN_DATE, max: UMALQURA_MAX_DATE, actual } };
    return violation ? { calendarDate: { part, actual, min: this.min, max: this.max } } : null;
  }
  registerOnValidatorChange(fn: () => void): void { this.validatorChanged = fn; }
}
