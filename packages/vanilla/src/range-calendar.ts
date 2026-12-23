import { getDateRangeViolation, isDateInRange } from '@hawiyah/core';
import type { DateRange } from '@hawiyah/core';
import { createCleanup, fillText, observeRangeChoice, selectRangeDate } from '@hawiyah/core/internal';
import { drawCalendar } from './calendar.js';
import type { CalendarViewController, CalendarViewOptions } from './calendar.js';
import { emit, ownText, requireText, text } from './dom.js';

/** Each text is also read from `data-hw-<kebab-name>` on the root. The range is read from data-hw-start and data-hw-end. */
export interface RangeCalendarOptions extends CalendarViewOptions {
  /** The first and the last day as Gregorian ISO dates; ['', ''] while nothing is chosen. */
  value?: DateRange;
  /** Names under which a form submits the two dates (data-hw-start-name, data-hw-end-name). */
  startName?: string; endName?: string;
  /** Said after the first day, for example the request to choose the last one (data-hw-start-message). */
  startMessage?: string;
  /** The shortest and the longest range in days (data-hw-min-days, data-hw-max-days). Both ends count, so 1 is one day. */
  minDays?: number; maxDays?: number;
  /** A range may go across days that cannot be chosen (data-hw-allow-unavailable). */
  allowUnavailable?: boolean;
  /** Refuses a day; start is the first day while the last one is asked for. */
  isDateDisabled?: (value: string, start?: string) => boolean;
  /** The reason for one day. It is used instead of unavailableMessage when it returns a text. */
  getUnavailableMessage?: (value: string, start?: string) => string;
  /** Said once after the reader chose a range (data-hw-selected-message="… {start} … {end}", the full dates). */
  getSelectedMessage?: string | ((range: DateRange) => string);
  /** Called once for each complete range. */
  onValueChange?: (value: [string, string]) => void;
}
export interface RangeCalendarController extends CalendarViewController { readonly value: [string, string]; setValue(value: DateRange): void }

/** A calendar in which the reader chooses the first and the last day of a range. */
export function createRangeCalendar(root: HTMLElement, options: RangeCalendarOptions = {}): RangeCalendarController {
  const scope = createCleanup(), initial: DateRange = options.value ?? [root.dataset.hwStart ?? '', root.dataset.hwEnd ?? ''];
  const valid = ([start, end]: DateRange): [string, string] => [start, end].every(date => !date || isDateInRange(date)) ? [start, end] : ['', ''];
  const textOf = ([start, end]: DateRange) => `${start}/${end}`;
  let value = valid(initial), pending: string | undefined, reached: string | undefined;
  const days = (given: number | undefined, attribute: string | undefined) => given ?? (attribute ? Number(attribute) : undefined);
  const report = () => { emit<'RangeCalendar'>(root, { value: [...value] }); options.onValueChange?.([...value]); };
  const { draw, adopt, changed, controller } = drawCalendar(scope, root, options, 'RangeCalendar', {
    isDateDisabled: options.isDateDisabled, getUnavailableMessage: options.getUnavailableMessage,
    chosen: () => textOf(value), anchor: () => value[0] || value[1],
    range: () => ({ value, pending }), reached: () => reached,
    limits: () => ({ minDays: days(options.minDays, root.dataset.hwMinDays), maxDays: days(options.maxDays, root.dataset.hwMaxDays), allowUnavailable: options.allowUnavailable ?? root.dataset.hwAllowUnavailable === 'true' }),
    choose(date, rules) {
      const next = selectRangeDate({ value, pending }, date), before = textOf(value);
      if (next.complete && getDateRangeViolation(next.value, rules) !== '') return false;
      pending = next.pending; reached = undefined; value = [next.value[0], next.value[1]];
      return { complete: next.complete, report() { if (textOf(value) !== before) { report(); changed(); } } };
    },
    chosenMessage(name) { const message = ownText(root, 'getSelectedMessage', options.getSelectedMessage); return typeof message === 'function' ? message([...value]) || undefined : message && fillText('RangeCalendar', 'getSelectedMessage', message, { start: name(value[0]), end: name(value[1]) }); },
    prompt() { const message = text(root, 'startMessage', options.startMessage); return requireText('RangeCalendar', 'startMessage', message) && pending ? message : undefined; },
    names: [options.startName ?? root.dataset.hwStartName ?? '', options.endName ?? root.dataset.hwEndName ?? ''],
    // A form never submits a range that the calendar would not let the reader choose.
    submitted: rules => getDateRangeViolation(value, rules) === '' ? value : ['', ''],
    reset() { const before = textOf(value); value = valid(initial); pending = reached = undefined; return () => { if (textOf(value) !== before) report(); }; },
  });
  const observer = observeRangeChoice(root, { active: () => pending !== undefined, reach(date) { if (date !== reached) { reached = date; draw(); } }, drop() { pending = reached = undefined; draw(); } });
  scope.add(() => observer.destroy());
  draw();
  return {
    get value(): [string, string] { return [...value]; }, get calendar() { return controller.calendar; }, get month() { return controller.month; },
    setValue(range) { if (scope.destroyed || textOf(valid(range)) !== textOf(range)) return; value = valid(range); pending = reached = undefined; adopt(); },
    setMonth: controller.setMonth, setCalendar: controller.setCalendar, setLoading: controller.setLoading, focus: controller.focus, destroy: controller.destroy,
  };
}
