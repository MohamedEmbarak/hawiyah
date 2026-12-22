/**
 * Fold search text only; never apply to user-visible labels or stored values.
 *
 * Compatibility forms are decomposed; combining marks (Arabic harakat, Quranic marks, Latin
 * accents), tatweel and letter case are removed; whitespace is trimmed and collapsed. Arabic
 * letter variants fold to one letter: alef with hamza or madda and alef wasla (أ إ آ ٱ) to alef
 * (ا), waw with hamza (ؤ) to waw (و), yeh with hamza (ئ), alef maksura (ى) and Farsi yeh (ی) to
 * yeh (ي), teh marbuta (ة) to heh (ه), and keheh (ک) to kaf (ك). Only Arabic letters are
 * replaced, so Latin text folds exactly as it did before these variants were added.
 */
export function normalizeSearch(value: string): string {
  return value.normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/gu, '')
    .replace(/[\u0622\u0623\u0625\u0671]/gu, '\u0627')
    .replace(/\u0624/gu, '\u0648')
    .replace(/[\u0626\u0649\u06CC]/gu, '\u064A')
    .replace(/\u0629/gu, '\u0647')
    .replace(/\u06A9/gu, '\u0643')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, ' ');
}
