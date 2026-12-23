import { booleanAttribute, Component, forwardRef, Input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { getDateRangeViolation } from '@hawiyah/core';
import type { DateRange } from '@hawiyah/core';
import { observeRangeChoice, selectRangeDate } from '@hawiyah/core/internal';
import { calendarImports, calendarTemplate, HwCalendarBase } from './calendar';
import { observeHost } from './platform';
import { HwTexts } from './text';

const textOf = ([start, end]: DateRange) => `${start}/${end}`;
/** A calendar in which the reader chooses the first and the last day of a range. The value is ['', ''] while nothing is
 * chosen, and changes once for each complete range. */
@Component({selector: 'hw-range-calendar', exportAs: 'hwRangeCalendar', standalone: true, imports: calendarImports, providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwRangeCalendarComponent), multi: true}], template: calendarTemplate(`@if (startName) {<input type="hidden" [name]="startName" [attr.form]="form" [value]="submitted[0]" [disabled]="disabled">}@if (endName) {<input type="hidden" [name]="endName" [attr.form]="form" [value]="submitted[1]" [disabled]="disabled">}`)})
export class HwRangeCalendarComponent extends HwCalendarBase<[string, string], DateRange> {
  protected readonly texts = new HwTexts(this.owner ?? 'hw-range-calendar');
  override value: DateRange = ['', '']; protected emptyValue(): [string, string] { return ['', '']; }
  /** Names under which a form submits the two dates. */
  @Input() startName = ''; @Input() endName = '';
  /** Said after the first day, for example the request to choose the last one. */
  @Input() startMessage = '';
  @Input() override visibleMonths: 1 | 2 = 2;
  /** The shortest and the longest range in days. Both ends count, so 1 is one day. */
  @Input() minDays?: number; @Input() maxDays?: number;
  /** A range may go across days that cannot be chosen. */
  @Input({transform: booleanAttribute}) allowUnavailable = false;
  /** Refuses a day; start is the first day while the last one is asked for. It runs while rendering, on the server too, and must be pure. */
  @Input() override isDateDisabled?: (value: string, start?: string) => boolean;
  /** The reason for one day. It is used instead of unavailableMessage when it returns a text. */
  @Input() override getUnavailableMessage?: (value: string, start?: string) => string;
  /** Said once after the reader chose a range. */
  @Input() getSelectedMessage?: (range: DateRange) => string;
  private pending?: string;
  constructor() {
    super();
    observeHost(host => observeRangeChoice(host, {
      active: () => this.pending !== undefined,
      reach: date => { if (date !== this.reached) { this.reached = date; this.changeDetector.markForCheck(); } },
      drop: () => { this.drop(); this.changeDetector.markForCheck(); },
    }));
  }
  private drop() { this.pending = undefined; this.reached = undefined; }
  protected get chosen() { return textOf(this.value); }
  protected get anchor() { return this.value[0] || this.value[1]; }
  protected override get choice() { return {value: this.value, pending: this.pending}; }
  protected override get rules() { return {...super.rules, minDays: this.minDays, maxDays: this.maxDays, allowUnavailable: this.allowUnavailable}; }
  protected override get prompt() { const text = this.texts.need('startMessage', this.startMessage); return this.pending ? text : null; }
  protected get chosenMessage() { return this.value[0] && this.getSelectedMessage?.(this.value) || null; }
  /** A form never submits a range that the calendar would not let the reader choose. */
  protected get submitted(): DateRange { return getDateRangeViolation(this.value, this.rules) === '' ? this.value : ['', '']; }
  protected choose(date: string) {
    const next = selectRangeDate(this.choice, date);
    if (next.complete && getDateRangeViolation(next.value, this.rules) !== '') return false;
    this.pending = next.pending; this.reached = undefined; this.touch();
    if (!next.complete) return undefined;
    const range: [string, string] = [next.value[0], next.value[1]], text = textOf(range);
    if (text !== this.chosen) this.update(range);
    return text;
  }
  protected override afterReset() { this.drop(); super.afterReset(); }
}
