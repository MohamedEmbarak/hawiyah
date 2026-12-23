import { hasOpenPanel } from './panel.js';
import { getOptionSegments } from './search-segments.js';
import { normalizeSearch } from './search.js';

export interface SearchSuggestionSegment { text: string; match: boolean }
export interface SearchSuggestionMatch { value: string; segments: SearchSuggestionSegment[] }

/**
 * The suggestions that contain the query, both folded by normalizeSearch, in the order given and without exact
 * duplicates. The segments mark the first place, as getOptionSegments cuts it; they are text, never HTML or markup.
 */
export function getSearchSuggestions(query: string, suggestions: readonly string[], limit = 8): SearchSuggestionMatch[] {
  const cap = Number.isNaN(limit) ? 8 : Math.max(0, Math.min(100, Math.floor(limit)));
  const normalized = normalizeSearch(query);
  if (!normalized || !cap) return [];
  const seen = new Set<string>(), matches: SearchSuggestionMatch[] = [];
  for (const value of suggestions) {
    if (typeof value !== 'string' || !value || seen.has(value)) continue;
    seen.add(value);
    if (!normalizeSearch(value).includes(normalized)) continue;
    matches.push({value, segments: getOptionSegments(value, query)});
    if (matches.length >= cap) break;
  }
  return matches;
}

/** Route Escape from a search input to its native modal's cancelable close request. While a panel is open inside the modal,
 * the key belongs to that panel: watchCloseRequest closes it, and the modal stays. */
export function requestSearchDialogClose(input: HTMLInputElement): boolean {
  const dialog = input.closest<HTMLDialogElement>('dialog[open]');
  if (!dialog || dialog.getAttribute('closedby')?.toLowerCase() === 'none') return false;
  try { if (!dialog.matches(':modal')) return false; } catch { return false; }
  if (hasOpenPanel(dialog)) return false;
  if (typeof dialog.requestClose === 'function') {
    // Omitting a return value preserves the existing dialog returnValue.
    dialog.requestClose();
    return true;
  }
  const EventType = dialog.ownerDocument.defaultView?.Event;
  if (!EventType) return false;
  const allowed = dialog.dispatchEvent(new EventType('cancel', {cancelable: true}));
  if (allowed && dialog.open) dialog.close();
  return true;
}
