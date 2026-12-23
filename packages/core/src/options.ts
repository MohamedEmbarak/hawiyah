import type { IconName } from './icons.js';
import { normalizeSearch } from './search.js';
import { development, hasText, warnIgnored, warnInDevelopment } from './text.js';

export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
  /** Extra search terms, such as synonyms or abbreviations, that filtering matches. Never displayed. */
  keywords?: readonly string[];
  /** Shown under the label by RadioGroup and CheckboxGroup; no other component renders it. */
  description?: string;
  /** Visible name of the group that the option stands in. See groupOptions. */
  group?: string;
  /** Icon before the label. */
  icon?: IconName;
  /** Why the option cannot be chosen now, shown with it while `disabled` is true. */
  disabledReason?: string;
  /** The answer rules out all others, such as "None of these". See toggleOption. */
  exclusive?: boolean;
  /** Parts the option from the ones before it, with a word such as "or" when it has a label. */
  divider?: { label?: string };
}

/**
 * Options in the order in which a list with groups shows them. A group stands where its first option stands and gathers the
 * others with the same `group`, also those further down. Options without a group stay in their place: each run of them is an
 * entry without a label. The flat list of what is on the screen, which the arrow keys and aria-activedescendant count, is
 * `groupOptions(options).flatMap(group => group.options)`. Other things with a `group` can be gathered the same way.
 */
export function groupOptions<T extends { group?: string }>(options: readonly T[]): { label?: string; options: T[] }[] {
  const groups: { label?: string; options: T[] }[] = [];
  for (const option of options) {
    const label = option.group || undefined;
    const group = label ? groups.find(entry => entry.label === label) : groups[groups.length - 1];
    if (group && group.label === label) group.options.push(option);
    else groups.push(label ? { label, options: [option] } : { options: [option] });
  }
  return groups;
}

/** Warns once in development when two options have the same value: `component` cannot tell which of them is chosen. */
export function checkOptionValues(component: string, options: readonly Option[]): void {
  if (!development()) return;
  const values = new Set<string>();
  for (const { value } of options) {
    if (values.has(value)) warnInDevelopment(`${component}\u0000options\u0000${value}`, `Hawiyah: ${component} has more than one option with the value "${value}". A value stands once in "options".`);
    values.add(value);
  }
}

/** Warns once in development about options that the segments of a ToggleGroup cannot show as they are: two with one value,
 * a description, and, where a segment is its icon alone, one without an icon. */
export function checkSegmentOptions(component: string, options: readonly Option[], needIcon: boolean): void {
  if (!development()) return;
  checkOptionValues(component, options);
  if (options.some(option => hasText(option.description))) warnIgnored(component, 'description', 'of an option');
  if (needIcon && options.some(option => !option.icon)) warnInDevelopment(`${component}\u0000icon`, `Hawiyah: ${component} shows icons alone with "iconOnly", so every option needs an "icon". An option without one shows its label.`);
}

/** `values` once each: first those of `options`, in the order in which the list shows them, then those that have no option
 * at the moment, in the order they had. */
function inListOrder(options: readonly Option[], values: ReadonlySet<string>): string[] {
  const shown = groupOptions(options).flatMap(group => group.options.map(option => option.value));
  return [...new Set([...shown.filter(value => values.has(value)), ...values])];
}

/**
 * The checked values of a list after the reader checks or unchecks `value`, in list order. A checked value whose option is
 * not in `options` now, because the list is searched on a server or loads in parts, is kept and stands at the end. Checking an
 * `exclusive` option clears every other value, and checking any other clears the exclusive ones.
 */
export function toggleOption(options: readonly Option[], values: readonly string[] | undefined, value: string, checked: boolean): string[] {
  const next = new Set(values ?? []);
  if (checked) {
    const exclusive = options.filter(option => option.exclusive).map(option => option.value);
    if (exclusive.includes(value)) next.clear(); else for (const other of exclusive) next.delete(other);
    next.add(value);
  } else next.delete(value);
  return inListOrder(options, next);
}

/** An option that "all" speaks of: one that the reader can check together with others. */
const takesPart = (option: Option) => !option.disabled && !option.exclusive;

/** What the box above a list shows: `'all'` when every enabled option that is not exclusive is checked, `'some'` when one of
 * them is, else `'none'`. */
export function getSelectAllState(options: readonly Option[], values: readonly string[] | undefined): 'all' | 'some' | 'none' {
  const own = options.filter(takesPart), chosen = new Set(values ?? []);
  const checked = own.filter(option => chosen.has(option.value)).length;
  return !checked ? 'none' : checked === own.length ? 'all' : 'some';
}

/**
 * The checked values after a press on the box above a list: all options that getSelectAllState counts are checked, or cleared
 * when all of them were. Values of disabled options, and values without an option, stay as they are; exclusive options are
 * cleared when others are checked. In a filtered list only the options that match take part: pass the whole list with the
 * others as disabled, so that their values and the order of the list are kept.
 */
export function toggleAllOptions(options: readonly Option[], values: readonly string[] | undefined): string[] {
  const next = new Set(values ?? []);
  const own = options.filter(takesPart);
  if (getSelectAllState(options, values) === 'all') for (const option of own) next.delete(option.value);
  else if (own.length) {
    for (const option of options) if (option.exclusive) next.delete(option.value);
    for (const option of own) next.add(option.value);
  }
  return inListOrder(options, next);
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
