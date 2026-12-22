import { foldCharacters, normalizeSearch } from './search.js';

// One letter as the reader sees it: a character with everything that hangs on it (marks, tatweel, joiners), a flag, or
// people joined to one emoji. Intl.Segmenter is missing in Firefox 120 and does not count tatweel to its letter.
const letters = /(?:\p{RI}{2}|\p{ExtPict}(?:[\p{M}\p{EMod}]*\u200D\p{ExtPict})*|[^])[\p{M}\p{EMod}\u0640\u06D6-\u06ED\u200C\u200D\u1160-\u11FF\uD7B0-\uD7FB\uFF9E\uFF9F\u{E0020}-\u{E007F}]*/gu;

/** A place in a text: UTF-16 offsets, the end not included. */
interface Place { start: number; end: number }

/** The text that normalizeSearch makes of `value`, and for each of its UTF-16 units the letter of `value` it comes from. */
function foldByLetter(value: string): { folded: string; origins: Place[] } {
  const origins: Place[] = [];
  let folded = '';
  let position = 0;
  for (const letter of value.match(letters) ?? []) {
    const place = { start: position, end: position += letter.length };
    const text = foldCharacters(letter);
    // What the folding removes belongs to the letter before it, and a run of white space is one place.
    const previous = origins[origins.length - 1];
    if (!text && previous) previous.end = place.end;
    for (const unit of text.split('')) {
      if (!/\s/u.test(unit)) { folded += unit; origins.push(place); }
      else if (folded.endsWith(' ')) origins[origins.length - 1]!.end = place.end;
      else if (folded) { folded += ' '; origins.push(place); }
    }
  }
  return { folded: folded.trimEnd().toLowerCase(), origins };
}

/** `text` in pieces that give `text` again when they are joined, with the places of the folded `words` marked. */
function markWords(text: string, words: readonly string[], everyPlace: boolean): { text: string; match: boolean }[] {
  const { folded, origins } = foldByLetter(text);
  const places: Place[] = [];
  for (const word of words) {
    let at = folded.indexOf(word);
    while (at >= 0) {
      places.push({ start: origins[at]!.start, end: origins[at + word.length - 1]!.end });
      at = everyPlace ? folded.indexOf(word, at + 1) : -1;
    }
  }
  const segments: { text: string; match: boolean }[] = [];
  let position = 0;
  const add = (end: number, match: boolean) => {
    if (end <= position) return;
    const piece = text.slice(position, end);
    const last = segments[segments.length - 1];
    // Places that touch become one mark, so that joined Arabic letters are not cut between them.
    if (match && last?.match) last.text += piece; else segments.push({ text: piece, match });
    position = end;
  };
  for (const { start, end } of places.sort((first, second) => first.start - second.start)) { add(start, false); add(end, true); }
  add(text.length, false);
  return segments;
}

/**
 * `label` in pieces, with the place that filterOptions finds marked: the query is read as one text, folded by
 * normalizeSearch, and the first place where it occurs is the match. The pieces are cut between whole letters, a letter
 * with its marks and its tatweel, and give `label` again when they are joined. An option that was found by its keywords,
 * and an empty query, mark nothing.
 */
export function getOptionSegments(label: string, query: string): { text: string; match: boolean }[] {
  const searched = normalizeSearch(query);
  return markWords(label, searched ? [searched] : [], false);
}

/**
 * `text` in pieces, with every place of every word of the query marked, for results that were found by separate words.
 * Words, folding and cuts are those of getOptionSegments. It marks and does not search: a text without a match is one
 * unmarked piece.
 */
export function getMatchSegments(text: string, query: string): { text: string; match: boolean }[] {
  return markWords(text, normalizeSearch(query).split(' ').filter(Boolean), true);
}
