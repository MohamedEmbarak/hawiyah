import { describe, expect, it } from 'vitest';
import { getCalendarDateParts, getDateFieldParts, moveCalendarDate, parseDateFields, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from '../src/index.js';
import { getDateFieldAutocomplete, getDateFieldsState, normalizeDateFieldText, rewriteInputText, splitDateMessage } from '../src/internal.js';

const parts = (day: string, month: string, year: string) => ({ day, month, year });
const refused = (violation: string, part: string) => ({ value: '', violation, part });

describe('parseDateFields', () => {
  it('reads a Gregorian and an Umm al-Qura date into one ISO value', () => {
    expect(parseDateFields(parts('5', '3', '1990'))).toEqual({ value: '1990-03-05', violation: '', part: '' });
    expect(parseDateFields(parts('05', '03', '1990'))).toEqual({ value: '1990-03-05', violation: '', part: '' });
    expect(parseDateFields(parts('1', '1', '1447'), { calendar: 'islamic-umalqura' })).toEqual({ value: '2025-06-26', violation: '', part: '' });
  });
  it('reads Arabic-Indic and Persian digits, spaces and direction marks', () => {
    expect(parseDateFields(parts('\u0660\u0665', '\u06f3', '\u200f\u0661\u0669\u0669\u0660 ')).value).toBe('1990-03-05');
    expect(normalizeDateFieldText('\u2067\u0661\u0662\u2069')).toBe('12');
    expect(normalizeDateFieldText('1a')).toBe('1a');
  });
  it('names the input to correct, a missing part before an impossible one', () => {
    expect(parseDateFields(parts('', '', ''))).toEqual(refused('empty', 'day'));
    expect(parseDateFields(parts('', '3', '1990'))).toEqual(refused('incomplete', 'day'));
    expect(parseDateFields(parts('45', '', ''))).toEqual(refused('incomplete', 'month'));
    expect(parseDateFields(parts('5', '3', ''))).toEqual(refused('incomplete', 'year'));
    expect(parseDateFields(parts('5', '3', '90'))).toEqual(refused('incomplete', 'year'));
    expect(parseDateFields(parts('0', '3', '1990'))).toEqual(refused('invalid', 'day'));
    expect(parseDateFields(parts('x', '3', '1990'))).toEqual(refused('invalid', 'day'));
    expect(parseDateFields(parts('5', '13', '1990'))).toEqual(refused('invalid', 'month'));
    expect(parseDateFields(parts('45', '13', '1990'))).toEqual(refused('invalid', 'day'));
    expect(parseDateFields(parts('32', '13', '1447'), { calendar: 'islamic-umalqura' })).toEqual(refused('invalid', 'day'));
    expect(parseDateFields(parts('5', '3', '199o'))).toEqual(refused('invalid', 'year'));
    expect(parseDateFields(parts('5', '3', '0000'))).toEqual(refused('invalid', 'year'));
  });
  it('knows the length of each month in its calendar', () => {
    expect(parseDateFields(parts('29', '2', '2025'))).toEqual(refused('invalid', 'day'));
    expect(parseDateFields(parts('29', '2', '2024')).value).toBe('2024-02-29');
    const last = getCalendarDateParts(moveCalendarDate('2025-07-26', -1, 'day'), 'islamic-umalqura');
    expect(last.month).toBe(1);
    expect(parseDateFields(parts(String(last.day), '1', '1447'), { calendar: 'islamic-umalqura' }).violation).toBe('');
    expect(parseDateFields(parts('31', '1', '1447'), { calendar: 'islamic-umalqura' })).toEqual(refused('invalid', 'day'));
  });
  it('takes the last day of every month of the Umm al-Qura table, a day 31 included', () => {
    const long: string[] = []; let value = UMALQURA_MIN_DATE, months = 0;
    for (; months < 158 * 12; months++) {
      const next = months === 158 * 12 - 1 ? '' : moveCalendarDate(value, 1, 'month', 'islamic-umalqura'), last = next ? moveCalendarDate(next, -1, 'day') : UMALQURA_MAX_DATE;
      const shown = getDateFieldParts(last, 'islamic-umalqura');
      expect(parseDateFields(shown, { calendar: 'islamic-umalqura' })).toEqual({ value: last, violation: '', part: '' });
      expect(parseDateFields({ ...shown, day: String(Number(shown.day) + 1) }, { calendar: 'islamic-umalqura' })).toEqual(refused('invalid', 'day'));
      if (shown.day === '31') long.push(last);
      value = next;
    }
    expect(long).toEqual(['1926-12-06', '1930-04-29', '1931-04-18']);
  });
  it('separates a year the Umm al-Qura calendar cannot show from an impossible date', () => {
    expect(parseDateFields(parts('1', '1', '1990'), { calendar: 'islamic-umalqura' })).toEqual(refused('unsupported', 'year'));
    expect(parseDateFields(parts('30', '12', '1342'), { calendar: 'islamic-umalqura' })).toEqual(refused('unsupported', 'year'));
    expect(parseDateFields(parts('1', '1', '1343'), { calendar: 'islamic-umalqura' }).value).toBe(UMALQURA_MIN_DATE);
    expect(parseDateFields({ ...getDateFieldParts(UMALQURA_MAX_DATE, 'islamic-umalqura') }, { calendar: 'islamic-umalqura' }).value).toBe(UMALQURA_MAX_DATE);
  });
  it('refuses a date outside the inclusive bounds and names the largest part that crosses the bound', () => {
    const range = { min: '2000-02-10', max: '2026-10-15' };
    expect(parseDateFields(parts('10', '2', '2000'), range).value).toBe('2000-02-10');
    expect(parseDateFields(parts('15', '10', '2026'), range).value).toBe('2026-10-15');
    expect(parseDateFields(parts('9', '2', '2000'), range)).toEqual(refused('invalid', 'day'));
    expect(parseDateFields(parts('20', '1', '2000'), range)).toEqual(refused('invalid', 'month'));
    expect(parseDateFields(parts('1', '1', '2027'), range)).toEqual(refused('invalid', 'year'));
    expect(parseDateFields(parts('1', '1', '1449'), { ...range, calendar: 'islamic-umalqura' })).toEqual(refused('invalid', 'year'));
  });
});

describe('getDateFieldParts', () => {
  it('gives the three texts of a value, and empty texts for no date or a date the calendar cannot show', () => {
    expect(getDateFieldParts('1990-03-05')).toEqual(parts('5', '3', '1990'));
    expect(getDateFieldParts('0900-01-01')).toEqual(parts('1', '1', '0900'));
    expect(getDateFieldParts('2025-06-26', 'islamic-umalqura')).toEqual(parts('1', '1', '1447'));
    for (const value of ['', '1990-02-30', 'x']) expect(getDateFieldParts(value)).toEqual(parts('', '', ''));
    expect(getDateFieldParts('1920-01-01', 'islamic-umalqura')).toEqual(parts('', '', ''));
  });
  it('is the inverse of parseDateFields for the first day of every month of the Umm al-Qura table', () => {
    let months = 0;
    for (let value = UMALQURA_MIN_DATE; ; value = moveCalendarDate(value, 1, 'month', 'islamic-umalqura')) {
      expect(parseDateFields(getDateFieldParts(value, 'islamic-umalqura'), { calendar: 'islamic-umalqura' }).value).toBe(value);
      if (++months === 158 * 12) break;
    }
    expect(months).toBe(1896);
  });
});

describe('getDateFieldsState', () => {
  const draft = (texts: ReturnType<typeof parts>, value: string, calendar: 'gregory' | 'islamic-umalqura' = 'gregory') => ({ parts: texts, value, calendar });
  it('shows the typed texts while they belong to the value', () => {
    expect(getDateFieldsState('1990-03-05', draft(parts('05', '03', '1990'), '1990-03-05'))).toEqual({ parts: parts('05', '03', '1990'), unshown: false, value: '1990-03-05', violation: '', part: '' });
    expect(getDateFieldsState('', draft(parts('31', '2', '1990'), ''))).toEqual({ parts: parts('31', '2', '1990'), unshown: false, ...refused('invalid', 'day') });
    expect(getDateFieldsState('2001-01-01', draft(parts('31', '2', '1990'), '')).parts).toEqual(parts('1', '1', '2001'));
    expect(getDateFieldsState('', undefined)).toEqual({ parts: parts('', '', ''), unshown: false, ...refused('', '') });
    expect(getDateFieldsState('', undefined, { required: true })).toEqual({ parts: parts('', '', ''), unshown: false, ...refused('empty', 'day') });
  });
  it('writes a valid value in a new calendar and keeps texts that are no date', () => {
    expect(getDateFieldsState('2025-06-26', draft(parts('26', '6', '2025'), '2025-06-26'), { calendar: 'islamic-umalqura' }).parts).toEqual(parts('1', '1', '1447'));
    expect(getDateFieldsState('', draft(parts('1', '1', ''), ''), { calendar: 'islamic-umalqura' }).parts).toEqual(parts('1', '1', ''));
  });
  it('reports a held value that the inputs cannot show instead of three empty inputs', () => {
    expect(getDateFieldsState('1920-01-01', undefined, { calendar: 'islamic-umalqura' })).toEqual({ parts: parts('', '', ''), unshown: true, ...refused('unsupported', 'day') });
    expect(getDateFieldsState('not a date', undefined)).toEqual({ parts: parts('', '', ''), unshown: true, ...refused('invalid', 'day') });
  });
  it('reports a held value outside the bounds and submits nothing for it', () => {
    expect(getDateFieldsState('1980-01-01', undefined, { min: '1990-01-01' })).toEqual({ parts: parts('1', '1', '1980'), unshown: false, ...refused('invalid', 'year') });
  });
});

it('getDateFieldAutocomplete splits bday for the Gregorian calendar only', () => {
  expect((['day', 'month', 'year'] as const).map(part => getDateFieldAutocomplete('bday', part))).toEqual(['bday-day', 'bday-month', 'bday-year']);
  expect(getDateFieldAutocomplete('section-child bday', 'day')).toBe('section-child bday-day');
  expect(getDateFieldAutocomplete('bday', 'day', 'islamic-umalqura')).toBeUndefined();
  expect(getDateFieldAutocomplete('off', 'day', 'islamic-umalqura')).toBe('off');
  expect(getDateFieldAutocomplete(undefined, 'day')).toBeUndefined();
});

it('splitDateMessage isolates the ISO dates of a message', () => {
  expect(splitDateMessage('From 1924-08-01 to \u0662\u0660\u0667\u0667-\u0661\u0661-\u0661\u0666')).toEqual([{ text: 'From ', date: false }, { text: '1924-08-01', date: true }, { text: ' to ', date: false }, { text: '\u0662\u0660\u0667\u0667-\u0661\u0661-\u0661\u0666', date: true }]);
  expect(splitDateMessage('No date')).toEqual([{ text: 'No date', date: false }]);
});

it('rewriteInputText keeps the caret behind the same characters and leaves an unfocused input without a selection', () => {
  const input = document.createElement('input'); document.body.append(input); input.focus();
  input.value = '1 2 \u0663'; input.setSelectionRange(4, 4);
  expect(rewriteInputText(input, normalizeDateFieldText)).toBe('123');
  expect([input.value, input.selectionStart, input.selectionEnd]).toEqual(['123', 2, 2]);
  input.value = '1 2 3'; input.setSelectionRange(2, 5, 'backward'); rewriteInputText(input, normalizeDateFieldText);
  expect([input.selectionStart, input.selectionEnd, input.selectionDirection]).toEqual([1, 3, 'backward']);
  input.value = ' 45 '; input.setSelectionRange(1, 4); input.blur();
  const select = input.setSelectionRange; let selected = 0; input.setSelectionRange = () => { selected++; };
  rewriteInputText(input, normalizeDateFieldText); input.setSelectionRange = select;
  expect([input.value, selected]).toEqual(['45', 0]); input.remove();
});
