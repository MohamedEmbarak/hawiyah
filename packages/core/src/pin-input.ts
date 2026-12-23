import { normalizeDigits } from './digits.js';

/** The digits of a one-time code: Arabic-Indic and Persian digits become Latin, every other character is
 * removed, and only then is the code limited to `length`, so separators in a pasted code cost no digit.
 * A typed character (`inputType` "insertText") that would exceed the length leaves `previous` as it was. */
export function normalizePinInput(raw: string, length: number, previous?: string, inputType?: string): string {
  const digits = normalizeDigits(raw).replace(/[^0-9]/g, '');
  if (digits.length > length && inputType === 'insertText' && previous !== undefined) return previous;
  return digits.slice(0, Math.max(0, length));
}
