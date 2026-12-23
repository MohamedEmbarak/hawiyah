import { booleanAttribute, Component, ElementRef, EventEmitter, forwardRef, Input, Output, ViewChild } from '@angular/core';
import type { AfterViewInit, OnChanges, SimpleChanges, TemplateRef } from '@angular/core';
import { NG_VALIDATORS, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { AbstractControl, ValidationErrors, Validator } from '@angular/forms';
import { formatCalendarDate, getDateViolation, isCalendarDateSupported, isDateInRange, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from '@hawiyah/core';
import type { CalendarDayState, CalendarSystem, DateViolation, Direction, HeadingLevel, WeekdayFormat } from '@hawiyah/core';
import { getRefusalRule, hasText, isDisabled, normalizeHeadingLevel } from '@hawiyah/core/internal';
import { setConstraintValidity } from './platform';
import { HW_TEXT_OWNER, HwTexts } from './text';
import { HwDialogComponent } from './dialog';
import { fieldDescriptionIds, fieldLabel } from './field-templates';
import { HwCalendarComponent, messageParts } from './calendar';
import { HwExpandedValueControl } from './value-control';

@Component({selector: 'hw-date-picker', exportAs: 'hwDatePicker', standalone: true, imports: [HwDialogComponent, HwCalendarComponent], viewProviders: [{provide: HW_TEXT_OWNER, useValue: 'hw-date-picker'}], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwDatePickerComponent), multi: true}, {provide: NG_VALIDATORS, useExisting: forwardRef(() => HwDatePickerComponent), multi: true}], template: `<div class="hw-field hw-date-picker" [attr.data-months]="visibleMonths === 2 ? 2 : null">${fieldLabel}<div class="hw-date-picker-control"><input #dateInput class="hw-input" [attr.data-size]="size" [attr.data-variant]="variant" type="text" [attr.placeholder]="placeholder || null" [id]="controlId" [value]="displayedDate" aria-haspopup="dialog" [attr.aria-controls]="controlId + '-dialog'" [min]="min" [max]="max" [disabled]="disabled" [readOnly]="readOnly" [required]="required" [attr.form]="form" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="labelledBy" [attr.aria-describedby]="dateDescriptionIds" [attr.aria-invalid]="invalid || violation ? true : null" (input)="edit($any($event.target).value)" (keydown)="inputKeydown($event)" (focus)="beginEditing(); focusEvents.emit($event)" (blur)="endEditing($event)"><button #trigger class="hw-button hw-date-picker-trigger" type="button" [disabled]="disabled || readOnly" aria-haspopup="dialog" [attr.aria-expanded]="pickerOpen" [attr.aria-controls]="controlId + '-dialog'" [attr.aria-label]="texts.need('openLabel', openLabel)" (click)="openCalendar(trigger)"><span class="hw-date-picker-icon" aria-hidden="true"></span></button></div><input type="hidden" [name]="name" [attr.form]="form" [value]="canonicalValue" [disabled]="disabled"><output class="hw-sr-only hw-date-picker-value" [id]="controlId + '-formatted'" [attr.for]="controlId" [hidden]="!formattedDate" aria-live="polite" aria-atomic="true">{{ formattedDate }}</output><hw-dialog #dialog (openChange)="pickerOpen = $event" [title]="texts.need('calendarLabel', calendarLabel) ?? ''" [titleId]="controlId + '-dialog-title'" [closeLabel]="closeLabel" [headingLevel]="headingLevel">@if (calendarSwitchable) {<div class="hw-calendar-options"><div class="hw-calendar-system hw-calendar-switch" role="radiogroup" [attr.aria-label]="texts.need('calendarSystemLabel', calendarSystemLabel, 'calendarSwitchable is true')" [attr.data-calendar]="system"><label><input type="radio" [name]="controlId + '-calendar-system'" form="" value="gregory" [checked]="system === 'gregory'" [disabled]="disabled || readOnly" (change)="switchCalendar('gregory')"><span>{{ texts.need('gregorianLabel', gregorianLabel, 'calendarSwitchable is true') }}</span></label><label><input type="radio" [name]="controlId + '-calendar-system'" form="" value="islamic-umalqura" [checked]="system === 'islamic-umalqura'" [disabled]="disabled || readOnly" (change)="switchCalendar('islamic-umalqura')"><span>{{ texts.need('hijriLabel', hijriLabel, 'calendarSwitchable is true') }}</span></label></div></div>}<hw-calendar #pickerCalendar [controlId]="controlId + '-calendar'" [label]="calendarLabel" [value]="canonicalValue" [min]="min" [max]="max" [locale]="locale" [calendar]="system" [weekStartsOn]="weekStartsOn" [dir]="dir" [headingLevel]="monthLevel" [disabled]="disabled || readOnly" [previousLabel]="previousLabel" [nextLabel]="nextLabel" [monthLabel]="monthLabel" [yearLabel]="yearLabel" [visibleMonths]="visibleMonths" [weekdayFormat]="weekdayFormat" [supportedRangeLabel]="supportedRangeLabel" [unsupportedMessage]="unsupportedMessage" [isDateDisabled]="isDateDisabled" [disabledDates]="disabledDates" [disabledWeekdays]="disabledWeekdays" [unavailableMessage]="unavailableMessage" [getUnavailableMessage]="getUnavailableMessage" [loading]="loading" [loadingMessage]="loadingMessage" [getDayLabel]="getDayLabel" [dayTemplate]="dayTemplate" (valueChange)="selected($event)"><ng-content select="[hwCalendarFooter]" ngProjectAs="[hwCalendarFooter]" /></hw-calendar></hw-dialog>@if (hint) {<p class="hw-hint" [id]="decorationId + '-hint'">{{ hint }}</p>}@if (shownError) {<p class="hw-error" [id]="decorationId + '-error'" [attr.role]="error ? null : 'alert'">@if (error) {<ng-container>{{ error }}</ng-container>} @else {@for (part of validationMessageParts; track $index) {@if (part.date) {<bdi dir="ltr">{{ part.text }}</bdi>} @else {<ng-container>{{ part.text }}</ng-container>}}}</p>}</div>`})
export class HwDatePickerComponent extends HwExpandedValueControl<string> implements OnChanges, AfterViewInit, Validator {
  @Input() size: 'sm' | 'md' | 'lg' = 'md'; @Input() variant: 'outline' | 'filled' = 'outline';
  override value = ''; protected emptyValue() { return ''; } @Input() min = ''; @Input() max = ''; /** The calendar of the field. Without it the one of provideHawiyah until the reader chooses, else the Gregorian. */ @Input() calendar?: CalendarSystem; @Input() weekStartsOn = 0; @Input() dir?: Direction; @ViewChild('dialog') private dialog?: HwDialogComponent; @ViewChild('pickerCalendar') private pickerCalendar?: HwCalendarComponent; @Output() readonly calendarChange = new EventEmitter<CalendarSystem>();
  @ViewChild('dateInput') private dateInput?: ElementRef<HTMLInputElement>;
  /** Level of the dialog title, 1 to 6; the month heading is one level below it. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get monthLevel() { return normalizeHeadingLevel(this.headingLevel, 2, 1); }
  protected readonly texts = new HwTexts('hw-date-picker');
  protected get system(): CalendarSystem { return this.texts.shared('calendar', this.calendar) ?? 'gregory'; }
  // Not while the view of the application is being rendered: its form reads the new state in the next render. Another language is no news for the form.
  constructor() { super(); this.texts.watch(calendar => queueMicrotask(() => { this.syncValidity(calendar && !this.calendar); this.changeDetector.markForCheck(); })); }
  /** Field label. Required unless aria-label, aria-labelledby or a surrounding hw-field names the input. */
  @Input() override label = '';
  override ngDoCheck() { super.ngDoCheck(); if (!this.named) this.texts.need('label', this.label); }
  /** BCP 47 tag handed to Intl for the formatted date and the calendar. There is no default: without it the typed ISO date is shown as typed, no formatted date is announced and the calendar is empty. */
  @Input() locale = '';
  /** Null, with one development warning, while the application has not supplied a locale. No core helper is called then. */
  private get language(): string | null { return this.texts.need('locale', this.locale); }
  /** Dialog title and accessible name of the calendar inside it. */
  @Input() calendarLabel = '';
  /** Accessible names of the trigger, the dialog close button and the month buttons. */
  @Input() openLabel = ''; @Input() closeLabel = ''; @Input() previousLabel = ''; @Input() nextLabel = '';
  /** False hides the Gregorian/Hijri switch; its three texts are then not asked for. */
  @Input({transform: booleanAttribute}) calendarSwitchable = true;
  /** Accessible name of the switch, and the text of its two options. Required while the switch is shown. */
  @Input() calendarSystemLabel = ''; @Input() gregorianLabel = ''; @Input() hijriLabel = '';
  /** Name of the supported-range information shown with the Umm al-Qura calendar and lead-in of its tooltip. */
  @Input() supportedRangeLabel = '';
  /** Names of a select for the month and of one for the year in the calendar. The two are shown when both names are given. */
  @Input() monthLabel = ''; @Input() yearLabel = '';
  /** One month in the dialog, or two side by side. */
  @Input() visibleMonths: 1 | 2 = 1;
  /** Length of the weekday names above the days (default 'short'). A screen reader always gets the full names. */
  @Input() weekdayFormat?: WeekdayFormat;
  /** Content below the number of a day. It is not interactive and no part of the name of the day. */
  @Input() dayTemplate?: TemplateRef<{$implicit: CalendarDayState}>;
  /** Validation message for malformed or out-of-range typed input. */
  @Input({required: true}) invalidMessage = '';
  /** Message when the date cannot be shown in the Umm al-Qura calendar. The application may build it from UMALQURA_MIN_DATE and UMALQURA_MAX_DATE. */
  @Input() unsupportedMessage = '';
  /** Optional predicate for days that cannot be chosen; value is the ISO date. It runs while rendering, on the server too, and must be pure. */
  @Input() isDateDisabled?: (value: string) => boolean;
  /** Days that cannot be chosen, beside those of isDateDisabled: Gregorian ISO dates, and days of the week from 0 for Sunday. */
  @Input() disabledDates?: readonly string[]; @Input() disabledWeekdays?: readonly number[];
  /** Why a date cannot be chosen: the error of a typed one, and what the calendar says about a day. `{date}` stands for the full date. Required as soon as a day can be unavailable. */
  @Input() unavailableMessage = '';
  /** The reason for one date. It is used instead of unavailableMessage when it returns a text. */
  @Input() getUnavailableMessage?: (value: string) => string;
  /** The application still looks up which days are free: no day can be chosen, and loadingMessage says so. */
  @Input({transform: booleanAttribute}) loading = false; @Input() loadingMessage = '';
  /** Optional accessible name of a day button of the calendar; value is the ISO date, and day its state. */
  @Input() getDayLabel?: string | ((value: string, day: CalendarDayState) => string);
  /** Optional format hint. No placeholder attribute is rendered without it. */
  @Input() placeholder = '';
  private draft = ''; protected pickerOpen = false; private editing = false;
  private validatorChanged: () => void = () => {};
  protected get canonicalValue() { return isDateInRange(this.value) ? this.value : ''; }
  protected get formattedDate(): string { const { language, system } = this; return language && this.canonicalValue && isCalendarDateSupported(this.canonicalValue, system) ? formatCalendarDate(this.canonicalValue, {locale: language, calendar: system, dateStyle: 'full'}) : ''; }
  protected get displayedDate(): string { const { language, system } = this; return !this.editing && this.draft && !this.violation && isCalendarDateSupported(this.draft, system) && language ? formatCalendarDate(this.draft, {locale: language, calendar: system, dateStyle: 'medium'}) : this.draft; }
  protected beginEditing(): void { if (!this.blocked) { this.dateInput!.nativeElement.value = this.draft; this.dateInput!.nativeElement.select(); this.editing = true; } }
  protected endEditing(event: FocusEvent): void { this.editing = false; this.touch(); this.blurEvents.emit(event); }
  /** The application's ids, the formatted date while it is shown, then the field's ids, the hint and the error. */
  protected get dateDescriptionIds(): string | null { return fieldDescriptionIds(this.ariaDescribedby, this.formattedDate && `${this.controlId}-formatted`, this.descriptionIds); }
  /** The one error element holds the application's error, else the message of the violated constraint. */
  protected override get shownError(): string { return this.error || this.validationMessage; }
  protected get validationMessageParts() { return messageParts(this.validationMessage); }
  private get unsupportedDate() { return this.violation === 'unsupported'; }
  /** Which constraint the typed date violates. Validation never depends on the message text. */
  private get violation(): DateViolation { return getDateViolation(this.draft, {min: this.min || undefined, max: this.max || undefined, calendar: this.system, ...(this.loading ? {} : this.refusal)}); }
  /** Whether a typed date is free is known when the application has looked it up. */
  private get refusal() { return {isDateDisabled: this.isDateDisabled, disabledDates: this.disabledDates, disabledWeekdays: this.disabledWeekdays}; }
  private get unavailableText(): string | null {
    const own = this.getUnavailableMessage?.(this.draft); if (hasText(own)) return own!;
    const {language, system, draft} = this, text = this.texts.need('unavailableMessage', this.unavailableMessage, getRefusalRule(this.refusal));
    return text && language ? this.texts.fill('unavailableMessage', text, {date: formatCalendarDate(draft, {locale: language, calendar: system, dateStyle: 'full'})}) : text;
  }
  /** The application's message for the violated constraint, or '' when it supplied none. */
  private get validationMessage(): string {
    const violation = this.violation;
    return (violation === 'invalid' ? this.texts.need('invalidMessage', this.invalidMessage) : violation === 'unsupported' ? this.texts.need('unsupportedMessage', this.unsupportedMessage) : violation === 'unavailable' ? this.unavailableText : null) ?? '';
  }
  validate(control: AbstractControl): ValidationErrors | null {
    if (this.disabled || control.disabled || this.readOnly) return null;
    if (this.required && !this.draft) return {required: true};
    if (this.unsupportedDate) return {calendarUnsupported: {calendar: this.system, min: UMALQURA_MIN_DATE, max: UMALQURA_MAX_DATE, actual: this.draft}};
    if (this.violation === 'unavailable') return {calendarUnavailable: {actual: this.draft}};
    return this.violation ? {calendarDate: {actual: this.draft, min: this.min, max: this.max}} : null;
  }
  registerOnValidatorChange(fn: () => void): void { this.validatorChanged = fn; }
  private syncValidity(rules = true): void {
    setConstraintValidity(this.dateInput?.nativeElement, !this.disabled && !!this.violation, this.validationMessage);
    this.dialog?.dialog?.nativeElement.setAttribute('id', `${this.controlId}-dialog`);
    if (rules) this.validatorChanged();
    if (this.submissionInvalid && this.dateInput?.nativeElement.validity.valid) this.submissionInvalid = false;
  }
  protected override afterReset() { this.draft = this.value; this.editing = false; this.dialog?.close(); this.syncValidity(); }
  protected override syncDom() { const input = this.dateInput?.nativeElement; if (input) input.value = this.displayedDate; }
  private get blocked() { return this.disabled || this.readOnly || !this.dateInput || isDisabled(this.dateInput.nativeElement); }
  ngAfterViewInit(): void { this.syncValidity(); }
  protected edit(value: string): void {
    if (this.blocked) return;
    this.draft = value; if (!value || isDateInRange(value)) super.update(value); this.syncValidity();
    // Enter can follow before Angular renders, as from a barcode scanner: a form reads the date in the hidden input.
    this.changeDetector.detectChanges();
  }
  protected override update(value: string): void { if (this.disabled || this.readOnly || value && !isDateInRange(value)) return; this.draft = value; super.update(value); this.syncValidity(); }
  protected inputKeydown(event: KeyboardEvent) { if (!event.defaultPrevented && !event.isComposing && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.key === 'ArrowDown' && !this.blocked) { event.preventDefault(); this.openCalendar(this.dateInput!.nativeElement); } }
  protected openCalendar(trigger: HTMLElement) { if (this.blocked) return; this.dialog?.show(trigger); this.pickerCalendar?.focusSelected(); }
  protected switchCalendar(calendar: CalendarSystem) { if (this.blocked) return; this.calendar = calendar; this.syncValidity(); this.calendarChange.emit(calendar); this.changeDetector.markForCheck(); }
  protected selected(value: string) { if (this.blocked) return; this.update(value); this.touch(); this.dialog?.close(); }
  ngOnChanges(changes: SimpleChanges) { if (changes['value']) this.draft = this.value; if (this.disabled || this.readOnly) this.dialog?.close(); this.syncValidity(); }
  override setDisabledState(disabled: boolean) { super.setDisabledState(disabled); if (disabled) this.dialog?.close(); this.syncValidity(); }
  override writeValue(value: string | null) { super.writeValue(value); this.draft = this.value; if (!value) this.dialog?.close(); this.syncValidity(); }
}
