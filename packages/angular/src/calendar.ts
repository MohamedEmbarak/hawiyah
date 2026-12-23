import { Component, ElementRef, EventEmitter, forwardRef, inject, Input, Output } from '@angular/core';
import type { OnChanges, SimpleChanges } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { formatCalendarDate, getCalendarMonth, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from '@hawiyah/core';
import type { CalendarSystem, Direction, HeadingLevel } from '@hawiyah/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import { HW_TEXT_OWNER, HwTexts } from './text';
import { HwTooltipComponent, HwTooltipTriggerDirective } from './tooltip';
import { headingTemplate } from './heading-template';
import { fieldEnd } from './field-templates';
import { HwExpandedValueControl } from './value-control';

/** A message in parts: an ISO date inside it is isolated as left-to-right text. */
export const messageParts = (message: string) => !message ? [] : message.split(/([0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2})/u).map(text => ({text, date: /^[0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2}$/u.test(text)}));
const emptyMonth: ReturnType<typeof getCalendarMonth> = {label: '', weekdays: [], days: [], previous: '', next: '', hasPrevious: false, hasNext: false};
@Component({selector: 'hw-calendar', exportAs: 'hwCalendar', standalone: true, imports: [HwTooltipComponent, HwTooltipTriggerDirective], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwCalendarComponent), multi: true}], template: `<div class="hw-field hw-calendar" [attr.dir]="dir || null">@if (language) {<div class="hw-calendar-toolbar"><button class="hw-button hw-calendar-prev" data-variant="ghost" type="button" [disabled]="disabled || !canPrevious" [attr.aria-label]="texts.need('previousLabel', previousLabel)" (click)="navigate(data.previous)"><span class="hw-icon" data-icon="arrow-left-01" data-directional="true" data-size="md" aria-hidden="true"></span></button><div class="hw-calendar-heading">${headingTemplate('titleLevel', '{{ data.label }}', ` [id]="controlId + '-month'" aria-live="polite"`)}@if (system === 'islamic-umalqura') {<hw-tooltip class="hw-calendar-info" [content]="rangeDescription" [tooltipId]="rangeTooltipId || controlId + '-range'"><span hwTooltipTrigger tabindex="0" role="img" class="hw-calendar-info-icon" [attr.aria-label]="texts.need('rangeLabel', rangeLabel, 'calendar is islamic-umalqura')">i</span></hw-tooltip>}</div><button class="hw-button hw-calendar-next" data-variant="ghost" type="button" [disabled]="disabled || !canNext" [attr.aria-label]="texts.need('nextLabel', nextLabel)" (click)="navigate(data.next)"><span class="hw-icon" data-icon="arrow-right-01" data-directional="true" data-size="md" aria-hidden="true"></span></button></div><table class="hw-calendar-grid" role="grid" [attr.aria-label]="ariaLabel || (labelledBy ? label || null : texts.need(nameInput, label))" [attr.aria-labelledby]="labelledBy" [attr.aria-describedby]="descriptionIds"><thead><tr>@for (weekday of data.weekdays; track $index) {<th scope="col">{{ weekday }}</th>}</tr></thead><tbody>@for (week of weeks; track week[0]?.value) {<tr>@for (day of week; track day.value) {<td role="gridcell" [attr.aria-selected]="day.selected"><button type="button" class="hw-calendar-day" [attr.data-date]="day.value" [attr.data-outside]="day.outside" [attr.data-selected]="day.selected" [attr.aria-current]="day.today ? 'date' : null" [attr.aria-label]="dateLabel(day.value)" [attr.aria-disabled]="readOnly || null" [tabIndex]="day.value === tabbable ? 0 : -1" [disabled]="disabled || day.disabled || unavailable(day.value)" (click)="select(day.value)" (keydown)="keydown($event, day.value)" (focus)="reach(day.value, day.outside)" (blur)="touch()">{{ day.label }}</button></td>}</tr>}</tbody></table><p class="hw-sr-only" role="status">@for (part of unsupportedParts; track $index) {@if (part.date) {<bdi dir="ltr">{{ part.text }}</bdi>} @else {<ng-container>{{ part.text }}</ng-container>}}</p>}<input type="hidden" [name]="name" [attr.form]="form" [value]="submittedValue" [disabled]="disabled">${fieldEnd}</div>`})
export class HwCalendarComponent extends HwExpandedValueControl<string> implements OnChanges {
  private readonly owner = inject(HW_TEXT_OWNER, {optional: true});
  protected readonly texts = new HwTexts(this.owner ?? 'hw-calendar');
  /** The input behind `label`: calendarLabel of hw-date-picker, when that renders the calendar. */
  protected readonly nameInput = this.owner ? 'calendarLabel' : 'label';
  /** Accessible name of the grid. Required unless aria-label, aria-labelledby or a surrounding hw-field names it. */
  @Input() override label = '';
  /** BCP 47 tag handed to Intl for month names, weekday names, the era and day names. There is no default: without it the toolbar and the grid are not rendered. */
  @Input() locale = '';
  /** Null, with one development warning, while the application has not supplied a locale. No core helper is called then. */
  protected get language(): string | null { return this.texts.need('locale', this.locale); }
  /** Accessible names of the previous-month and next-month buttons. */
  @Input() previousLabel = ''; @Input() nextLabel = '';
  /** Name of the supported-range information and lead-in of its tooltip. Required when calendar is 'islamic-umalqura'. */
  @Input() rangeLabel = '';
  /** Id of the supported-range tooltip. Derived from controlId when omitted. */
  @Input() rangeTooltipId = '';
  /** Optional accessible name of a day button; value is the ISO date, `{value}` in a string. The default is Intl formatting for locale. */
  @Input() getDayLabel?: string | ((value: string) => string);
  /** Optional predicate for days that cannot be chosen; value is the ISO date. It runs while rendering, on the server too, and must be pure. */
  @Input() isDateDisabled?: (value: string) => boolean;
  /** Announced while the value cannot be shown in the Umm al-Qura calendar. Required when calendar is 'islamic-umalqura'. */
  @Input() unsupportedMessage = '';
  /** The value is set and the calendar cannot show it. */
  private get unsupportedValue(): boolean { return !!this.value && isDateInRange(this.value) && !isCalendarDateSupported(this.value, this.system); }
  /** The text is asked for while the calendar is Umm al-Qura, and shown only while the value is outside its range. */
  protected get unsupportedParts() { const message = this.system === 'islamic-umalqura' ? this.texts.need('unsupportedMessage', this.unsupportedMessage, 'calendar is islamic-umalqura') : null; return this.unsupportedValue ? messageParts(message ?? '') : []; }
  /** Outside min and max, outside the range of the calendar, or rejected by isDateDisabled. */
  protected unavailable(value: string): boolean { return !isDateInRange(value, this.min || undefined, this.max || undefined) || !isCalendarDateSupported(value, this.system) || !!this.isDateDisabled?.(value); }
  /** A form never submits a date that the calendar would not let the reader choose. */
  protected get submittedValue(): string { return this.value && !this.unavailable(this.value) ? this.value : ''; }
  /** The ISO range is data; only the lead-in is text. */
  protected get rangeDescription() { return [this.texts.shared('rangeLabel', this.rangeLabel), `\u2066${UMALQURA_MIN_DATE} – ${UMALQURA_MAX_DATE}\u2069`].filter(Boolean).join(' '); }

  override value = ''; protected emptyValue() { return ''; }
  @Input() month = ''; @Input() min = ''; @Input() max = ''; /** Without it the calendar of provideHawiyah, else the Gregorian. */ @Input() calendar?: CalendarSystem; @Input() weekStartsOn = 0; @Input() dir?: Direction; @Output() readonly monthChange = new EventEmitter<string>();
  protected get system(): CalendarSystem { return this.texts.shared('calendar', this.calendar) ?? 'gregory'; }
  /** Level of the month heading, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef); private focused = '';
  private cachedMonth?: ReturnType<typeof getCalendarMonth>; private cachedMonthKey = '';
  protected get data(): ReturnType<typeof getCalendarMonth> { const locale = this.language; if (!locale) return emptyMonth; const options = {month: isDateInRange(this.month) ? this.month : isDateInRange(this.value, this.min || undefined, this.max || undefined) ? this.value : undefined, value: isDateInRange(this.value) ? this.value : '', min: this.min || undefined, max: this.max || undefined, locale, calendar: this.system, weekStartsOn: this.weekStartsOn, fixedWeeks: true}; const key = JSON.stringify(options); if (!this.cachedMonth || key !== this.cachedMonthKey) { this.cachedMonth = getCalendarMonth(options); this.cachedMonthKey = key; } return this.cachedMonth; }
  /** The template tracks a week by its first day, so that a day with the focus keeps it when another calendar puts its week in another row. */
  protected get weeks() { const days = this.data.days; return Array.from({length: 6}, (_, index) => days.slice(index * 7, index * 7 + 7)); }
  /** The roving tab stop: the day that last had focus, the selected day, today, the first day of the month, the first available day. */
  protected get tabbable() { const days = this.data.days.filter(day => !day.disabled && !this.unavailable(day.value)); return (days.find(day => day.value === this.focused) ?? days.find(day => day.selected) ?? days.find(day => day.today) ?? days.find(day => !day.outside) ?? days[0])?.value ?? ''; }
  private initialMonth = '';
  override ngOnInit() { super.ngOnInit(); this.initialMonth = this.month; }
  /** The month follows a value only when it is inside min and max. */
  private follow(value: string) { if (isDateInRange(value, this.min || undefined, this.max || undefined)) this.month = value; }
  /** Only another month is reported: not a day of the shown month, and not a month that follows a value. */
  private leaves(value: string) { const days = this.data.days; return days.length > 0 && !days.some(day => day.value === value && !day.outside); }
  /** The first day of the shown month; empty without a locale. */
  private get shownMonth(): string { return this.data.days.find(day => !day.outside)?.value ?? ''; }
  /** The value of the last reset: a binding that takes it back does not move the month. */
  private restored?: string;
  /** The first month again: the initial one, else the month of the value inside min and max, else the month of today. */
  protected override afterReset() { const previous = this.shownMonth; this.month = this.initialMonth || (isDateInRange(this.value, this.min || undefined, this.max || undefined) ? this.value : ''); this.focused = this.restored = this.value; if (this.shownMonth !== previous) this.monthChange.emit(this.month || this.shownMonth); }
  ngOnChanges(changes: SimpleChanges) { if (this.value && isDateInRange(this.value)) { this.focused = this.value; if (changes['value'] && !changes['month'] && this.value !== this.restored) this.follow(this.value); } else if (changes['value'] && !this.value) this.focused = ''; if (changes['value']) this.restored = undefined; }
  override writeValue(value: string | null) { super.writeValue(value); this.focused = this.value; this.follow(this.value); }
  /** @internal Called by hw-date-picker. Each opening of a picker starts from the selected day, else from today; the month follows only a value inside min and max. */
  focusSelected() { this.month = isDateInRange(this.value, this.min || undefined, this.max || undefined) ? this.value : ''; this.focused = this.value; this.changeDetector.detectChanges(); this.focus(); }
  /** The day in the tab order. */
  protected override focusTarget() { return this.host.nativeElement.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]:not([disabled])'); }
  protected get canPrevious() { return this.data.hasPrevious; }
  protected get canNext() { return this.data.hasNext; }
  private readonly dateLabels = new Map<string, string>();
  /** The application's name for the day, otherwise Intl's full date for locale; no words are added. */
  protected dateLabel(value: string): string | null {
    if (this.getDayLabel) return this.texts.own('getDayLabel', this.getDayLabel, [value]);
    const { language, system } = this;
    if (!isCalendarDateSupported(value, system)) return value;
    if (!language) return null;
    const key = `${language}/${system}/${value}`; const cached = this.dateLabels.get(key); if (cached) return cached;
    const label = formatCalendarDate(value, {locale: language, calendar: system, dateStyle: 'full'});
    if (this.dateLabels.size > 100) this.dateLabels.clear(); this.dateLabels.set(key, label); return label;
  }
  /** The tab stop is the day that has the focus. Another calendar shows the month of that day, so that it keeps the focus. */
  protected reach(value: string, outside: boolean) { this.focused = value; if (!outside) this.month = value; }
  protected navigate(month: string) { if (this.disabled) return; this.month = month; this.focused = ''; this.monthChange.emit(month); }
  protected select(value: string) { if (this.disabled || this.readOnly || this.unavailable(value)) return; const moved = this.leaves(value); this.focused = value; this.month = value; this.update(value); this.touch(); if (moved) this.monthChange.emit(value); }
  protected keydown(event: KeyboardEvent, value: string) {
    if (this.disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = (this.dir ?? getDirection(this.host.nativeElement)) === 'rtl';
    let next = value;
    try {
    if (event.key === 'ArrowRight') next = moveCalendarDate(value, rtl ? -1 : 1, 'day', this.system);
    else if (event.key === 'ArrowLeft') next = moveCalendarDate(value, rtl ? 1 : -1, 'day', this.system);
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') next = moveCalendarDate(value, event.key === 'ArrowDown' ? 7 : -7, 'day', this.system);
    else if (event.key === 'PageDown' || event.key === 'PageUp') next = moveCalendarDate(value, event.key === 'PageDown' ? 1 : -1, event.shiftKey ? 'year' : 'month', this.system);
    else if (event.key === 'Home' || event.key === 'End') { const weekday = (new Date(`${value}T12:00:00Z`).getUTCDay() - this.weekStartsOn + 7) % 7; next = moveCalendarDate(value, event.key === 'Home' ? -weekday : 6 - weekday, 'day', this.system); }
    else return;
    } catch (error) { if (error instanceof RangeError) { event.preventDefault(); return; } throw error; }
    event.preventDefault();
    if (this.min && next < this.min) next = this.min;
    if (this.max && next > this.max) next = this.max;
    // An unavailable day is passed over, day by day in the direction of travel, and never beyond min or max.
    const step = next < value ? -1 : 1;
    try { for (let n = 0; n < 366 && this.unavailable(next); n++) { const following = moveCalendarDate(next, step, 'day', this.system); if (!isDateInRange(following, this.min || undefined, this.max || undefined)) return; next = following; } }
    catch (error) { if (error instanceof RangeError) return; throw error; }
    if (this.unavailable(next)) return;
    const moved = this.leaves(next); this.focused = next; this.month = next; if (moved) this.monthChange.emit(next); this.changeDetector.detectChanges();
    this.host.nativeElement.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus();
  }
}
