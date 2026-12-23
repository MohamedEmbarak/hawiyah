import { GregorianCalendar, parseDate, startOfMonth, today, toCalendar, type CalendarDate } from '@internationalized/date';
import { requireLocale } from './locale.js';
import { convertCalendarDate, getCalendarDateParts, isCalendarDateSupported, SaudiUmalquraCalendar, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from './saudi-calendar.js';
import { warnInDevelopment } from './text.js';

export type CalendarSystem = 'gregory' | 'islamic-umalqura';
export type WeekdayFormat = 'narrow' | 'short' | 'long';
export interface CalendarDay {
  value: string;
  label: string;
  disabled: boolean;
  outside: boolean;
  selected: boolean;
  today: boolean;
}
export interface CalendarMonthOptions {
  month?: string;
  value?: string;
  min?: string;
  max?: string;
  /** BCP 47 tag handed to Intl for month and weekday names. There is no default. */
  locale: string;
  calendar?: CalendarSystem;
  weekStartsOn?: number;
  /** Length of the weekday names above the days (default 'short'). */
  weekdayFormat?: WeekdayFormat;
  /** Render six complete weeks, including adjacent-month days, without spacer rows. */
  fixedWeeks?: boolean;
}
export interface CalendarMonth {
  label: string;
  weekdays: string[];
  /** The full names of the weekdays, in the order of `weekdays`. */
  weekdayNames: string[];
  days: CalendarDay[];
  previous: string;
  next: string;
  /** False when the calendar has no previous month or the whole previous month lies before min. */
  hasPrevious: boolean;
  /** False when the calendar has no next month or the whole next month lies after max. */
  hasNext: boolean;
}

export interface CalendarDateFormatOptions extends Pick<Intl.DateTimeFormatOptions, 'weekday' | 'era' | 'year' | 'month' | 'day' | 'dateStyle' | 'numberingSystem'> {
  /** BCP 47 tag handed to Intl. There is no default. */
  locale: string;
  calendar?: CalendarSystem;
}

/** Canonical date-only formatting using the same numeric fields as the picker. */
export function formatCalendarDate(value: string, options: CalendarDateFormatOptions): string {
  const { locale, calendar = 'gregory', ...requested } = options ?? {};
  requireLocale('formatCalendarDate', locale);
  const fields = getCalendarDateParts(value, calendar);
  const format = Object.keys(requested).some(key => ['dateStyle', 'year', 'month', 'day', 'weekday', 'era'].includes(key)) ? requested : { ...requested, year: 'numeric' as const, month: 'long' as const, day: 'numeric' as const };
  const formatter = new Intl.DateTimeFormat(locale, { ...format, calendar, timeZone: 'UTC', numberingSystem: 'latn' });
  if (calendar === 'gregory') return formatter.format(date(value).toDate('UTC'));
  // AH1447 agrees with the pinned reference and ICU. Use its localized skeleton,
  // month names and era only, replacing every numeric field from the reference.
  const reference = convertCalendarDate({ year: 1447, month: fields.month, day: 5 }, calendar);
  return formatter.formatToParts(date(reference).toDate('UTC')).map(part => {
    if (part.type === 'weekday') return new Intl.DateTimeFormat(locale, { weekday: format.weekday ?? 'long', timeZone: 'UTC' }).format(date(value).toDate('UTC'));
    const digitCount = [...part.value].filter(character => /\p{Decimal_Number}/u.test(character)).length;
    if (!digitCount || (part.type === 'month' && !/^[\p{Decimal_Number}\u200e\u200f]+$/u.test(part.value))) return part.value;
    let number: number;
    if (part.type === 'day') number = fields.day;
    else if (part.type === 'month') number = fields.month;
    else if (part.type === 'year') number = digitCount === 2 ? fields.year % 100 : fields.year;
    else return part.value;
    return new Intl.NumberFormat(locale, { numberingSystem: 'latn', useGrouping: false, minimumIntegerDigits: digitCount === 2 ? 2 : 1 }).format(number);
  }).join('');
}

function date(value: string): CalendarDate {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) throw new RangeError('Hawiyah: dates must use Gregorian YYYY-MM-DD.');
  const parsed = parseDate(value);
  if (parsed.toString() !== value) throw new RangeError('Hawiyah: Gregorian date is outside the supported range.');
  return parsed;
}
function iso(value: CalendarDate): string { return toCalendar(value, new GregorianCalendar()).toString(); }

export function isDateInRange(value: string, min?: string, max?: string): boolean {
  try {
    const candidate = date(value);
    const lower = min ? date(min) : undefined;
    const upper = max ? date(max) : undefined;
    return (!lower || candidate.compare(lower) >= 0) && (!upper || candidate.compare(upper) <= 0);
  } catch { return false; }
}

/** The days that an application refuses. The three ways add up. */
export interface DateRefusalOptions {
  /** The application's predicate for dates that cannot be chosen. */
  isDateDisabled?: (value: string) => boolean;
  /** Dates that cannot be chosen, as Gregorian ISO dates. */
  disabledDates?: readonly string[];
  /** Days of the week that cannot be chosen; 0 is Sunday, so Friday and Saturday are [5, 6]. */
  disabledWeekdays?: readonly number[];
}

// A calendar asks for each of its days, so a list is looked through once.
const checkedLists = new WeakSet<readonly string[]>();
/** Whether the application refuses a date. `start` is the first day of a range whose last day is asked for. An entry of
 * `disabledDates` that is no ISO date is reported once in development and refuses nothing. */
export function isDateRefused(value: string, { isDateDisabled, disabledDates, disabledWeekdays }: Omit<DateRefusalOptions, 'isDateDisabled'> & { isDateDisabled?: (value: string, start?: string) => boolean }, start?: string): boolean {
  if (disabledDates && !checkedLists.has(disabledDates)) {
    checkedLists.add(disabledDates);
    for (const entry of disabledDates) if (!isDateInRange(entry)) warnInDevelopment(`disabledDates\u0000${entry}`, `Hawiyah: "${entry}" in disabledDates is no date and refuses no day. A date is written as Gregorian YYYY-MM-DD.`);
  }
  return Boolean(disabledDates?.includes(value) || disabledWeekdays?.includes(new Date(`${value}T00:00:00Z`).getUTCDay())) || isDateDisabled?.(value, start) === true;
}

/** The constraint a typed date violates; '' when there is none. */
export type DateViolation = '' | 'invalid' | 'unsupported' | 'unavailable';
export interface DateViolationOptions extends DateRefusalOptions {
  min?: string;
  max?: string;
  calendar: CalendarSystem;
}

/** Names the first constraint an ISO date draft violates, in one order for every adapter: not a date
 * ('invalid'), outside the range the calendar system can show ('unsupported'), outside `min` and `max`
 * ('invalid'), refused by the application ('unavailable'). An empty draft violates nothing; whether a
 * value is required is the form's question. No text is chosen here. */
export function getDateViolation(draft: string, options: DateViolationOptions): DateViolation {
  if (draft === '') return '';
  if (!isDateInRange(draft)) return 'invalid';
  if (!isCalendarDateSupported(draft, options.calendar)) return 'unsupported';
  if (!isDateInRange(draft, options.min, options.max)) return 'invalid';
  return isDateRefused(draft, options) ? 'unavailable' : '';
}

export function moveCalendarDate(value: string, amount: number, unit: 'day' | 'month' | 'year', calendar: CalendarSystem = 'gregory'): string {
  if (!Number.isInteger(amount)) throw new RangeError('Hawiyah: calendar movement must be an integer.');
  const current = toCalendar(date(value), calendar === 'gregory' ? new GregorianCalendar() : new SaudiUmalquraCalendar());
  if (unit === 'day') { const result = date(value).add({ days: amount }).toString(); if (!isCalendarDateSupported(result, calendar)) throw new RangeError('Hawiyah: calendar movement is outside the supported range.'); return result; }
  if (calendar === 'islamic-umalqura') {
    const targetMonth = (current.year - 1343) * 12 + current.month - 1 + (unit === 'month' ? amount : amount * 12);
    if (targetMonth < 0 || targetMonth >= 158 * 12) throw new RangeError('Hawiyah: calendar movement is outside AH 1343–1500.');
  } else {
    const targetMonth = (current.year - 1) * 12 + current.month - 1 + (unit === 'month' ? amount : amount * 12);
    if (targetMonth < 0 || targetMonth >= 9999 * 12) throw new RangeError('Hawiyah: Gregorian movement is outside years 1–9999.');
  }
  const duration = unit === 'month' ? { months: amount } : { years: amount };
  return iso(current.add(duration));
}

// Intl supplies translated names only. Numeric Hijri fields always come from the Saudi table, since ICU disagrees with
// historical and future table dates: AH 1447 agrees with it, so the name of a Hijri month is that of its month in 1447.
const nameDay = (year: number, month: number, calendar: CalendarSystem) => date(convertCalendarDate({ year: calendar === 'gregory' ? year : 1447, month, day: 15 }, calendar)).toDate('UTC');

/** Names the months of a calendar for one locale. */
export function monthNames(locale: string, calendar: CalendarSystem): (year: number, month: number) => string {
  const formatter = new Intl.DateTimeFormat(locale, { month: 'long', calendar, timeZone: 'UTC' });
  return (year, month) => formatter.format(nameDay(year, month, calendar));
}

/** Writes the years of a calendar for one locale: Latin digits, and the era of the Umm al-Qura calendar as Intl has it for the locale. */
export function yearNames(locale: string, calendar: CalendarSystem): (year: number) => string {
  const number = new Intl.NumberFormat(locale, { useGrouping: false, numberingSystem: 'latn' });
  const era = calendar === 'islamic-umalqura' ? new Intl.DateTimeFormat(locale, { era: 'short', year: 'numeric', calendar, timeZone: 'UTC' }).formatToParts(nameDay(1447, 1, calendar)).find(part => part.type === 'era')?.value : undefined;
  return year => `${number.format(year)}${era ? ` ${era}` : ''}`;
}

/** The names of the seven weekdays, from the first day of the week on. */
export function weekdayNames(locale: string, format: WeekdayFormat, weekStartsOn = 0): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: format, timeZone: 'UTC' }), sunday = parseDate('2024-01-07');
  return Array.from({ length: 7 }, (_, index) => formatter.format(sunday.add({ days: (weekStartsOn + index) % 7 }).toDate('UTC')));
}

export function getCalendarMonth(options: CalendarMonthOptions): CalendarMonth {
  const { locale, calendar = 'gregory', weekStartsOn = 0, weekdayFormat = 'short' } = options ?? {};
  requireLocale('getCalendarMonth', locale);
  if (!Number.isInteger(weekStartsOn) || weekStartsOn < 0 || weekStartsOn > 6) throw new RangeError('Hawiyah: weekStartsOn must be 0 through 6.');
  const system = calendar === 'gregory' ? new GregorianCalendar() : new SaudiUmalquraCalendar();
  const currentDay = today('Asia/Riyadh');
  // Without a month the selected value decides it, but only a value inside min and max; otherwise today, held inside min and max.
  const todayInWindow = options.min && iso(currentDay) < options.min ? options.min : options.max && iso(currentDay) > options.max ? options.max : iso(currentDay);
  let anchor = iso(date(options.month || (options.value && isDateInRange(options.value, options.min, options.max) ? options.value : '') || todayInWindow));
  if (calendar === 'islamic-umalqura') anchor = anchor < UMALQURA_MIN_DATE ? UMALQURA_MIN_DATE : anchor > UMALQURA_MAX_DATE ? UMALQURA_MAX_DATE : anchor;
  const first = startOfMonth(toCalendar(date(anchor), system));
  const offset = (first.toDate('UTC').getUTCDay() - weekStartsOn + 7) % 7;
  const start = date(iso(first)).subtract({ days: offset });
  const count = options.fixedWeeks ? 42 : Math.ceil((offset + system.getDaysInMonth(first)) / 7) * 7;
  const number = new Intl.NumberFormat(locale, { useGrouping: false, numberingSystem: 'latn' });
  const label = `${monthNames(locale, calendar)(first.year, first.month)} ${yearNames(locale, calendar)(first.year)}`;
  const adjacent = (amount: number) => { try { return moveCalendarDate(iso(first), amount, 'month', calendar); } catch { return iso(first); } };
  const previous = adjacent(-1); const next = adjacent(1);
  return {
    label,
    weekdays: weekdayNames(locale, weekdayFormat, weekStartsOn),
    weekdayNames: weekdayNames(locale, 'long', weekStartsOn),
    days: Array.from({ length: count }, (_, index) => {
      const gregorian = start.add({ days: index });
      const value = gregorian.toString();
      if (!isCalendarDateSupported(value, calendar)) return { value, label: '', disabled: true, outside: true, selected: false, today: false };
      const day = toCalendar(gregorian, system);
      return {
        value, label: number.format(day.day), disabled: !isDateInRange(value, options.min, options.max),
        outside: day.month !== first.month || day.year !== first.year || day.era !== first.era,
        selected: value === options.value, today: value === iso(currentDay),
      };
    }),
    previous,
    next,
    // A month button is disabled only when the whole neighbouring month is outside min and max (one rule for the four adapters).
    hasPrevious: previous !== iso(first) && !(options.min && date(iso(first)).subtract({ days: 1 }).toString() < options.min),
    hasNext: next !== iso(first) && !(options.max && next > options.max),
  };
}
