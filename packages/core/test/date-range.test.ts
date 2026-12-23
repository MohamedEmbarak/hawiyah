import { afterEach, expect, it, vi } from 'vitest';
import { getDateRangeView, getDateRangeViolation, selectRangeDate } from '../src/date-range.js';
import type { DateRange, DateRangeViolationOptions } from '../src/date-range.js';
import { getDateViolation, resetTextWarnings } from '../src/index.js';

afterEach(() => { vi.restoreAllMocks(); resetTextWarnings(); });

it('[RANGE-CALENDAR-01] selectRangeDate: the first day waits, the second completes, the next begins again', () => {
  const value = ['2026-10-01', '2026-10-05'] as const, first = '2026-10-14';
  expect(selectRangeDate({ value: ['', ''] }, first)).toEqual({ value: ['', ''], pending: first, complete: false });
  expect(selectRangeDate({ value }, first)).toEqual({ value, pending: first, complete: false });
  expect(selectRangeDate({ value, pending: first }, '2026-10-20')).toEqual({ value: [first, '2026-10-20'], pending: undefined, complete: true });
  expect(selectRangeDate({ value, pending: first }, '2026-10-02')).toEqual({ value: ['2026-10-02', first], pending: undefined, complete: true });
  expect(selectRangeDate({ value, pending: first }, first)).toEqual({ value: [first, first], pending: undefined, complete: true });
});

it('[RANGE-LIMITS-01] getDateRangeViolation names the first violation, in one order', () => {
  const check = (range: DateRange, options: Partial<DateRangeViolationOptions> = {}) => getDateRangeViolation(range, { calendar: 'gregory', ...options });
  const limits = { min: '2026-10-05', max: '2026-10-30', minDays: 2, maxDays: 5, isDateDisabled: () => true };
  // One table: the range, what it is asked against, the answer. Every line breaks the rules of the lines below it too.
  const table: [DateRange, Partial<DateRangeViolationOptions>, string][] = [
    [['', ''], limits, ''],
    [['soon', '1900-01-01'], { ...limits, calendar: 'islamic-umalqura' }, 'invalid'],
    [['1900-01-01', 'soon'], { ...limits, calendar: 'islamic-umalqura' }, 'unsupported'],
    [['2026-10-01', 'soon'], limits, 'outOfRange'],
    [['2026-10-31', '2026-10-01'], { ...limits, max: '2026-10-31' }, 'outOfRange'],
    [['2026-10-06', ''], limits, 'incomplete'], [['', '2026-10-06'], limits, 'incomplete'],
    [['2026-10-08', '2026-10-06'], limits, 'order'],
    [['2026-10-06', '2026-10-06'], limits, 'tooShort'], [['2026-10-06', '2026-10-11'], limits, 'tooLong'],
    [['2026-10-06', '2026-10-10'], limits, 'unavailable'], [['2026-10-06', '2026-10-10'], { ...limits, isDateDisabled: undefined }, ''],
  ];
  for (const [range, options, violation] of table) expect(check(range, options), range.join(' – ')).toBe(violation);
  // One date is enough for a range without an end, and it is judged like any other.
  expect(check(['2026-10-06', ''], { openEnded: true, minDays: 9 })).toBe(''); expect(check(['', '2026-10-06'], { openEnded: true, disabledDates: ['2026-10-06'] })).toBe('unavailable'); expect(check(['2026-10-01', ''], { openEnded: true, min: '2026-10-05' })).toBe('outOfRange');
  // Days are counted on the ISO dates, also across the change of a clock and in the other calendar.
  expect(check(['2026-03-01', '2026-03-31'], { minDays: 31, maxDays: 31 })).toBe(''); expect(check(['2026-03-01', '2026-03-31'], { calendar: 'islamic-umalqura', minDays: 31, maxDays: 31 })).toBe('');
});

it('[RANGE-LIMITS-01] a refused day between the two is allowed only with allowUnavailable, and the two ends never are', () => {
  const check = (range: DateRange, options: Partial<DateRangeViolationOptions> = {}) => getDateRangeViolation(range, { calendar: 'gregory', disabledDates: ['2026-10-14'], ...options });
  expect(check(['2026-10-12', '2026-10-16'])).toBe('unavailable'); expect(check(['2026-10-12', '2026-10-16'], { allowUnavailable: true })).toBe(''); expect(check(['2026-10-15', '2026-10-16'])).toBe('');
  for (const range of [['2026-10-14', '2026-10-16'], ['2026-10-12', '2026-10-14'], ['2026-10-14', '2026-10-14']] as const) expect(check(range, { allowUnavailable: true }), range.join(' – ')).toBe('unavailable');
  // The function learns the first day for every other one, not for the first itself.
  const asked: [string, string | undefined][] = []; check(['2026-10-15', '2026-10-17'], { isDateDisabled: (value, start) => { asked.push([value, start]); return false; } });
  expect(asked.sort()).toEqual([['2026-10-15', undefined], ['2026-10-16', '2026-10-15'], ['2026-10-17', '2026-10-15']]);
});

it('[RANGE-LIMITS-02] after the first day the choice stops at the limits and at a refused day, in both directions', () => {
  const view = (rules: Parameters<typeof getDateRangeView>[1], reached?: string) => getDateRangeView({ value: ['', ''], pending: '2026-10-14' }, rules, '2026-10-01', '2026-10-31', reached);
  const free = (rules: Parameters<typeof getDateRangeView>[1]) => { const { refuses } = view(rules); return Array.from({ length: 31 }, (_, index) => index + 1).filter(day => !refuses(`2026-10-${String(day).padStart(2, '0')}`)); };
  expect(free({ minDays: 3, maxDays: 4 })).toEqual([11, 12, 14, 16, 17]); expect(free({ disabledDates: ['2026-10-12', '2026-10-17', '2026-10-20'] })).toEqual([13, 14, 15, 16]);
  expect(free({ disabledDates: ['2026-10-12', '2026-10-17'], allowUnavailable: true, maxDays: 5 })).toEqual([10, 11, 13, 14, 15, 16, 18]);
  expect(free({ isDateDisabled: (value, start) => start === '2026-10-14' && value > '2026-10-15', maxDays: 3 })).toEqual([12, 13, 14, 15]);
  // Nothing is shown up to a day that completes no range.
  expect(view({ maxDays: 3 }, '2026-10-16').preview('2026-10-15')).toBe('middle'); expect(view({ maxDays: 3 }, '2026-10-17').preview('2026-10-15')).toBeUndefined();
});

it('[CALENDAR-15] lists, weekdays and the function refuse a date together, and an entry that is no date is reported once', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const check = (value: string) => getDateViolation(value, { calendar: 'gregory', disabledDates, disabledWeekdays: [5, 6], isDateDisabled: date => date === '2026-10-12' });
  const disabledDates = ['2026-10-14', '14/10/2026', '2026-02-30'];
  expect(['2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16', '2026-10-17', '2026-10-18'].map(check)).toEqual(['unavailable', '', 'unavailable', '', 'unavailable', 'unavailable', '']);
  expect(warn.mock.calls.map(([message]) => /"([^"]+)" in disabledDates/u.exec(String(message))?.[1])).toEqual(['14/10/2026', '2026-02-30']);
  check('2026-10-13'); expect(warn).toHaveBeenCalledTimes(2);
});
