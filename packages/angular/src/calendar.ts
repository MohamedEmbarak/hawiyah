import { afterEveryRender, booleanAttribute, Component, DestroyRef, Directive, EventEmitter, forwardRef, inject, Input, Output } from '@angular/core';
import type { OnChanges, SimpleChanges, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { getDateViolation, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate } from '@hawiyah/core';
import type { CalendarDayState, CalendarSystem, Direction, HeadingLevel, WeekdayFormat } from '@hawiyah/core';
import { getCalendarDayName, getCalendarKeyTarget, getCalendarMonthChoices, getCalendarPage, getCalendarStep, getCalendarView, getRefusalRule, getSupportedRangeText, hasText, normalizeHeadingLevel, observeDisplayedMonths } from '@hawiyah/core/internal';
import type { CalendarCell, CalendarMonthChoices, CalendarView, DateRangeChoice, DateRangeRules } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { HW_TEXT_OWNER, HwTexts } from './text';
import { HwTooltipComponent, HwTooltipTriggerDirective } from './tooltip';
import { headingTemplate } from './heading-template';
import { fieldDescriptionIds, fieldEnd, groupFocus } from './field-templates';
import { injectIsBrowser } from './platform';
import { HwExpandedValueControl } from './value-control';

/** A message in parts: an ISO date inside it is isolated as left-to-right text. */
export const messageParts = (message: string) => !message ? [] : message.split(/([0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2})/u).map(text => ({text, date: /^[0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2}$/u.test(text)}));

/** What the one template of the calendars is made of. The compiler reads a template only from constants and from functions that
 * are declared and hold one return statement. */
export const calendarImports = [HwIconComponent, HwTooltipComponent, HwTooltipTriggerDirective, NgTemplateOutlet];
// `disabled` would take the focus from the button that has just shown the last month.
function monthButton(way: 'previous' | 'next') { return `<button class="hw-button hw-calendar-${way === 'next' ? 'next' : 'prev'}" data-variant="ghost" data-size="md" type="button" [disabled]="disabled" [attr.aria-disabled]="!disabled && !view.${way === 'next' ? 'hasNext' : 'hasPrevious'} || null" [attr.aria-label]="texts.need('${way}Label', ${way}Label)" (click)="step('${way}')"><hw-icon name="${way === 'next' ? 'arrow-right-01' : 'arrow-left-01'}" size="md" /></button>`; }
function chooser(part: 'month' | 'year') { return `<select class="hw-select hw-calendar-${part}-select" data-size="sm" form="" [attr.aria-label]="lists.${part}Name" [disabled]="disabled" (change)="pick($any($event.target))">@for (option of lists.${part}s; track option.label) {<option [value]="option.value" [selected]="option.selected"${part === 'month' ? ' [disabled]="option.disabled"' : ''}>{{ option.label }}</option>}</select>`; }
const dayButton = `<button type="button" class="hw-calendar-day" [attr.data-date]="cell.day.value" [attr.data-outside]="cell.day.outside || null" [attr.data-content]="dayTemplate ? true : null" [attr.aria-label]="dayName(cell.day)" [attr.aria-current]="cell.day.today ? 'date' : null" [attr.aria-disabled]="cell.refused && !cell.day.disabled || null" [disabled]="cell.day.disabled" [tabIndex]="cell.tabStop ? 0 : -1" (click)="press(cell, $any($event.currentTarget))" (keydown)="keydown($event, cell.day.value)" (focus)="reach(cell.day, column)" (blur)="touch()">@if (dayTemplate) {<span class="hw-calendar-day-number">{{ cell.day.label }}</span><span class="hw-calendar-day-content"><ng-container [ngTemplateOutlet]="dayTemplate" [ngTemplateOutletContext]="{$implicit: cell.day}" /></span>} @else {<ng-container>{{ cell.day.label }}</ng-container>}</button>`;
/** The one template of hw-calendar and hw-range-calendar around their hidden inputs. The name of the region for keys is the
 * name of the calendar and the month. Inside it there are only controls and live regions, because a screen reader reads no
 * other text there. A week is tracked by its first day, so that a day with the focus keeps it when another calendar system
 * puts its week in another row. Internal: not exported from public-api.ts. */
export function calendarTemplate(inputs: string) { return `@let view = this.view;<section class="hw-calendar" [class.hw-range-calendar]="!!choice" [id]="controlId" [attr.dir]="dir || null" [attr.aria-label]="calendarName" [attr.aria-labelledby]="labelledBy" [attr.data-calendar]="system" [attr.data-months]="view ? visibleMonths : null" ${groupFocus}>@if (view) {<div class="hw-calendar-months" role="application" [attr.aria-labelledby]="monthsName" [attr.aria-describedby]="descriptionIds" [attr.aria-invalid]="invalid">@for (month of view.months; track $index; let column = $index) {<div class="hw-calendar-month">@let headingId = controlId + (column ? '-month-' + (column + 1) : '-month');@let lists = column ? null : choicesFor(month.first);<header class="hw-calendar-header">@if (column === 0) {${monthButton('previous')}}<div class="hw-calendar-heading">${headingTemplate('titleLevel', '{{ month.label }}', ' [id]="headingId" [class.hw-sr-only]="!!lists" aria-live="polite" aria-atomic="true"')}@if (lists) {${chooser('month')}${chooser('year')}}@if (column === 0 && system === 'islamic-umalqura') {<hw-tooltip class="hw-calendar-info" [content]="rangeDescription" [tooltipId]="rangeTooltipId || controlId + '-range'"><span hwTooltipTrigger tabindex="0" role="img" class="hw-calendar-info-icon" [attr.aria-label]="texts.need('supportedRangeLabel', supportedRangeLabel, 'calendar is islamic-umalqura')"><hw-icon name="information-circle" /></span></hw-tooltip>}</div>@if (column === 0) {${monthButton('next')}}</header><table class="hw-calendar-grid" role="grid" [attr.aria-multiselectable]="choice ? true : null" [attr.aria-readonly]="readOnly || null" [attr.aria-busy]="loading || null" [attr.aria-labelledby]="headingId"><thead><tr>@for (weekday of view.weekdays; track weekday.name) {<th scope="col">@if (weekday.text === weekday.name && !weekday.compact) {<ng-container>{{ weekday.text }}</ng-container>} @else {<span class="hw-calendar-weekday" aria-hidden="true">@if (weekday.compact) {<span [attr.data-names]="weekday.texts">{{ weekday.text }}</span><span class="hw-calendar-weekday-compact">{{ weekday.compact }}</span>} @else {<ng-container>{{ weekday.text }}</ng-container>}</span><span class="hw-sr-only">{{ weekday.name }}</span>}</th>}</tr></thead><tbody>@for (week of month.weeks; track week[0]?.day?.value) {<tr>@for (cell of week; track cell.day.value) {@if (cell.empty) {<td role="gridcell"></td>} @else {<td role="gridcell" [attr.aria-selected]="cell.day.selected" [attr.data-range]="cell.day.range ?? null" [attr.data-preview]="cell.preview ?? null">${dayButton}</td>}}</tr>}</tbody></table></div>}</div><p class="hw-calendar-message" role="status">@let parts = news;@if (loading && parts.length) {<span class="hw-spinner" data-size="sm" aria-hidden="true"></span>}@for (part of parts; track $index) {@if (part.date) {<bdi dir="ltr">{{ part.text }}</bdi>} @else {<ng-container>{{ part.text }}</ng-container>}}</p><div class="hw-calendar-footer"><ng-content select="[hwCalendarFooter]" /></div>}${fieldEnd}${inputs}</section>`; }

/** What a calendar is, whether it holds a day or a range. Internal: not exported from public-api.ts. */
@Directive()
export abstract class HwCalendarBase<T extends Given, Given = T> extends HwExpandedValueControl<T, Given> implements OnChanges {
  protected abstract readonly texts: HwTexts;
  /** The component that is made of the calendar, such as hw-date-picker. */
  protected readonly owner = inject(HW_TEXT_OWNER, {optional: true});
  /** The input behind `label`: calendarLabel of a picker, when that renders the calendar. */
  private readonly nameInput = this.owner ? 'calendarLabel' : 'label';
  /** Accessible name of the calendar. Required unless aria-label, aria-labelledby or a surrounding hw-field names it. */
  @Input() override label = '';
  /** BCP 47 tag handed to Intl for month names, weekday names, the era and day names. There is no default: without it the months are not rendered. */
  @Input() locale = '';
  /** An ISO date in the first shown month. */
  @Input() month = '';
  @Input() min = ''; @Input() max = '';
  /** Without it the calendar of provideHawiyah, else the Gregorian. */
  @Input() calendar?: CalendarSystem;
  @Input() weekStartsOn = 0;
  /** Length of the weekday names above the days (default 'short'). A screen reader always gets the full names. */
  @Input() weekdayFormat?: WeekdayFormat;
  @Input() dir?: Direction;
  /** Level of the month heading, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  /** Accessible names of the previous-month and next-month buttons. */
  @Input() previousLabel = ''; @Input() nextLabel = '';
  /** Names of a select for the month and of one for the year. The two are shown when both names are given. */
  @Input() monthLabel = ''; @Input() yearLabel = '';
  /** Name of the supported-range information and lead-in of its tooltip. Required when calendar is 'islamic-umalqura'. */
  @Input() supportedRangeLabel = '';
  /** Id of the supported-range tooltip. Derived from controlId when omitted. */
  @Input() rangeTooltipId = '';
  /** Announced while the value cannot be shown in the Umm al-Qura calendar. Required when calendar is 'islamic-umalqura'. */
  @Input() unsupportedMessage = '';
  /** Optional accessible name of a day button; value is the ISO date, `{value}` in a string, and day its state. The default is the full date. */
  @Input() getDayLabel?: string | ((value: string, day: CalendarDayState) => string);
  /** Days that cannot be chosen, beside those of isDateDisabled: Gregorian ISO dates, and days of the week from 0 for Sunday. */
  @Input() disabledDates?: readonly string[]; @Input() disabledWeekdays?: readonly number[];
  /** Why a day cannot be chosen, shown when the reader tries to; `{date}` stands for the full date. Required as soon as a day can be unavailable. */
  @Input() unavailableMessage = '';
  /** The application still looks up which days are free: no day can be chosen, and loadingMessage says so. */
  @Input({transform: booleanAttribute}) loading = false; @Input() loadingMessage = '';
  /** Content below the number of a day. It is not interactive and no part of the name of the day. */
  @Input() dayTemplate?: TemplateRef<{$implicit: CalendarDayState}>;
  /** Another month is shown because the reader asked for it. */
  @Output() readonly monthChange = new EventEmitter<string>();
  /** One month, or two side by side. */
  abstract visibleMonths: 1 | 2;
  abstract isDateDisabled?: (value: string, start?: string) => boolean;
  abstract getUnavailableMessage?: (value: string, start?: string) => string;

  /** What is chosen, as one text, and the day of it that the months and the tab stop follow. */
  protected abstract get chosen(): string;
  protected abstract get anchor(): string;
  /** A free day was pressed. Returns what is chosen then, nothing while a range waits for its last day, and false when the day is not possible after all. */
  protected abstract choose(date: string): string | undefined | false;
  /** What the status says about the choice the reader made, and what it asks for while one is under way. */
  protected abstract get chosenMessage(): string | null;
  protected get prompt(): string | null { return null; }
  /** In a range calendar the choice, and the day up to which it is shown. */
  protected get choice(): DateRangeChoice | undefined { return undefined; }
  protected reached?: string;

  constructor() {
    super();
    if (!injectIsBrowser()) return;
    let months: {destroy(): void} | undefined, drawn = 0;
    afterEveryRender(() => {
      const count = this.visibleMonths === 2 ? this.hostElement.querySelectorAll('.hw-calendar-month').length : 0;
      if (count !== drawn) { drawn = count; months?.destroy(); months = observeDisplayedMonths(this.hostElement, displayed => { if (displayed !== this.shownMonths) { this.shownMonths = displayed; this.changeDetector.markForCheck(); } }); }
      // The day with the focus went with its month: the tab stop takes the focus, so that the keyboard stays in the calendar.
      const held = this.held, page = this.hostElement.ownerDocument; this.held = false;
      if (held && (!page.activeElement || page.activeElement === page.body)) this.focus();
    });
    inject(DestroyRef).onDestroy(() => months?.destroy());
  }
  /** Null, with one development warning, while the application has not supplied a locale. No core helper is called then. */
  private get language(): string | null { return this.texts.need('locale', this.locale); }
  protected get system(): CalendarSystem { return this.texts.shared('calendar', this.calendar) ?? 'gregory'; }
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  protected get calendarName(): string | null { return this.ariaLabel || (this.labelledBy ? this.label || null : this.texts.need(this.nameInput, this.label)); }
  protected get monthsName(): string | null { return fieldDescriptionIds(this.labelledBy ?? (this.calendarName && this.controlId), `${this.controlId}-month`); }
  /** The ISO range is data; only the lead-in is text. */
  protected get rangeDescription(): string { return getSupportedRangeText(this.texts.shared('supportedRangeLabel', this.supportedRangeLabel)); }
  protected get rules(): DateRangeRules & {calendar: CalendarSystem; min?: string; max?: string} { return {calendar: this.system, min: this.min || undefined, max: this.max || undefined, isDateDisabled: this.isDateDisabled, disabledDates: this.disabledDates, disabledWeekdays: this.disabledWeekdays}; }

  /** The day that had the focus last. Without one the view finds the tab stop: the chosen day, when it can be chosen. */
  private focused = ''; private held = false; private shownMonths = 2;
  private get displayed() { return this.visibleMonths === 2 ? this.shownMonths : 1; }
  protected get view(): CalendarView | null {
    const locale = this.language; if (!locale) return null;
    const view = getCalendarView({...this.rules, locale, month: this.month || undefined, value: this.anchor, range: this.choice, reached: this.reached, weekStartsOn: this.weekStartsOn, weekdayFormat: this.weekdayFormat, months: this.visibleMonths, displayed: this.displayed, focused: this.focused || undefined, disabled: this.disabled, loading: this.loading});
    this.drawn = view.months[0]!.first; return view;
  }
  private drawn = '';
  /** A day of the first shown month; empty before the first render and without a locale. */
  private get shown(): string { return isDateInRange(this.month) ? this.month : this.drawn; }
  /** The choices of the two selects, when the application named them. A provider that holds both names for other components never adds them. */
  protected choicesFor(month: string): (CalendarMonthChoices & {monthName: string; yearName: string}) | null {
    const {language: locale, monthLabel, yearLabel} = this;
    if (!locale || (!hasText(monthLabel) && !hasText(yearLabel))) return null;
    const monthName = this.texts.need('monthLabel', monthLabel, 'yearLabel is given'), yearName = this.texts.need('yearLabel', yearLabel, 'monthLabel is given');
    return monthName && yearName ? {...getCalendarMonthChoices({month, locale, calendar: this.system, min: this.min || undefined, max: this.max || undefined}), monthName, yearName} : null;
  }
  private fullDate(value: string): string { const locale = this.language; return locale ? getCalendarDayName(value, {locale, calendar: this.system}) : value; }
  /** The application's name for the day, otherwise the full date; no words are added. */
  protected dayName(day: CalendarDayState): string { return (this.getDayLabel && this.texts.own('getDayLabel', this.getDayLabel, [day.value, day])) || this.fullDate(day.value); }

  /** What the status says about one press. It goes with another value, another month and the end of a choice of two days. */
  private said?: {reason?: string; chosen?: string; month: string; start?: string};
  protected get news() {
    const {said, system} = this, rule = getRefusalRule(this.rules);
    // Each required text is asked for while it can be needed, so that a missing one is reported before it is.
    const unsupported = system === 'islamic-umalqura' ? this.texts.need('unsupportedMessage', this.unsupportedMessage, 'calendar is islamic-umalqura') : null;
    const unavailable = rule ? this.texts.need('unavailableMessage', this.unavailableMessage, rule) : null;
    if (this.loading) return messageParts(this.texts.need('loadingMessage', this.loadingMessage, 'loading is true') ?? '');
    const current = said && said.start === this.choice?.pending && (said.chosen ?? this.chosen) === this.chosen && getCalendarPage(said.month, this.shown, {calendar: system}) === undefined ? said : undefined;
    if (current?.reason !== undefined) {
      const own = this.getUnavailableMessage?.(current.reason, this.choice?.pending);
      return messageParts(hasText(own) ? own! : unavailable ? this.texts.fill('unavailableMessage', unavailable, {date: this.fullDate(current.reason)}) : '');
    }
    const lost = (this.choice?.value ?? [this.anchor]).some(date => isDateInRange(date) && !isCalendarDateSupported(date, system));
    return messageParts(this.prompt ?? (current?.chosen !== undefined ? this.chosenMessage : null) ?? (lost ? unsupported : null) ?? '');
  }

  private initialMonth = ''; private followed = false; private known?: string;
  override ngOnInit() { super.ngOnInit(); if (this.known === undefined) this.adopt(!this.month); this.initialMonth = this.followed ? '' : this.month; }
  override ngDoCheck() { super.ngDoCheck(); this.held ||= Boolean(this.focusedDay()); }
  ngOnChanges(changes: SimpleChanges) { if (changes['value'] && this.chosen !== this.known) this.adopt(!changes['month']); }
  override writeValue(value: Given | null) { super.writeValue(value); if (this.chosen !== this.known) this.adopt(); }
  /** The day when the calendar can move to it: the months follow only a day inside min and max. */
  private inLimits(day: string): string { return isDateInRange(day, this.min || undefined, this.max || undefined) ? day : ''; }
  /** A value of the application is the new tab stop, and the months show it. */
  private adopt(follow = true) {
    const day = this.anchor, {shown, displayed} = this; this.known = this.chosen; this.said = undefined; this.focused = '';
    if (!follow || !this.inLimits(day)) return;
    // Two months that show the day already stay where they are.
    if (shown && displayed > 1 && getCalendarPage(day, shown, {calendar: this.system, displayed}) === undefined) return;
    this.month = day; this.followed = true;
  }
  /** A picker resets its calendar itself. */
  protected override resetFromForm() { if (!this.owner) super.resetFromForm(); }
  /** The first month again: the initial one, else the month of the value inside min and max, else the month of today. */
  protected override afterReset() {
    const day = this.anchor, locale = this.language, {calendar, min, max} = this.rules;
    this.known = this.chosen; this.said = undefined; this.focused = '';
    const start = this.initialMonth || this.inLimits(day) || (locale ? getCalendarView({calendar, min, max, locale}).months[0]!.first : '');
    if (locale) this.show(() => start); else this.month = start;
  }

  private focusedDay(): Element | null { const page = this.hostElement.getRootNode?.() as Document | ShadowRoot | undefined, element = page?.activeElement; return element?.matches('.hw-calendar-day') && this.hostElement.contains(element) ? element : null; }
  /** The day in the tab order. */
  protected override focusTarget() { return this.hostElement.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]'); }
  /** @internal Called by a picker. Each opening starts from the selected day, else from today; the month follows only a value inside min and max. */
  focusSelected() { this.month = this.inLimits(this.anchor); this.focused = ''; this.said = undefined; this.changeDetector.detectChanges(); this.focus(); }
  /** Asks for another month, from the one asked for last: two presses in one task move two months. */
  private show(find: (shown: string) => string | undefined) {
    const shown = this.shown, next = shown ? find(shown) : undefined;
    if (next === undefined || getCalendarPage(next, shown, {calendar: this.system}) === undefined) return;
    this.month = next; this.monthChange.emit(next);
  }
  private turn(find: (shown: string) => string | undefined) { this.focused = ''; this.said = undefined; this.show(find); }
  protected step(way: 'previous' | 'next') { const {calendar, min, max} = this.rules; this.turn(shown => getCalendarStep(shown, way, {calendar, min, max, displayed: this.displayed})); }
  protected pick(select: HTMLSelectElement) { const month = select.value; this.turn(() => month); }
  /** The tab stop is the day that has the focus. The month is remembered by the day, so that another calendar system shows the month of this day. */
  protected reach({value, outside}: CalendarDayState, column: number) {
    this.focused = value; if (this.said?.reason !== undefined && this.said.reason !== value) this.said = undefined;
    if (!outside) this.month = column ? moveCalendarDate(value, -column, 'month', this.system) : value;
  }
  protected press({day, refused}: CalendarCell, button: HTMLElement) {
    // Safari gives a pressed button no focus.
    button.focus();
    if (this.disabled || this.readOnly || this.loading) return;
    const start = this.choice?.pending, month = this.shown, next = refused ? false : this.choose(day.value);
    if (next === false) { this.said = {reason: day.value, month, start}; return; }
    if (next !== undefined) { this.known = next; this.said = {chosen: next, month: day.outside ? day.value : month}; }
    if (day.outside) this.show(() => day.value);
  }
  protected keydown(event: KeyboardEvent, value: string) {
    const {calendar, min, max} = this.rules, target = getCalendarKeyTarget(value, event, {calendar, min, max, weekStartsOn: this.weekStartsOn, rtl: getDirection(event.currentTarget as Element) === 'rtl'});
    if (target === undefined) return;
    event.preventDefault();
    const page = getCalendarPage(target, this.shown, {calendar, displayed: this.displayed});
    if (page !== undefined) { this.said = undefined; this.show(() => page); }
    this.focused = target; this.changeDetector.detectChanges();
    this.hostElement.querySelector<HTMLElement>(`[data-date="${target}"]`)?.focus();
  }
}

@Component({selector: 'hw-calendar', exportAs: 'hwCalendar', standalone: true, imports: calendarImports, providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwCalendarComponent), multi: true}], template: calendarTemplate(`@if (name || form) {<input type="hidden" [name]="name" [attr.form]="form" [value]="submittedValue" [disabled]="disabled">}`)})
export class HwCalendarComponent extends HwCalendarBase<string> {
  protected readonly texts = new HwTexts(this.owner ?? 'hw-calendar');
  override value = ''; protected emptyValue() { return ''; }
  @Input() override visibleMonths: 1 | 2 = 1;
  /** Optional predicate for days that cannot be chosen; value is the ISO date. It runs while rendering, on the server too, and must be pure. */
  @Input() override isDateDisabled?: (value: string) => boolean;
  /** The reason for one day. It is used instead of unavailableMessage when it returns a text. */
  @Input() override getUnavailableMessage?: (value: string) => string;
  /** Said once after the reader chose a day. */
  @Input() getSelectedMessage?: (value: string) => string;
  protected get chosen() { return this.value; }
  protected get anchor() { return this.value; }
  protected get chosenMessage() { return this.value && this.getSelectedMessage?.(this.value) || null; }
  /** A form never submits a date that the calendar would not let the reader choose. */
  protected get submittedValue(): string { return getDateViolation(this.value, this.rules) === '' ? this.value : ''; }
  /** A picker hears a choice of the chosen day too, because it closes. */
  protected choose(date: string) { if (this.owner || date !== this.value) this.update(date); this.touch(); return date; }
}
