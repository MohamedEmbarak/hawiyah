import { getDateViolation, type CalendarSystem } from './calendar.js';
import { normalizeDigits } from './controls.js';
import { convertCalendarDate, getCalendarDateParts } from './saudi-calendar.js';
import { UMALQURA_FIRST_YEAR, UMALQURA_LAST_YEAR } from './ummalqura-data.js';

export type DateFieldPart = 'day' | 'month' | 'year';
/** The texts of the three inputs. */
export type DateFieldParts = Record<DateFieldPart, string>;
/** The three inputs in the order they are shown, in every language. */
export const DATE_FIELD_PARTS: readonly DateFieldPart[] = ['day', 'month', 'year'];

/** Why three texts are not a date; '' when they are one. */
export type DateFieldsViolation = '' | 'empty' | 'incomplete' | 'invalid' | 'unsupported';
export interface DateFieldsOptions {
  calendar?: CalendarSystem;
  /** Inclusive bounds, Gregorian ISO dates in either calendar. */
  min?: string;
  max?: string;
}
export interface DateFieldsResult {
  /** The Gregorian ISO date, or '' with any violation. */
  value: string;
  violation: DateFieldsViolation;
  /** The input to correct; '' without a violation. */
  part: DateFieldPart | '';
}

/** The text of one input as it is read and kept: Arabic-Indic and Persian digits become Latin, and the spaces and
 * direction marks that come with a pasted text are removed. Every other character stays, so it can be corrected. */
export function normalizeDateFieldText(text: string): string {
  return normalizeDigits(text).replace(/[\s\p{Cf}]/gu, '');
}

/** The date of three texts. The first violation is reported in one order for every adapter: nothing entered,
 * a part missing (a year has four digits), not a date of the calendar, outside the range the calendar can show,
 * outside `min` and `max` ('invalid'). Whether an empty group is an error is the form's question. */
export function parseDateFields(parts: DateFieldParts, options: DateFieldsOptions = {}): DateFieldsResult {
  const { calendar = 'gregory', min, max } = options;
  const day = normalizeDateFieldText(parts.day), month = normalizeDateFieldText(parts.month), year = normalizeDateFieldText(parts.year);
  const refuse = (violation: DateFieldsViolation, part: DateFieldPart): DateFieldsResult => ({ value: '', violation, part });
  if (!day && !month && !year) return refuse('empty', 'day');
  if (!day) return refuse('incomplete', 'day');
  if (!month) return refuse('incomplete', 'month');
  if (/^\d{0,3}$/u.test(year)) return refuse('incomplete', 'year');
  // No month has more days, so this day is wrong whatever the month is. Three months of the Umm al-Qura table have a day 31 too.
  if (!/^\d{1,2}$/u.test(day) || Number(day) < 1 || Number(day) > 31) return refuse('invalid', 'day');
  if (!/^\d{1,2}$/u.test(month) || Number(month) < 1 || Number(month) > 12) return refuse('invalid', 'month');
  if (!/^\d{4}$/u.test(year) || Number(year) < 1) return refuse('invalid', 'year');
  if (calendar === 'islamic-umalqura' && (Number(year) < UMALQURA_FIRST_YEAR || Number(year) > UMALQURA_LAST_YEAR)) return refuse('unsupported', 'year');
  let value: string;
  // Year and month are possible here, so a refused conversion is a day the month does not have.
  try { value = convertCalendarDate({ year: Number(year), month: Number(month), day: Number(day) }, calendar); }
  catch { return refuse('invalid', 'day'); }
  if (getDateViolation(value, { calendar, min, max })) return refuse('invalid', partOutside(value, min && value < min ? min : max, calendar));
  return { value, violation: '', part: '' };
}

/** The largest part in which a date outside the bounds differs from the bound it crosses. */
function partOutside(value: string, bound: string | undefined, calendar: CalendarSystem): DateFieldPart {
  const date = getDateFieldParts(value, calendar), limit = getDateFieldParts(bound ?? '', calendar);
  return date.year !== limit.year ? 'year' : date.month !== limit.month ? 'month' : 'day';
}

/** The three texts of an ISO date in a calendar; three empty texts when the value is empty, is no date, or is
 * outside the range of the calendar. */
export function getDateFieldParts(value: string, calendar: CalendarSystem = 'gregory'): DateFieldParts {
  try {
    const { day, month, year } = getCalendarDateParts(value, calendar);
    return { day: String(day), month: String(month), year: String(year).padStart(4, '0') };
  } catch { return { day: '', month: '', year: '' }; }
}

/** What the reader typed, the value it gave, and the calendar it was typed for. */
export interface DateFieldsDraft { readonly parts: DateFieldParts; readonly value: string; readonly calendar: CalendarSystem }
export interface DateFieldsStateOptions extends DateFieldsOptions {
  /** Three empty inputs are a violation ('empty') only when a date is required. */
  required?: boolean;
  /** A read-only group shows and submits the date it holds, as a native read-only input does: `min` and `max`
   * limit what the reader enters. */
  readOnly?: boolean;
}
export interface DateFieldsState extends DateFieldsResult {
  /** The texts the three inputs show. */
  parts: DateFieldParts;
  /** The held value is a date or a text that the inputs cannot show. The violation is reported at once, because
   * three empty inputs would hide the value. */
  unshown: boolean;
}

/** What DateFields shows, submits and reports for the held `value`. The typed draft is shown while it belongs to
 * that value. A value from the application replaces it, and so does a change of calendar, which writes a valid
 * value in the new calendar and keeps texts that are not a date. */
export function getDateFieldsState(value: string, draft: DateFieldsDraft | undefined, options: DateFieldsStateOptions = {}): DateFieldsState {
  const calendar = options.calendar ?? 'gregory';
  const typed = draft !== undefined && draft.value === value && (value === '' || draft.calendar === calendar);
  const parts = typed ? draft.parts : getDateFieldParts(value, calendar);
  const result = parseDateFields(parts, options.readOnly && value !== '' ? { calendar } : options);
  if (result.violation !== 'empty') return { parts, unshown: false, ...result };
  if (!typed && value !== '') return { parts, unshown: true, value: '', violation: getDateViolation(value, { calendar }) === 'unsupported' ? 'unsupported' : 'invalid', part: 'day' };
  return { parts, unshown: false, value: '', violation: options.required ? 'empty' : '', part: options.required ? 'day' : '' };
}

/** A message split at its ISO dates. Each date is isolated left to right, because Arabic text reorders its parts. */
export function splitDateMessage(message: string): { text: string; date: boolean }[] {
  return message.split(/([0-9\u0660-\u0669]{4}-[0-9\u0660-\u0669]{2}-[0-9\u0660-\u0669]{2})/u)
    .map((text, index) => ({ text, date: index % 2 === 1 })).filter(part => part.text !== '');
}

/** The autocomplete token of one input: "bday" becomes "bday-day", "bday-month" and "bday-year". Browsers hold a
 * birth date in the Gregorian calendar, so another calendar gets none. Every other value is used as it is. */
export function getDateFieldAutocomplete(autocomplete: string | undefined, part: DateFieldPart, calendar: CalendarSystem = 'gregory'): string | undefined {
  if (!autocomplete || !/(?:^|\s)bday$/u.test(autocomplete)) return autocomplete || undefined;
  return calendar === 'gregory' ? `${autocomplete}-${part}` : undefined;
}
