import { normalizeSearch } from './search.js';

export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
  /** Extra search terms, such as synonyms or abbreviations, that filtering matches. Never displayed. */
  keywords?: readonly string[];
  /** Shown under the label by RadioGroup and CheckboxGroup; no other component renders it. */
  description?: string;
}

/** The checked values of a list after the reader checks or unchecks `value`: values of `options`, in list order. */
export function toggleOption(options: readonly Option[], values: readonly string[] | undefined, value: string, checked: boolean): string[] {
  const next = new Set(values ?? []);
  if (checked) next.add(value); else next.delete(value);
  return options.filter(option => next.has(option.value)).map(option => option.value);
}

/**
 * Options whose label, or whose keywords read in order as one run of words, contain the query,
 * both folded by normalizeSearch. An empty query keeps every option.
 */
export function filterOptions<T extends Option>(options: readonly T[], query: string): T[] {
  const normalized = normalizeSearch(query);
  return options.filter(option => normalizeSearch(option.label).includes(normalized)
    || (!!option.keywords?.length && normalizeSearch(option.keywords.join(' ')).includes(normalized)));
}
