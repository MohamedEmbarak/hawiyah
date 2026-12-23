import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCalendarKeyTarget, getCalendarMonthChoices, getCalendarPage, getCalendarStep, getCalendarView, observeDisplayedMonths } from '../src/calendar-view.js';
import type { CalendarCell, CalendarView, CalendarViewOptions } from '../src/calendar-view.js';
import { UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from '../src/index.js';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-14T09:00:00Z')); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.body.replaceChildren(); });

const show = (options: Partial<CalendarViewOptions> = {}) => getCalendarView({ locale: 'en-GB', ...options });
const cells = (view: CalendarView, month = 0) => view.months[month]!.weeks.flat();
const values = (view: CalendarView, holds: (cell: CalendarCell) => boolean) => view.months.flatMap((_, month) => cells(view, month)).filter(holds).map(cell => cell.day.value);
const stop = (options: Partial<CalendarViewOptions> = {}) => values(show(options), cell => cell.tabStop);
const labels = (view: CalendarView) => view.months.map(month => month.label);
/** Friday and Saturday. */
const weekend = [5, 6];

describe('getCalendarView', () => {
  it('[CALENDAR-10] shows six weeks of the month of the value, of a given month, or of today', () => {
    const view = show();
    expect(labels(view)).toEqual(['October 2026']); expect(view.months[0]!.first).toBe('2026-10-01');
    expect(view.months[0]!.weeks.map(week => week.length)).toEqual([7, 7, 7, 7, 7, 7]);
    expect([cells(view)[0]!.day.value, cells(view)[4]!.day.value, cells(view)[41]!.day.value]).toEqual(['2026-09-27', '2026-10-01', '2026-11-07']);
    expect(values(view, cell => cell.day.today)).toEqual(['2026-10-14']);
    expect(labels(show({ value: '2027-02-03' }))).toEqual(['February 2027']); expect(labels(show({ value: '2027-02-03', month: '2026-12-31' }))).toEqual(['December 2026']);
    // A value outside the limits is no place to begin, and neither is text that is no date.
    expect(labels(show({ value: '2027-02-03', max: '2026-12-31' }))).toEqual(['October 2026']); expect(labels(show({ value: 'soon', month: '2026-02-31' }))).toEqual(['October 2026']);
    expect(labels(show({ min: '2030-05-05' }))).toEqual(['May 2030']); expect(labels(show({ max: '2020-05-05' }))).toEqual(['May 2020']);
  });

  it('[CALENDAR-04] puts the tab stop on the last focused day, the chosen day, today, or the first day that can have it', () => {
    expect(stop()).toEqual(['2026-10-14']); expect(stop({ value: '2026-10-20' })).toEqual(['2026-10-20']); expect(stop({ value: '2026-10-20', focused: '2026-10-22' })).toEqual(['2026-10-22']);
    // A day of the next month that can be seen, and one that cannot.
    expect(stop({ focused: '2026-11-02' })).toEqual(['2026-11-02']); expect(stop({ focused: '2026-12-02' })).toEqual(['2026-10-14']);
    expect(stop({ month: '2026-12-01' })).toEqual(['2026-12-01']); expect(stop({ month: '2026-12-01', min: '2026-12-10' })).toEqual(['2026-12-10']);
    // A refused day is no first stop, but the one that has the focus stays it. A month without a free day can still be reached.
    expect(stop({ value: '2026-10-16', disabledWeekdays: weekend })).toEqual(['2026-10-14']); expect(stop({ focused: '2026-10-16', disabledWeekdays: weekend })).toEqual(['2026-10-16']);
    expect(stop({ month: '2026-12-01', isDateDisabled: () => true })).toEqual(['2026-12-01']); expect(stop({ min: '2026-10-05', isDateDisabled: () => true })).toEqual(['2026-10-05']);
    // While the application looks up the free days, none is judged yet.
    expect(stop({ value: '2026-10-20', loading: true, isDateDisabled: () => true })).toEqual(['2026-10-20']);
    expect(stop({ disabled: true })).toEqual([]); expect(stop({ min: '2026-13-01' })).toEqual([]);
  });

  it('[CALENDAR-14] tells a refused day from one outside the limits', () => {
    const view = show({ min: '2026-10-05', max: '2026-10-29', disabledDates: ['2026-10-07', '2026-10-01'], disabledWeekdays: weekend, isDateDisabled: value => value === '2026-10-08' });
    const state = (value: string) => { const { day, refused } = cells(view).find(cell => cell.day.value === value)!; return [day.disabled, day.unavailable, refused]; };
    expect(state('2026-10-06')).toEqual([false, false, false]);
    for (const refused of ['2026-10-07', '2026-10-08', '2026-10-09', '2026-10-10']) expect(state(refused), refused).toEqual([false, true, true]);
    for (const outside of ['2026-10-01', '2026-10-04', '2026-10-30', '2026-11-02']) expect(state(outside), outside).toEqual([true, false, false]);
    expect(values(show({ loading: true, isDateDisabled: () => true }), cell => cell.day.unavailable || !cell.refused)).toEqual([]);
  });

  it('[CALENDAR-12] draws two months with one tab stop, and no day twice', () => {
    const view = show({ months: 2, value: '2026-11-20' });
    expect(labels(view)).toEqual(['November 2026', 'December 2026']); expect(view.months.map(month => month.first)).toEqual(['2026-11-01', '2026-12-01']);
    const shown = values(view, cell => !cell.empty); expect(shown).toHaveLength(61); expect(new Set(shown).size).toBe(61);
    expect(values(view, cell => cell.tabStop)).toEqual(['2026-11-20']); expect(stop({ months: 2, month: '2026-09-01' })).toEqual(['2026-10-14']);
    expect(stop({ months: 2, month: '2026-10-01', focused: '2026-11-03' })).toEqual(['2026-11-03']);
    // On a small screen the second month is there but not shown, so no key and no tab stop may end in it.
    expect(stop({ months: 2, displayed: 1, month: '2026-09-01' })).toEqual(['2026-09-01']); expect(stop({ months: 2, displayed: 1, month: '2026-10-01', focused: '2026-11-03' })).toEqual(['2026-10-14']);
  });

  it('[CALENDAR-12] tells whether a day inside the limits lies before the first and after the last shown month', () => {
    const edges = (options: Partial<CalendarViewOptions>) => { const view = show(options), step = (way: 'previous' | 'next') => getCalendarStep(view.months[0]!.first, way, { displayed: options.months, ...options }) ?? false; expect([view.hasPrevious, view.hasNext]).toEqual([step('previous') !== false, step('next') !== false]); return [step('previous'), step('next')]; };
    expect(edges({})).toEqual(['2026-09-01', '2026-11-01']); expect(edges({ min: '2026-10-01', max: '2026-10-31' })).toEqual([false, false]); expect(edges({ min: '2026-09-30', max: '2026-11-01' })).toEqual(['2026-09-01', '2026-11-01']);
    expect(edges({ months: 2, max: '2026-11-30' })).toEqual(['2026-09-01', false]); expect(edges({ months: 2, max: '2026-12-01' })).toEqual(['2026-09-01', '2026-11-01']);
    expect(edges({ months: 2, displayed: 1, max: '2026-11-30' })).toEqual(['2026-09-01', '2026-11-01']);
    expect(edges({ month: '2020-01-01', min: '2026-10-01' })).toEqual([false, '2020-02-01']); expect(edges({ month: '2030-01-01', max: '2026-10-01' })).toEqual(['2029-12-01', false]);
  });

  it('[CALENDAR-12] keeps two months at the end of the supported range, where the last one stands second', () => {
    const view = show({ calendar: 'islamic-umalqura', months: 2, month: UMALQURA_MAX_DATE });
    expect(view.months).toHaveLength(2); expect(values(view, cell => !cell.empty).at(-1)).toBe(UMALQURA_MAX_DATE); expect(view.hasNext).toBe(false);
    expect(show({ calendar: 'islamic-umalqura', months: 2, displayed: 1, month: UMALQURA_MAX_DATE }).months).toHaveLength(1);
    const first = show({ calendar: 'islamic-umalqura', month: '1900-01-01' }); expect(values(first, cell => !cell.empty && !cell.day.outside)[0]).toBe(UMALQURA_MIN_DATE); expect(first.hasPrevious).toBe(false);
    // Days before the first of the calendar have no number, so their cells are empty.
    expect(values(first, cell => cell.empty).every(value => value < UMALQURA_MIN_DATE)).toBe(true); expect(show({ month: '9999-12-31', months: 2 }).months.map(month => month.first)).toEqual(['9999-11-01', '9999-12-01']);
  });

  it('[CALENDAR-16] names the weekdays in full, and shortens a long name for a small calendar', () => {
    const heads = (options: Partial<CalendarViewOptions>) => show(options).weekdays[3]!;
    expect(heads({})).toEqual({ text: 'Wed', compact: undefined, name: 'Wednesday' }); expect(heads({ weekdayFormat: 'long' })).toEqual({ text: 'Wednesday', compact: 'Wed', name: 'Wednesday' });
    expect(heads({ weekdayFormat: 'narrow' })).toEqual({ text: 'W', compact: undefined, name: 'Wednesday' }); expect(show({ weekStartsOn: 1 }).weekdays[0]!.name).toBe('Monday');
    const arabic = heads({ locale: 'ar-SA' }); expect(arabic.text).toBe(arabic.name); expect([...arabic.compact!]).toHaveLength(1);
  });

  it('[RANGE-CALENDAR-02] shows the places of a range, and the choice up to the reached day', () => {
    const places = (options: Partial<CalendarViewOptions>) => show({ months: 2, month: '2026-10-01', ...options }).months.flatMap(month => month.weeks.flat()).filter(cell => cell.day.range || cell.preview).map(cell => `${cell.day.value.slice(5)} ${cell.day.selected ? cell.day.range : '-'} ${cell.preview ?? '-'}`);
    expect(places({ range: { value: ['2026-10-30', '2026-11-02'] } })).toEqual(['10-30 start -', '10-31 middle -', '11-01 middle -', '11-02 end -']);
    expect(places({ range: { value: ['2026-10-30', '2026-10-30'] } })).toEqual(['10-30 single -']); expect(places({ range: { value: ['', ''] } })).toEqual([]);
    const pending = { value: ['2026-10-01', '2026-10-05'], pending: '2026-10-30' } as const;
    expect(places({ range: pending })).toEqual(['10-30 single -']);
    expect(places({ range: pending, reached: '2026-11-01' })).toEqual(['10-30 single start', '10-31 - middle', '11-01 - end']);
    expect(places({ range: pending, reached: '2026-10-28' })).toEqual(['10-28 - start', '10-29 - middle', '10-30 single end']);
    // The month begins where the range begins.
    expect(labels(show({ range: { value: ['2027-01-30', '2027-02-02'] } }))).toEqual(['January 2027']);
  });
});

describe('getCalendarKeyTarget', () => {
  const go = (value: string, key: string, options: Parameters<typeof getCalendarKeyTarget>[2] = {}, keys: { shiftKey?: boolean; ctrlKey?: boolean } = {}) => getCalendarKeyTarget(value, { key, ...keys }, options);
  it('[CALENDAR-14] leads to the exact day, in the direction of the page', () => {
    // 2026-10-14 is a Wednesday.
    for (const [key, target] of [['ArrowRight', '2026-10-15'], ['ArrowLeft', '2026-10-13'], ['ArrowDown', '2026-10-21'], ['ArrowUp', '2026-10-07'], ['Home', '2026-10-11'], ['End', '2026-10-17'], ['PageDown', '2026-11-14'], ['PageUp', '2026-09-14']] as const) expect(go('2026-10-14', key), key).toBe(target);
    expect([go('2026-10-14', 'ArrowRight', { rtl: true }), go('2026-10-14', 'ArrowLeft', { rtl: true }), go('2026-10-14', 'ArrowDown', { rtl: true })]).toEqual(['2026-10-13', '2026-10-15', '2026-10-21']);
    expect([go('2026-10-14', 'Home', { weekStartsOn: 6 }), go('2026-10-14', 'End', { weekStartsOn: 6 })]).toEqual(['2026-10-10', '2026-10-16']);
    expect([go('2026-10-14', 'PageDown', {}, { shiftKey: true }), go('2024-02-29', 'PageUp', {}, { shiftKey: true }), go('2026-10-31', 'PageUp')]).toEqual(['2027-10-14', '2023-02-28', '2026-09-30']);
    // Jumada II 1448 has 29 days: the 30th of the month before leads to its last one.
    expect(go('2026-11-10', 'PageDown', { calendar: 'islamic-umalqura' })).toBe('2026-12-09');
    for (const key of ['Enter', ' ', 'Escape', 'a', 'Tab', 'toString']) expect(go('2026-10-14', key), key).toBeUndefined();
    expect(go('2026-10-14', 'ArrowLeft', {}, { ctrlKey: true })).toBeUndefined();
  });

  it('[CALENDAR-14] leads to the first or the last day inside the limits instead of beyond them', () => {
    const limits = { min: '2026-10-12', max: '2026-10-20' };
    expect(['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].map(key => go('2026-10-14', key, limits))).toEqual(['2026-10-12', '2026-10-20', '2026-10-12', '2026-10-17', '2026-10-12', '2026-10-20']);
    expect([go('2026-10-12', 'ArrowLeft', limits), go('2026-10-20', 'ArrowRight', limits)]).toEqual(['2026-10-12', '2026-10-20']);
    const calendar = 'islamic-umalqura';
    expect([go(UMALQURA_MIN_DATE, 'PageUp', { calendar }), go(UMALQURA_MIN_DATE, 'ArrowLeft', { calendar }), go(UMALQURA_MAX_DATE, 'PageDown', { calendar }, { shiftKey: true }), go(UMALQURA_MAX_DATE, 'ArrowDown', { calendar })]).toEqual([UMALQURA_MIN_DATE, UMALQURA_MIN_DATE, UMALQURA_MAX_DATE, UMALQURA_MAX_DATE]);
    expect([go('0001-01-01', 'ArrowLeft'), go('9999-12-31', 'PageDown')]).toEqual(['0001-01-01', '9999-12-31']);
  });
});

describe('getCalendarPage', () => {
  it('[CALENDAR-12] leaves a day of a displayed month where it is, and brings another one to the near end', () => {
    const page = (day: string, displayed: number, calendar?: 'islamic-umalqura') => getCalendarPage(day, '2026-10-01', { displayed, calendar });
    expect([page('2026-10-31', 1), page('2026-11-01', 1), page('2026-09-30', 1)]).toEqual([undefined, '2026-11-01', '2026-09-30']);
    expect([page('2026-11-30', 2), page('2026-12-31', 2), page('2027-10-05', 2), page('2026-09-30', 2)]).toEqual([undefined, '2026-11-30', '2027-09-05', '2026-09-30']);
    // The first of October lies in Rabi II 1448, which ends on the eleventh.
    expect([page('2026-10-11', 1, 'islamic-umalqura'), page('2026-10-12', 1, 'islamic-umalqura')]).toEqual([undefined, '2026-10-12']);
  });
});

describe('getCalendarMonthChoices', () => {
  const choices = (options: Partial<Parameters<typeof getCalendarMonthChoices>[0]> = {}) => getCalendarMonthChoices({ month: '2026-10-01', locale: 'en-GB', ...options });
  it('[CALENDAR-11] lists the months of the shown year, and says which have no day inside the limits', () => {
    const { months } = choices({ min: '2026-03-31', max: '2026-11-01' });
    expect(months.map(month => month.label).slice(0, 3)).toEqual(['January', 'February', 'March']); expect(months.map(month => month.value).slice(9)).toEqual(['2026-10-01', '2026-11-01', '2026-12-01']);
    expect(months.filter(month => month.disabled).map(month => month.label)).toEqual(['January', 'February', 'December']); expect(months.filter(month => month.selected).map(month => month.value)).toEqual(['2026-10-01']);
  });

  it('[CALENDAR-11] a year leads to the same month of it, moved inside the limits', () => {
    const { years } = choices({ min: '2024-11-15', max: '2028-02-10' });
    expect(years).toEqual([['2024', '2024-11-01'], ['2025', '2025-10-01'], ['2026', '2026-10-01'], ['2027', '2027-10-01'], ['2028', '2028-02-01']].map(([label, value]) => ({ label, value, selected: label === '2026' })));
  });

  it('[CALENDAR-11] without a limit the years begin 100 years before today and end 10 years after it, and the shown year is there', () => {
    const range = (options: Parameters<typeof choices>[0]) => { const { years } = choices(options); return [years.length, years[0]!.label, years.at(-1)!.label]; };
    expect(range({})).toEqual([111, '1926', '2036']); expect(range({ min: '2026-01-01' })).toEqual([11, '2026', '2036']); expect(range({ max: '2026-10-14' })).toEqual([101, '1926', '2026']);
    expect(range({ month: '1850-03-01' })).toEqual([112, '1850', '2036']); expect(range({ min: '2030-01-01', max: '2031-12-31' })).toEqual([3, '2026', '2031']);
    expect(choices({ min: '2030-01-01', max: '2031-12-31' }).years[0]).toEqual({ value: '2026-10-01', label: '2026', selected: true });
    expect(range({ min: '2050-01-01', month: '2050-01-01' })).toEqual([11, '2050', '2060']); expect(range({ max: '1900-12-31', month: '1900-12-01' })).toEqual([101, '1800', '1900']);
  });

  it('[CALENDAR-11] names Hijri months for the locale, and the years with their era inside the supported range', () => {
    const { months, years } = choices({ calendar: 'islamic-umalqura', locale: 'en-GB' });
    const name = (month: number) => new Intl.DateTimeFormat('en-GB', { month: 'long', calendar: 'islamic-umalqura', timeZone: 'UTC' }).format(new Date(months[month]!.value === '2026-06-16' ? '2026-06-20' : `${months[month]!.value}T12:00:00Z`));
    expect(months).toHaveLength(12); expect(months[0]!.label).toBe(name(0)); expect(months.find(month => month.selected)!.value <= '2026-10-01').toBe(true);
    expect(years.find(year => year.selected)!.label).toMatch(/^1448 \S+$/u); expect(years[0]!.label).toMatch(/^1348 /u); expect(years.at(-1)!.label).toMatch(/^1458 /u);
    const early = choices({ calendar: 'islamic-umalqura', min: '1900-01-01', max: '2099-01-01' }).years; expect([early[0]!.label.slice(0, 4), early.at(-1)!.label.slice(0, 4), early[0]!.value >= UMALQURA_MIN_DATE]).toEqual(['1343', '1500', true]);
    expect(choices({ locale: 'ar-SA' }).months.map(month => month.label)).not.toEqual(choices().months.map(month => month.label));
  });
});

it('[CALENDAR-12] observeDisplayedMonths tells how many months the page shows, now and when it changes', () => {
  let look = () => {}; const watched: Element[] = []; let ended = 0;
  vi.stubGlobal('ResizeObserver', class { constructor(callback: () => void) { look = callback; } observe(element: Element) { watched.push(element); } disconnect() { ended++; } });
  document.body.innerHTML = '<div id="two"><div class="hw-calendar-month"></div><div class="hw-calendar-month" style="display: none"></div></div><div id="one"><div class="hw-calendar-month"></div></div>';
  const change = vi.fn(), second = document.querySelectorAll<HTMLElement>('.hw-calendar-month')[1]!;
  const observer = observeDisplayedMonths(document.querySelector('#two')!, change);
  expect(change.mock.calls).toEqual([[1]]); expect(watched).toHaveLength(2);
  look(); second.style.display = ''; look(); look(); expect(change.mock.calls).toEqual([[1], [2]]);
  observer.destroy(); expect(ended).toBe(1);
  observeDisplayedMonths(document.querySelector('#one')!, change).destroy(); expect(watched).toHaveLength(2); expect(change).toHaveBeenCalledTimes(2);
});
