import { describe, expect, it } from 'vitest';
import { formatIdentifier, getIdentifierViolation, identifierFormats, normalizeIdentifier, type IdentifierFormat, type IdentifierFormatRule } from '../src/index.js';
import { getIdentifierInputMode } from '../src/internal.js';

const reference: IdentifierFormatRule = { length: 10, prefix: ['1', '2'], characters: 'digits' };
const permit: IdentifierFormatRule = { length: { min: 5, max: 8 }, prefix: ['EV'], characters: 'digits', groups: [2, 3, 3] };
const code: IdentifierFormatRule = { length: 6, characters: 'alphanumeric' };
/** The example number of the ISO 13616 registry for Saudi Arabia. */
const iban = 'SA0380000000608010167519';

describe('normalizeIdentifier', () => {
  it('removes separators and direction marks and turns digits into Latin digits', () => {
    expect(normalizeIdentifier(' \u200f\u0661\u0660 1-0\u2013\u06f2\u00a0\u2066030405\u2069 ', reference)).toBe('10102030405');
    expect(normalizeIdentifier('sa03 8000-0000 6080 1016 7519', 'iban')).toBe(iban);
  });
  it('keeps every character that does not belong and every character too many', () => {
    expect(normalizeIdentifier('10a0.2/3', reference)).toBe('10a0.2/3');
    expect(normalizeIdentifier('1'.repeat(30), reference)).toHaveLength(30);
    expect(normalizeIdentifier('ab\u0628', code)).toBe('AB\u0628');
  });
});

it('formatIdentifier groups for display and shows characters beyond the last group', () => {
  expect(formatIdentifier(iban, 'iban')).toBe('SA03 8000 0000 6080 1016 7519');
  expect(formatIdentifier('SA038', 'iban')).toBe('SA03 8');
  expect(formatIdentifier(`${iban}12345`, 'iban')).toBe('SA03 8000 0000 6080 1016 7519 12345');
  expect(formatIdentifier('1010101010', reference)).toBe('1010101010');
  expect(formatIdentifier('', 'iban')).toBe('');
  expect(normalizeIdentifier(formatIdentifier(iban, 'iban'), 'iban')).toBe(iban);
});

describe('getIdentifierViolation', () => {
  it('checks prefix, characters and length', () => {
    const cases: [string, IdentifierFormat, string][] = [
      ['', reference, ''], ['1010101010', reference, ''], ['2010101010', reference, ''],
      ['3010101010', reference, 'invalid'], ['101010101', reference, 'incomplete'], ['10101010101', reference, 'invalid'], ['10101o', reference, 'invalid'],
      ['E', permit, 'incomplete'], ['EV', permit, 'incomplete'], ['EV123', permit, ''], ['EV123456', permit, ''], ['EV1234567', permit, 'invalid'], ['EVA23', permit, 'invalid'], ['X', permit, 'invalid'],
      ['AB12CD', code, ''], ['AB12C', code, 'incomplete'], ['AB12C_', code, 'invalid'],
    ];
    for (const [value, format, violation] of cases) expect([value, getIdentifierViolation(value, format)]).toEqual([value, violation]);
  });
  it('accepts any of its prefixes, also one that starts with another', () => {
    for (const prefix of [['A', 'AB'], ['AB', 'A']]) {
      const format: IdentifierFormatRule = { length: 5, prefix, characters: 'digits' };
      for (const value of ['A1234', 'AB123']) expect([prefix, value, getIdentifierViolation(value, format)]).toEqual([prefix, value, '']);
      expect(getIdentifierViolation('AC123', format)).toBe('invalid');
    }
  });
  it('checks the ISO 7064 check digits of an IBAN', () => {
    expect(getIdentifierViolation(iban, 'iban')).toBe('');
    expect(getIdentifierViolation(iban, identifierFormats.iban)).toBe('');
    expect(getIdentifierViolation(iban.replace('7519', '7591'), 'iban')).toBe('invalid');
    expect(getIdentifierViolation(iban.slice(0, 23), 'iban')).toBe('incomplete');
    expect(getIdentifierViolation(`${iban}1`, 'iban')).toBe('invalid');
    expect(getIdentifierViolation(`GB${iban.slice(2)}`, 'iban')).toBe('invalid');
    expect(getIdentifierViolation('SA3O80000000608010167519', 'iban')).toBe('invalid');
    // 100 is 03 again by 97, but no check digits: ISO 7064 gives 02 to 98.
    const digits = (body: string) => Array.from({ length: 100 }, (_, index) => String(index).padStart(2, '0')).filter(check => getIdentifierViolation(`SA${check}${body}`, 'iban') === '');
    for (const body of ['80000000608010167519', '10000000000000000000', '55000000000000A00007', '05000068201234567891']) expect(digits(body)).toHaveLength(1);
  });
  it.each([['national-id', '1'], ['residency', '2'], ['commercial-registration', '7']] as const)('checks only the ten digits and the first one of %s', (format, first) => {
    for (const rest of ['000000000', '023456784', '999999999']) expect([rest, getIdentifierViolation(first + rest, format)]).toEqual([rest, '']);
    for (const other of '0123456789'.replace(first, '')) expect([other, getIdentifierViolation(`${other}000000000`, format), getIdentifierViolation(other, format)]).toEqual([other, 'invalid', 'invalid']);
    expect([first, `${first}00000000`, `${first}0000000000`, `${first}00000000x`].map(value => getIdentifierViolation(value, format))).toEqual(['incomplete', 'incomplete', 'invalid', 'invalid']);
    expect(normalizeIdentifier(`${first}\u0660\u0662\u0663-456 784`, format)).toBe(`${first}023456784`); expect(formatIdentifier(`${first}023456784`, format)).toBe(`${first}023456784`);
    expect(getIdentifierInputMode(format)).toBe('numeric');
  });
  it('refuses the name of a format that it does not have', () => {
    expect(Object.keys(identifierFormats)).toEqual(['iban', 'national-id', 'residency', 'commercial-registration']);
    expect(() => getIdentifierViolation('1', 'passport' as never)).toThrow('"passport" is not a packaged identifier format');
    expect(() => normalizeIdentifier('1', undefined as never)).toThrow('an identifier format is required');
  });
});

it('getIdentifierInputMode offers the numeric keyboard only when no letter can occur', () => {
  expect([reference, permit, code, 'iban' as const].map(getIdentifierInputMode)).toEqual(['numeric', 'text', 'text', 'text']);
});
