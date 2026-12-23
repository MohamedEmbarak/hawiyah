// A range of days: how two choices make one, which ranges are allowed, and what a calendar shows of it.
import { isDateInRange, isDateRefused } from './calendar.js';
import type { CalendarSystem, DateRefusalOptions } from './calendar.js';
import { observeFieldFocus } from './field-focus.js';
import { isCalendarDateSupported } from './saudi-calendar.js';

/** The first and the last day as Gregorian ISO dates; ['', ''] while there is no range. */
export type DateRange = readonly [start: string, end: string];
/** The first constraint that a range violates; '' when there is none. */
export type DateRangeViolation = '' | 'invalid' | 'unsupported' | 'outOfRange' | 'incomplete' | 'order' | 'tooShort' | 'tooLong' | 'unavailable';

/** What a calendar asks of a range beside the limits of its days. */
export interface DateRangeRules extends Omit<DateRefusalOptions, 'isDateDisabled'> {
  /** The application's predicate for dates that cannot be chosen. `start` is the first day while the last one is asked for. */
  isDateDisabled?: (value: string, start?: string) => boolean;
  /** The shortest and the longest range in days. Both ends count, so 1 is one day. */
  minDays?: number;
  maxDays?: number;
  /** A range may go across days that cannot be chosen. Its two ends never are such days. */
  allowUnavailable?: boolean;
}
/** When the reason for an unavailable day is required, for the report of a missing one; nothing while every day is free. */
export function getRefusalRule(rules: DateRangeRules): string | undefined {
  const rule = (['isDateDisabled', 'disabledDates', 'disabledWeekdays', 'minDays', 'maxDays'] as const).find(name => rules[name] !== undefined);
  return rule && `${rule} is given`;
}
export interface DateRangeViolationOptions extends DateRangeRules {
  calendar: CalendarSystem;
  min?: string;
  max?: string;
  /** One of the two dates may be missing. */
  openEnded?: boolean;
}

const dayMilliseconds = 86_400_000;
const dayNumber = (value: string) => Date.parse(`${value}T00:00:00Z`) / dayMilliseconds;
const dayAfter = (value: string, amount: number) => new Date((dayNumber(value) + amount) * dayMilliseconds).toISOString().slice(0, 10);

/** The first of the refused days that a walk from one day to another meets, both of them left out. */
function firstRefused(from: string, to: string, rules: DateRangeRules, start: string): string | undefined {
  if (!rules.isDateDisabled && !rules.disabledDates && !rules.disabledWeekdays) return undefined;
  const step = to < from ? -1 : 1;
  for (let day = from; (day = dayAfter(day, step)) !== to && (step > 0 ? day < to : day > to);) if (isDateRefused(day, rules, start)) return day;
  return undefined;
}

/** Names the first constraint a range violates, in one order for every adapter and for a server that checks again. Each
 * date on its own, the first before the last: no date ('invalid'), outside the range of the calendar system
 * ('unsupported'), outside `min` and `max` ('outOfRange'). Then the two together: one is missing ('incomplete'), the last
 * day before the first ('order'), too few or too many days ('tooShort', 'tooLong'), and a day that the application refuses,
 * one of the two or, without `allowUnavailable`, one between them ('unavailable'). An empty range violates nothing. The days
 * are counted on the ISO dates, so their number is the same in both calendars. */
export function getDateRangeViolation(range: DateRange, options: DateRangeViolationOptions): DateRangeViolation {
  const [start, end] = range, { calendar, min, max, minDays, maxDays, openEnded, allowUnavailable } = options;
  if (!start && !end) return '';
  for (const date of [start, end]) {
    if (!date) continue;
    if (!isDateInRange(date)) return 'invalid';
    if (!isCalendarDateSupported(date, calendar)) return 'unsupported';
    if (!isDateInRange(date, min, max)) return 'outOfRange';
  }
  if (!start || !end) return !openEnded ? 'incomplete' : isDateRefused(start || end, options) ? 'unavailable' : '';
  if (end < start) return 'order';
  const days = dayNumber(end) - dayNumber(start) + 1;
  if (minDays !== undefined && days < minDays) return 'tooShort';
  if (maxDays !== undefined && days > maxDays) return 'tooLong';
  return isDateRefused(start, options) || isDateRefused(end, options, start) || (!allowUnavailable && firstRefused(start, end, options, start)) ? 'unavailable' : '';
}

/** The range that is chosen, and a choice that is under way. */
export interface DateRangeChoice {
  value: DateRange;
  /** The first day, while the last one is still missing. */
  pending?: string;
}

/** The next step of a choice. The first day waits for the last; then the earlier of the two is the start, and the same day
 * twice is a range of one day. The value changes only with `complete`. */
export function selectRangeDate({ value, pending }: DateRangeChoice, date: string): { value: DateRange; pending: string | undefined; complete: boolean } {
  if (!pending) return { value, pending: date, complete: false };
  return { value: date < pending ? [date, pending] : [pending, date], pending: undefined, complete: true };
}

export type DateRangePlace = 'start' | 'middle' | 'end' | 'single';
export interface DateRangeView {
  /** The place of a day in the chosen range. A first day that waits for the last stands alone. */
  place(date: string): DateRangePlace | undefined;
  /** The place of a day in the range that the reached day would complete. */
  preview(date: string): Exclude<DateRangePlace, 'single'> | undefined;
  /** Whether the choice cannot go on with a day: the application refuses it, or no allowed range ends there. */
  refuses(date: string): boolean;
}

const placeIn = (date: string, start: string, end: string): DateRangePlace | undefined =>
  date === start ? date === end || !end ? 'single' : 'start' : date === end ? start ? 'end' : 'single' : start && end && date > start && date < end ? 'middle' : undefined;

/** What a calendar shows of a range. `reached` is the day under the pointer or with the focus; `first` and `last` are the
 * ends of what is shown. */
export function getDateRangeView({ value, pending }: DateRangeChoice, rules: DateRangeRules, first: string, last: string, reached?: string): DateRangeView {
  if (!pending) return { place: date => placeIn(date, value[0], value[1]), preview: () => undefined, refuses: date => isDateRefused(date, rules) };
  const { minDays, maxDays, allowUnavailable } = rules;
  // Behind a refused day no range can end, so one walk to each end of what is shown is enough.
  const before = !allowUnavailable && first < pending ? firstRefused(pending, first, rules, pending) : undefined;
  const after = !allowUnavailable && last > pending ? firstRefused(pending, last, rules, pending) : undefined;
  const refuses = (date: string) => {
    if (date === pending) return false;
    const days = Math.abs(dayNumber(date) - dayNumber(pending)) + 1;
    return (minDays !== undefined && days < minDays) || (maxDays !== undefined && days > maxDays) || Boolean(before && date < before) || Boolean(after && date > after) || isDateRefused(date, rules, pending);
  };
  const [start, end] = reached && reached !== pending && !refuses(reached) ? reached < pending ? [reached, pending] : [pending, reached] : [];
  return {
    place: date => date === pending ? 'single' : undefined,
    preview: date => start && end ? placeIn(date, start, end) as 'start' | 'middle' | 'end' | undefined : undefined,
    refuses,
  };
}

export interface DateRangeChoiceHandlers {
  /** Whether a first day waits for the last. */
  active: () => boolean;
  /** The pointer or the focus reached a day; nothing when the pointer left and no day has the focus. */
  reach: (date: string | undefined) => void;
  /** Escape, or focus that left the calendar, ends the choice. */
  drop: () => void;
}
/** Follows a choice of two days in the calendar `root`. The Escape that ends it is prevented, so a dialog around the
 * calendar closes only with the next one. */
export function observeRangeChoice(root: HTMLElement, { active, reach, drop }: DateRangeChoiceHandlers): { destroy(): void } {
  const dayOf = (target: EventTarget | null | undefined) => (target as Element | null)?.closest?.<HTMLElement>('.hw-calendar-day')?.dataset.date;
  // Safari gives a pressed button no focus, so a press inside the calendar can look like focus that leaves it.
  let pressed = false;
  const over = (event: Event) => { const date = dayOf(event.target); if (date && active()) reach(date); };
  const listeners: Record<string, (event: Event) => void> = {
    mouseover: over,
    mouseleave: () => { if (active()) reach(dayOf((root.getRootNode() as Document | ShadowRoot).activeElement)); },
    mousedown: () => { pressed = true; },
    focusin: event => { pressed = false; over(event); },
    keydown: event => { if ((event as KeyboardEvent).key === 'Escape' && !event.defaultPrevented && active()) { event.preventDefault(); drop(); } },
  };
  for (const [type, listener] of Object.entries(listeners)) root.addEventListener(type, listener);
  const focus = observeFieldFocus(root, { leave: () => { if (!pressed && active()) drop(); pressed = false; } });
  return { destroy() { focus.destroy(); for (const [type, listener] of Object.entries(listeners)) root.removeEventListener(type, listener); } };
}
