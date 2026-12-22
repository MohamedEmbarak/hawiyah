import { normalizeDigits } from './controls.js';

/** The form of an identifier. It says how a value is written, never that the value was issued, or to whom: a
 * matching number does not verify a person, a business or an account. */
export interface IdentifierFormatRule {
  /** The number of characters, prefix included: exact, or inclusive bounds. */
  length: number | { min: number; max: number };
  /** The value starts with one of these. Letters in a prefix are allowed in an identifier of digits. */
  prefix?: readonly string[];
  characters: 'digits' | 'alphanumeric';
  /** The sizes of the groups an idle field shows, separated by spaces. The value never contains the spaces. */
  groups?: readonly number[];
  /** Check digits. 'mod-97' is ISO 7064 MOD 97-10 as ISO 13616 places it: two letters, two check digits, the rest. */
  check?: 'mod-97';
}
/** The packaged formats: the Saudi IBAN, and three Saudi numbers of ten digits. */
export type IdentifierFormatName = 'iban' | 'national-id' | 'residency' | 'commercial-registration';
export type IdentifierFormat = IdentifierFormatRule | IdentifierFormatName;
/** Why a non-empty value does not have the form; '' when it has. */
export type IdentifierViolation = '' | 'incomplete' | 'invalid';

/** `iban` is the Saudi IBAN of ISO 13616: "SA", two check digits and 20 characters, printed in groups of four.
 * It checks the form of the number, not that the account exists or who holds it.
 * The three numbers have ten digits and are told apart by the first one: 1 for a national ID, 2 for a residency number,
 * 7 for a commercial registration. Nothing else about them is checked. */
export const identifierFormats: Readonly<Record<IdentifierFormatName, IdentifierFormatRule>> = {
  iban: { length: 24, prefix: ['SA'], characters: 'alphanumeric', groups: [4, 4, 4, 4, 4, 4], check: 'mod-97' },
  'national-id': { length: 10, prefix: ['1'], characters: 'digits' },
  residency: { length: 10, prefix: ['2'], characters: 'digits' },
  'commercial-registration': { length: 10, prefix: ['7'], characters: 'digits' },
};

/** The rule of a format. Throws for a missing format or an unknown name, which no value could satisfy. */
export function resolveIdentifierFormat(format: IdentifierFormat): IdentifierFormatRule {
  const rule = typeof format === 'string' ? Object.hasOwn(identifierFormats, format) ? identifierFormats[format] : undefined : format;
  if (!rule) throw new TypeError(`Hawiyah: ${typeof format === 'string' ? `"${format}" is not a packaged identifier format` : 'an identifier format is required'}. Pass a rule with length and characters.`);
  return rule;
}

const upper = (text: string) => text.replace(/[a-z]/gu, letter => letter.toUpperCase());

/** 'numeric' for an identifier of digits, 'text' when it can hold letters: the inputmode of the field. */
export function getIdentifierInputMode(format: IdentifierFormat): 'numeric' | 'text' {
  const { characters, prefix = [] } = resolveIdentifierFormat(format);
  return characters === 'digits' && !prefix.some(start => /\D/u.test(start)) ? 'numeric' : 'text';
}

/** The canonical text of what was typed or pasted: Latin digits, upper-case letters where the format has letters,
 * and no spaces, hyphens, dashes or direction marks. Nothing else is removed: a character that does not belong
 * and a character too many stay, and getIdentifierViolation reports them. */
export function normalizeIdentifier(text: string, format: IdentifierFormat): string {
  const plain = normalizeDigits(text).replace(/[\s\p{Pd}\p{Cf}\u2212]/gu, '');
  return getIdentifierInputMode(format) === 'text' ? upper(plain) : plain;
}

/** The value in the groups of the format, separated by spaces, for display only. Characters beyond the last group
 * form one more group. Without groups the value is returned as it is. */
export function formatIdentifier(value: string, format: IdentifierFormat): string {
  const shown: string[] = [];
  let rest = value;
  for (const size of resolveIdentifierFormat(format).groups ?? []) {
    if (!rest || !(size > 0)) break;
    shown.push(rest.slice(0, size));
    rest = rest.slice(size);
  }
  return [...shown, rest].filter(Boolean).join(' ');
}

/** Names why a canonical value does not have the form: too short so far ('incomplete'), or a wrong prefix, a
 * character that does not belong, a character too many or wrong check digits ('invalid'). An empty value violates
 * nothing; whether a value is required is the form's question. */
export function getIdentifierViolation(value: string, format: IdentifierFormat): IdentifierViolation {
  const { length, prefix = [], characters, check } = resolveIdentifierFormat(format);
  if (value === '') return '';
  const starts = prefix.map(upper);
  // The longest prefix that fits: with "A" and "AB", the B of "AB12" is no character of the rest.
  const start = starts.filter(text => value.startsWith(text)).sort((a, b) => b.length - a.length)[0];
  if (starts.length && start === undefined) return starts.some(text => text.startsWith(value)) ? 'incomplete' : 'invalid';
  if (!(characters === 'digits' ? /^[0-9]*$/u : /^[0-9A-Z]*$/u).test(value.slice(start?.length ?? 0))) return 'invalid';
  const { min, max } = typeof length === 'number' ? { min: length, max: length } : length;
  if (value.length < min) return 'incomplete';
  if (value.length > max) return 'invalid';
  return check === 'mod-97' && !hasMod97Digits(value) ? 'invalid' : '';
}

/** ISO 7064 MOD 97-10: the check digits are 98 minus the remainder of the rest, the two letters and "00" by 97,
 * where A is 10 and Z is 35. Read one character at a time, because the number is longer than an integer holds. */
function hasMod97Digits(value: string): boolean {
  if (!/^[A-Z]{2}[0-9]{2}[0-9A-Z]+$/u.test(value)) return false;
  let remainder = 0;
  for (const character of `${value.slice(4)}${value.slice(0, 2)}00`) {
    const number = parseInt(character, 36);
    remainder = (remainder * (number > 9 ? 100 : 10) + number) % 97;
  }
  return 98 - remainder === Number(value.slice(2, 4));
}
