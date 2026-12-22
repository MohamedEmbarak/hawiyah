import { DEFAULT_LISTBOX_PAGE_SIZE, getNextEnabledIndex, getPageEnabledIndex } from './listbox.js';
import type { PageKey } from './listbox.js';
import { filterOptions } from './options.js';
import type { Option } from './options.js';
import { normalizeSearch } from './search.js';

/** State for a local, single-select, manually committed editable combobox. */
export interface ComboboxState {
  readonly value: string;
  readonly query: string;
  readonly open: boolean;
  /** Index in getComboboxOptions(state, options), never the unfiltered source array. */
  readonly activeIndex: number;
}

/**
 * `navigate` moves the active option: the arrows by one enabled option with wrapping, Home and End
 * to the first and last, PageDown and PageUp by `pageSize` options (DEFAULT_LISTBOX_PAGE_SIZE when
 * omitted) without wrapping. `deactivate` returns visual focus from the list to the input and
 * leaves the list open. The packaged comboboxes are editable, so they leave Home and End to the
 * text caret and send `deactivate` for them, as the WAI-ARIA combobox pattern describes.
 */
export type ComboboxEvent =
  | { type: 'input'; query: string }
  | { type: 'open' }
  | { type: 'close' }
  | { type: 'navigate'; key: 'ArrowDown' | 'ArrowUp' | 'Home' | 'End' | PageKey; pageSize?: number }
  | { type: 'deactivate' }
  | { type: 'select'; value: string }
  | { type: 'reset'; value?: string };

export function createComboboxState(options: readonly Option[], value = ''): ComboboxState {
  const selected = options.find(option => option.value === value && !option.disabled);
  return { value: selected?.value ?? '', query: selected?.label ?? '', open: false, activeIndex: -1 };
}

/** A committed label is display text, not a search query, until the user edits. */
export function getComboboxOptions<T extends Option>(state: ComboboxState, options: readonly T[]): T[] {
  return state.value ? [...options] : filterOptions(options, state.query);
}

/** Shared transitions; adapters own event bindings, rendering, and form integration. */
export function transitionCombobox(
  state: ComboboxState,
  event: ComboboxEvent,
  options: readonly Option[],
): ComboboxState {
  switch (event.type) {
    case 'input': return { value: '', query: event.query, open: true, activeIndex: -1 };
    case 'close': return { ...state, open: false, activeIndex: -1 };
    case 'open': return { ...state, open: true, activeIndex: -1 };
    case 'reset': return createComboboxState(options, event.value);
    case 'select': {
      const selected = options.find(option => option.value === event.value && !option.disabled);
      return selected ? { value: selected.value, query: selected.label, open: false, activeIndex: -1 } : state;
    }
    case 'deactivate': return state.activeIndex === -1 ? state : { ...state, activeIndex: -1 };
    case 'navigate': {
      const visible = getComboboxOptions(state, options);
      return {
        ...state,
        open: true,
        activeIndex: event.key === 'PageDown' || event.key === 'PageUp'
          ? getPageEnabledIndex(state.activeIndex, event.key, visible, event.pageSize ?? DEFAULT_LISTBOX_PAGE_SIZE)
          : getNextEnabledIndex(state.activeIndex, event.key, visible, 'ltr', 'vertical'),
      };
    }
  }
}

/**
 * The option that Enter commits in an open list: the active option; without one, while the
 * reader has typed a query and no option is committed, the enabled match whose label equals the
 * query once folded, else the first enabled match in the list. Undefined when there is none, or
 * the active option is disabled: Enter is then left to the form.
 */
export function getComboboxCommitOption<T extends Option>(state: ComboboxState, options: readonly T[]): T | undefined {
  if (!state.open) return undefined;
  const visible = getComboboxOptions(state, options);
  const active = state.activeIndex >= 0 ? visible[state.activeIndex] : undefined;
  if (active) return active.disabled ? undefined : active;
  const query = normalizeSearch(state.query);
  if (state.value || !query) return undefined;
  const enabled = visible.filter(option => !option.disabled);
  return enabled.find(option => normalizeSearch(option.label) === query) ?? enabled[0];
}
