// What a calendar shows and where its keys lead, the same for Calendar, for RangeCalendar and for the calendar of every
// picker in the four adapters. An adapter only draws it. A server draws the same: only the last part needs a page.
import { today } from '@internationalized/date';
import { formatCalendarDate, getCalendarMonth, isDateInRange, isDateRefused, monthNames, moveCalendarDate, weekdayNames, yearNames } from './calendar.js';
import type { CalendarDay, CalendarMonth, CalendarSystem, WeekdayFormat } from './calendar.js';
import { getDateRangeView } from './date-range.js';
import type { DateRangeChoice, DateRangePlace, DateRangeRules } from './date-range.js';
import { convertCalendarDate, getCalendarDateParts, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from './saudi-calendar.js';

/** A day as a calendar shows it. */
export interface CalendarDayState extends CalendarDay {
  /** The application refuses the day. It can have the focus and says why, but it cannot be chosen. */
  unavailable: boolean;
  /** The place of the day in the chosen range of a range calendar. */
  range?: DateRangePlace;
}

/** The days between which a calendar moves. */
export interface CalendarBounds { calendar?: CalendarSystem; min?: string; max?: string }
export interface CalendarViewOptions extends CalendarBounds, DateRangeRules {
  /** BCP 47 tag for the names of the months and the weekdays. */
  locale: string;
  /** A day of the first shown month. Without it the month of today, or the first or the last one inside `min` and `max`. */
  month?: string;
  /** The chosen day. */
  value?: string;
  /** In a range calendar the chosen range, and the choice that is under way. */
  range?: DateRangeChoice;
  /** The day under the pointer or with the focus, up to which a range calendar shows the choice. */
  reached?: string;
  weekStartsOn?: number;
  weekdayFormat?: WeekdayFormat;
  /** How many months are drawn side by side, and how many of them the page shows: on a small screen only the first. */
  months?: number;
  displayed?: number;
  /** The day that had the focus last. */
  focused?: string;
  /** The whole calendar is unavailable. */
  disabled?: boolean;
  /** The application is still looking up which days are free. */
  loading?: boolean;
}
export interface CalendarCell {
  day: CalendarDayState;
  /** There is no day here: each of two months shows its own days only, and a calendar system has an end. */
  empty: boolean;
  /** The day can have the focus, but nothing can be chosen with it now. */
  refused: boolean;
  /** The one day that Tab reaches. */
  tabStop: boolean;
  /** The place of the day in the range that the reached day would complete. */
  preview?: 'start' | 'middle' | 'end';
}
export interface CalendarViewMonth {
  /** The first day of the month, an ISO date. */
  first: string;
  label: string;
  /** Six weeks of seven days, so that the calendar keeps its height. */
  weeks: CalendarCell[][];
}
export interface CalendarWeekday {
  /** What stands above the days. */
  text: string;
  /** When that is long, what a small calendar shows in its place, and the text of all seven days, each on a line of its own:
   * the style sheet measures the widest of them, so that the seven change together. */
  compact?: string;
  texts?: string;
  /** The full name. */
  name: string;
}
export interface CalendarView {
  weekdays: CalendarWeekday[];
  months: CalendarViewMonth[];
  /** Whether a day inside `min` and `max` lies before and after the displayed months. */
  hasPrevious: boolean;
  hasNext: boolean;
}

const supportedDates: Readonly<Record<CalendarSystem, readonly [string, string]>> = { gregory: ['0001-01-01', '9999-12-31'], 'islamic-umalqura': [UMALQURA_MIN_DATE, UMALQURA_MAX_DATE] };
/** An ISO date, or nothing for a text that is none: an application may hold what the reader typed. */
const dateOf = (value: string | undefined) => value && isDateInRange(value) ? value : undefined;
const hold = (value: string, first: string, last: string) => value < first ? first : value > last ? last : value;
const riyadhToday = () => today('Asia/Riyadh').toString();
/** Months counted through the years of a calendar system, so that neighbours differ by one. */
function monthOf(value: string, calendar: CalendarSystem): number { const { year, month } = getCalendarDateParts(value, calendar); return year * 12 + month - 1; }
const firstDayOf = (month: number, calendar: CalendarSystem) => convertCalendarDate({ year: Math.floor(month / 12), month: month % 12 + 1, day: 1 }, calendar);
/** The month that stands first when `day` is asked for: at the end of a calendar system the last month stands in the last displayed place. */
const firstMonthOf = (day: string, calendar: CalendarSystem, displayed: number) => Math.min(monthOf(hold(day, ...supportedDates[calendar]), calendar), monthOf(supportedDates[calendar][1], calendar) - displayed + 1);

/** The first and the last day between `min` and `max` that the calendar system has. */
function boundsOf({ calendar = 'gregory', min, max }: CalendarBounds): [string, string] {
  const [first, last] = supportedDates[calendar];
  return [hold(dateOf(min) ?? first, first, last), hold(dateOf(max) ?? last, first, last)];
}

// The names need Intl, which is slow to ask, and an adapter may draw at each event. So the last months are kept; they hold
// nothing but the names and the days of the calendar.
const drawnMonths = new Map<string, { month: CalendarMonth; weekdays: CalendarWeekday[] }>();
function drawMonth(month: number, now: string, { calendar = 'gregory', locale, weekStartsOn = 0, weekdayFormat = 'short' }: CalendarViewOptions) {
  const key = [month, now, calendar, locale, weekStartsOn, weekdayFormat].join('/'), known = drawnMonths.get(key);
  if (known) return known;
  const data = getCalendarMonth({ month: firstDayOf(month, calendar), calendar, locale, weekStartsOn, weekdayFormat, fixedWeeks: true });
  const letters = (names: string[], most: number) => names.every(name => [...name].length <= most);
  const short = letters(data.weekdays, 4) ? undefined : weekdayNames(locale, 'short', weekStartsOn), compact = short && (letters(short, 4) ? short : weekdayNames(locale, 'narrow', weekStartsOn));
  const drawn = { month: data, weekdays: data.weekdays.map((text, index): CalendarWeekday => ({ text, ...(compact && { compact: compact[index], texts: data.weekdays.join('\n') }), name: data.weekdayNames[index]! })) };
  if (drawnMonths.size > 23) drawnMonths.clear();
  drawnMonths.set(key, drawn);
  return drawn;
}

const dayNames = new Map<string, string>();
/** The full date of a day: its name for a screen reader, and {date} in a text about it. */
export function getCalendarDayName(value: string, { locale, calendar = 'gregory' }: { locale: string; calendar?: CalendarSystem }): string {
  const key = [value, calendar, locale].join('/'), known = dayNames.get(key);
  if (known) return known;
  const name = formatCalendarDate(value, { locale, calendar, dateStyle: 'full' });
  if (dayNames.size > 499) dayNames.clear();
  dayNames.set(key, name);
  return name;
}

/** The months, weeks and days of a calendar. The tab stop is the day that had the focus last, the chosen day, today, the
 * first day of the month that can be chosen, or the first one that can have the focus. */
export function getCalendarView(options: CalendarViewOptions): CalendarView {
  const { calendar = 'gregory', min, max, months: count = 1, displayed = count, range, focused, disabled = false, loading = false } = options;
  const [low, high] = boundsOf(options), now = riyadhToday();
  const value = dateOf(range ? range.value[0] || range.value[1] : options.value);
  const inBounds = (date: string) => date >= low && date <= high;
  const shown = firstMonthOf(dateOf(options.month) ?? hold(now, low, high), calendar, displayed), first = firstDayOf(shown, calendar);
  // A limit that is no date leaves no day to choose, as in `isDateInRange`.
  const broken = Boolean(min && !dateOf(min)) || Boolean(max && !dateOf(max));
  const drawn = Array.from({ length: Math.min(count, monthOf(supportedDates[calendar][1], calendar) - shown + 1) }, (_, index) => drawMonth(shown + index, now, options));
  const days = drawn.map(({ month }) => month.days), all = days.flat();
  const choice = range && getDateRangeView(range, options, hold(all[0]!.value, low, high), hold(all.at(-1)!.value, low, high), options.reached);
  const cells = days.map(list => list.map((day): CalendarCell => {
    const empty = day.label === '' || (count > 1 && day.outside), outside = broken || !inBounds(day.value);
    const place = empty ? undefined : choice?.place(day.value);
    const unavailable = !empty && !outside && !loading && (choice ? choice.refuses(day.value) : isDateRefused(day.value, options));
    return {
      day: { ...day, disabled: disabled || outside || day.label === '', selected: choice ? place !== undefined : day.value === value, unavailable, ...(choice ? { range: place } : {}) },
      empty, refused: unavailable || loading, tabStop: false, preview: empty || disabled ? undefined : choice?.preview(day.value),
    };
  }));
  const reachable = cells.slice(0, displayed).flat().filter(({ day, empty }) => !empty && !day.disabled), free = reachable.filter(({ day }) => !day.unavailable);
  const stop = reachable.find(({ day }) => day.value === focused) ?? free.find(({ day }) => day.selected) ?? free.find(({ day }) => day.today)
    ?? free.find(({ day }) => !day.outside) ?? reachable.find(({ day }) => !day.outside) ?? reachable[0];
  if (stop) stop.tabStop = true;
  return {
    weekdays: drawn[0]!.weekdays,
    months: drawn.map(({ month }, index) => ({ first: firstDayOf(shown + index, calendar), label: month.label, weeks: Array.from({ length: 6 }, (_, week) => cells[index]!.slice(week * 7, week * 7 + 7)) })),
    hasPrevious: getCalendarStep(first, 'previous', { ...options, displayed }) !== undefined, hasNext: getCalendarStep(first, 'next', { ...options, displayed }) !== undefined,
  };
}

/** The first day of the month that stands first after a press on a month button, or nothing when no day inside `min` and
 * `max` lies there. `shown` is a day of the month that stands first before it. */
export function getCalendarStep(shown: string, way: 'previous' | 'next', { displayed = 1, ...bounds }: CalendarBounds & { displayed?: number }): string | undefined {
  const { calendar = 'gregory' } = bounds, [low, high] = boundsOf(bounds), first = firstMonthOf(shown, calendar, displayed);
  if (way === 'previous' ? first <= monthOf(low, calendar) : first + displayed - 1 >= monthOf(high, calendar)) return undefined;
  return firstDayOf(first + (way === 'previous' ? -1 : 1), calendar);
}

/** The day that a key leads to from a day of the grid; nothing for a key that the grid does not use. A key that would leave
 * `min` and `max` leads to the first or the last day inside them, which may be the day itself. */
export function getCalendarKeyTarget(value: string, { key, shiftKey, altKey, ctrlKey, metaKey }: { key: string; shiftKey?: boolean; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }, { weekStartsOn = 0, rtl, ...bounds }: CalendarBounds & { weekStartsOn?: number; rtl?: boolean }): string | undefined {
  if (altKey || ctrlKey || metaKey) return undefined;
  const column = (new Date(`${value}T00:00:00Z`).getUTCDay() - weekStartsOn + 7) % 7, forward = rtl ? -1 : 1, page = shiftKey ? 'year' : 'month';
  const steps: Readonly<Record<string, readonly [amount: number, unit: 'day' | 'month' | 'year']>> = {
    ArrowRight: [forward, 'day'], ArrowLeft: [-forward, 'day'], ArrowDown: [7, 'day'], ArrowUp: [-7, 'day'],
    Home: [-column, 'day'], End: [6 - column, 'day'], PageDown: [1, page], PageUp: [-1, page],
  };
  if (!Object.hasOwn(steps, key)) return undefined;
  const [amount, unit] = steps[key]!, [low, high] = boundsOf(bounds);
  try { return hold(moveCalendarDate(value, amount, unit, bounds.calendar), low, high); }
  catch (error) { if (error instanceof RangeError) return amount < 0 ? low : high; throw error; }
}

/** A day of the month that has to stand first so that `day` can be seen, or nothing while it is in a displayed month. Going
 * on, the month of the day stands last. `shown` is a day of the first shown month. */
export function getCalendarPage(day: string, shown: string, { calendar = 'gregory', displayed = 1 }: { calendar?: CalendarSystem; displayed?: number }): string | undefined {
  const date = hold(day, ...supportedDates[calendar]), target = monthOf(date, calendar), first = firstMonthOf(shown, calendar, displayed);
  if (target >= first && target < first + displayed) return undefined;
  return target < first || displayed === 1 ? date : moveCalendarDate(date, 1 - displayed, 'month', calendar);
}

export interface CalendarMonthChoice {
  /** The first day of the month, an ISO date. */
  value: string;
  label: string;
  selected: boolean;
  /** No day of the month lies inside `min` and `max`. */
  disabled: boolean;
}
export interface CalendarMonthChoices {
  months: CalendarMonthChoice[];
  /** A year leads to the same month of it, moved inside `min` and `max`. */
  years: Omit<CalendarMonthChoice, 'disabled'>[];
}
const drawnChoices = new Map<string, CalendarMonthChoices>();

/** The months of the shown year and the years between `min` and `max`, for the two selects of a calendar. Without a limit
 * the years begin 100 years before today and end 10 years after it. The shown year is always among them. */
export function getCalendarMonthChoices({ month, locale, calendar = 'gregory', ...limits }: CalendarBounds & { month: string; locale: string }): CalendarMonthChoices {
  const now = riyadhToday(), key = [month, now, calendar, locale, limits.min, limits.max].join('/'), known = drawnChoices.get(key);
  if (known) return known;
  const bounds = boundsOf({ calendar, ...limits }), low = monthOf(bounds[0], calendar), high = monthOf(bounds[1], calendar), shown = monthOf(month, calendar);
  const yearOf = (index: number) => Math.floor(index / 12), shownYear = yearOf(shown), [firstDate, lastDate] = supportedDates[calendar];
  const thisYear = yearOf(monthOf(hold(now, firstDate, lastDate), calendar)), nameMonth = monthNames(locale, calendar), nameYear = yearNames(locale, calendar);
  let from = dateOf(limits.min) ? yearOf(low) : Math.max(thisYear - 100, yearOf(low)), to = dateOf(limits.max) ? yearOf(high) : Math.min(thisYear + 10, yearOf(high));
  // One limit alone can lie before or after all of these years.
  if (from > to) { if (dateOf(limits.min)) to = Math.min(from + 10, yearOf(high)); else from = Math.max(to - 100, yearOf(low)); }
  const years = [...new Set([...Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index), shownYear])].sort((a, b) => a - b);
  const choices = {
    months: Array.from({ length: 12 }, (_, index) => { const month = shownYear * 12 + index; return { value: firstDayOf(month, calendar), label: nameMonth(shownYear, index + 1), selected: month === shown, disabled: month < low || month > high }; }),
    years: years.map(year => { const month = year * 12 + shown % 12; return { value: firstDayOf(year === shownYear ? shown : Math.min(Math.max(month, low), high), calendar), label: nameYear(year), selected: year === shownYear }; }),
  };
  if (drawnChoices.size > 23) drawnChoices.clear();
  drawnChoices.set(key, choices);
  return choices;
}

/** The text of the information about the supported range: the words of the application and the two dates, which read from
 * left to right in every language. */
export function getSupportedRangeText(label?: string | null): string {
  return [label, `\u2066${UMALQURA_MIN_DATE} – ${UMALQURA_MAX_DATE}\u2069`].filter(Boolean).join(' ');
}

/** Tells how many of the two months that a calendar draws the page shows, now and whenever that changes: where there is no
 * room for both, the style sheet leaves out the second. */
export function observeDisplayedMonths(root: HTMLElement, change: (displayed: number) => void): { destroy(): void } {
  const months = [...root.querySelectorAll<HTMLElement>('.hw-calendar-month')], view = root.ownerDocument.defaultView;
  if (months.length < 2) return { destroy() {} };
  let known = 0;
  const look = () => { const displayed = Math.max(1, months.filter(month => view?.getComputedStyle(month).display !== 'none').length); if (displayed !== known) change(known = displayed); };
  look();
  // The first month is watched too: a calendar in a dialog may open on a page that has become smaller.
  const observer = view?.ResizeObserver && new view.ResizeObserver(look);
  months.forEach(month => observer?.observe(month));
  return { destroy: () => observer?.disconnect() };
}
