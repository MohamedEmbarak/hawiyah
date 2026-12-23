import { normalizeDigits } from './digits.js';

// Signs and letters that stand for themselves: ASCII and the Arabic letters without a variant. Lists fold every label on
// every key, and most of a label is made of these.
const plain = /^[\u0020-\u007E\u0621\u0627\u0628\u062A-\u063A\u0641-\u0648\u064A]*$/u;

/**
 * What a search reads for the characters of `value`: the one folding of the library. normalizeSearch folds a whole text
 * with it and the marked segments fold one letter at a time, so what is found and what is marked cannot drift apart.
 * Letter case and white space are left to the caller, because both depend on what stands beside a character.
 */
export function foldCharacters(value: string): string {
  if (plain.test(value)) return value;
  // NFKD parts a letter from its hamza or its madda, and they go with the other marks. So do the signs that nobody sees
  // or types, such as the direction marks that Intl writes into an Arabic date.
  return normalizeDigits(value.normalize('NFKD')
    .replace(/[\p{M}\p{Cf}\u0640\u06D6-\u06ED]/gu, '')
    .replace(/\u0671/gu, '\u0627')
    .replace(/[\u0649\u06CC]/gu, '\u064A')
    .replace(/\u0629/gu, '\u0647')
    .replace(/\u06A9/gu, '\u0643'));
}

/**
 * Fold search text only; never apply to user-visible labels or stored values.
 *
 * Compatibility forms are decomposed; combining marks (Arabic harakat, Quranic marks, Latin
 * accents), tatweel, signs without a shape (direction marks, joiners, soft hyphens) and letter
 * case are removed; whitespace is trimmed and collapsed. Arabic
 * letter variants fold to one letter: alef with hamza or madda and alef wasla (أ إ آ ٱ) to alef
 * (ا), waw with hamza (ؤ) to waw (و), yeh with hamza (ئ), alef maksura (ى) and Farsi yeh (ی) to
 * yeh (ي), teh marbuta (ة) to heh (ه), and keheh (ک) to kaf (ك). Arabic-Indic (١) and Persian (۱)
 * digits become Latin digits, as normalizeDigits writes them. Only these letters and digits are
 * replaced, so Latin text folds exactly as it did before the variants were added.
 */
export function normalizeSearch(value: string): string {
  return foldCharacters(value).toLowerCase().trim().replace(/\s+/gu, ' ');
}
