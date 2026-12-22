import { requireLocale } from './locale.js';
import { normalizeSearch } from './search.js';
import { DEFAULT_LISTBOX_PAGE_SIZE, getPageEnabledIndex } from './listbox.js';
import type { PageKey } from './listbox.js';

export { normalizeSearch } from './search.js';
export { DEFAULT_LISTBOX_PAGE_SIZE, getListboxPageSize, getPageEnabledIndex } from './listbox.js';
export type { PageKey } from './listbox.js';
export { createTypeahead, isTypeaheadKey } from './typeahead.js';
export type { Typeahead, TypeaheadOptions } from './typeahead.js';
export { getCalendarMonth, moveCalendarDate, isDateInRange, formatCalendarDate, getDateViolation } from './calendar.js';
export type { CalendarSystem, CalendarDay, CalendarMonth, CalendarMonthOptions, CalendarDateFormatOptions, DateViolation, DateViolationOptions } from './calendar.js';
export { normalizeDigits, normalizePinInput, clampRange, sortRows } from './controls.js';
export { SaudiUmalquraCalendar, getCalendarDateParts, convertCalendarDate, isCalendarDateSupported, UMALQURA_MIN_DATE, UMALQURA_MAX_DATE } from './saudi-calendar.js';
export type { CalendarDateParts } from './saudi-calendar.js';

export * from './layout.js';
export { createAccordionMotion } from './accordion-motion.js';
export type { AccordionMotion } from './accordion-motion.js';
export { keepPanelInView } from './panel-position.js';
export { focusClickedTrigger } from './trigger-focus.js';
export type Direction = 'ltr' | 'rtl';
export type Orientation = 'horizontal' | 'vertical';

/** The value of Feedback. `helpful` is null until the reader has chosen. `reasons` is present while Feedback offers
 * reasons for either answer: the values of the checked reasons of the current answer, in list order. Choosing another
 * answer empties it. */
export interface FeedbackValue {
  helpful: boolean | null;
  comment: string;
  reasons?: string[];
}
/** The choice CookieConsent reports through its consent action. */
export type ConsentChoice = 'accepted' | 'rejected';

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

export function getNextEnabledIndex(
  current: number,
  key: string,
  items: readonly { disabled?: boolean }[],
  direction: Direction = 'ltr',
  orientation: Orientation = 'horizontal',
  wrap = true,
): number {
  const count = items.length;
  if (!count || items.every(item => item.disabled)) return -1;
  let delta: number;
  let start: number;
  if (key === 'Home') { delta = 1; start = -1; }
  else if (key === 'End') { delta = -1; start = count; }
  else {
    if (orientation === 'vertical') {
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return current;
      delta = key === 'ArrowDown' ? 1 : -1;
    } else {
      if (key !== 'ArrowRight' && key !== 'ArrowLeft') return current;
      delta = (key === 'ArrowRight' ? 1 : -1) * (direction === 'rtl' ? -1 : 1);
    }
    start = !Number.isInteger(current) || current < 0 || current >= count ? (delta === 1 ? -1 : count) : current;
  }
  for (let offset = 1; offset <= count; offset++) {
    const position = start + delta * offset;
    if (!wrap && (position < 0 || position >= count)) return current;
    const candidate = (position % count + count) % count;
    if (!items[candidate]?.disabled) return candidate;
  }
  return -1;
}

export interface NumberFormatOptions extends Intl.NumberFormatOptions {
  /** BCP 47 tag, or a priority list of tags, handed to Intl. There is no default. */
  locale: string | string[];
}

export interface DateFormatOptions extends Intl.DateTimeFormatOptions {
  /** BCP 47 tag, or a priority list of tags, handed to Intl. There is no default. */
  locale: string | string[];
}

/** Formats with the caller's locale and Latin digits. Throws a TypeError without a locale. */
export function formatNumber(value: number | bigint, options: NumberFormatOptions): string {
  const { locale, ...format } = options ?? {};
  requireLocale('formatNumber', locale);
  return new Intl.NumberFormat(locale, { ...format, numberingSystem: 'latn' }).format(value);
}

/** U+20C1 SAUDI RIYAL SIGN. @hawiyah/styles renders it with a bundled glyph wherever Hawiyah sets text. */
export const SAUDI_RIYAL_SIGN = '⃁';

/** Number options for an amount in Saudi riyals. The currency, its display and the style are fixed. */
export interface RiyalFormatOptions extends Omit<Intl.NumberFormatOptions, 'style' | 'currency' | 'currencyDisplay' | 'unit' | 'unitDisplay'> {
  /** BCP 47 tag, or a priority list of tags, handed to Intl. There is no default. */
  locale: string | string[];
}

/** Formats an amount in Saudi riyals with the caller's locale and Latin digits, as parts.
 * Intl decides where the currency and the number go and keeps its spacing and direction marks;
 * only the currency part changes, from Intl's SAR label to U+20C1. Throws a TypeError without a locale. */
export function formatRiyalToParts(value: number | bigint, options: RiyalFormatOptions): Intl.NumberFormatPart[] {
  return riyalParts('formatRiyalToParts', value, options);
}

/** formatRiyalToParts joined into one string, such as "⃁ 1,250.00" for en or "1,250.00 ⃁" for ar-SA. */
export function formatRiyal(value: number | bigint, options: RiyalFormatOptions): string {
  return riyalParts('formatRiyal', value, options).map(part => part.value).join('');
}

// Direction marks (LRM, RLM, ALM) at either end of Intl's currency label. Some ICU versions
// put them inside the currency part rather than in literal parts; they stay around the sign.
const CURRENCY_LABEL = /^([\u200E\u200F\u061C]*)[\s\S]*?([\u200E\u200F\u061C]*)$/u;

function riyalParts(helper: string, value: number | bigint, options: RiyalFormatOptions): Intl.NumberFormatPart[] {
  const { locale, ...format } = options ?? {};
  requireLocale(helper, locale);
  const formatter = new Intl.NumberFormat(locale, { ...format, style: 'currency', currency: 'SAR', currencyDisplay: 'symbol', numberingSystem: 'latn' });
  return formatter.formatToParts(value).map(part => {
    if (part.type !== 'currency') return part;
    const [, before = '', after = ''] = CURRENCY_LABEL.exec(part.value) ?? [];
    return { type: 'currency', value: `${before}${SAUDI_RIYAL_SIGN}${after}` };
  });
}

/** Formats an instant with the caller's locale and Latin digits. Throws a TypeError without a locale.
 * The Gregorian calendar and the Asia/Riyadh time zone are defaults of the helper, not locale choices. */
export function formatDate(value: Date | number | string, options: DateFormatOptions): string {
  const { locale, calendar = 'gregory', timeZone = 'Asia/Riyadh', ...format } = options ?? {};
  requireLocale('formatDate', locale);
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat(locale, { calendar, timeZone, ...format, numberingSystem: 'latn' }).format(date);
}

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

export interface CleanupScope {
  readonly destroyed: boolean;
  add(cleanup: () => void): () => void;
  listen(target: EventTarget, type: string, listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions): () => void;
  destroy(): void;
}

/** A per-instance cleanup bag. No browser access occurs until listen is called. */
export function createCleanup(): CleanupScope {
  let destroyed = false;
  const cleanups = new Set<() => void>();
  const add = (cleanup: () => void): (() => void) => {
    let done = false;
    const once = () => {
      if (done) return;
      done = true;
      cleanups.delete(once);
      cleanup();
    };
    if (destroyed) once(); else cleanups.add(once);
    return once;
  };
  return {
    get destroyed() { return destroyed; },
    add,
    listen(target, type, listener, options) {
      if (destroyed) return () => {};
      target.addEventListener(type, listener, options);
      return add(() => target.removeEventListener(type, listener, options));
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      let firstError: unknown;
      let failed = false;
      for (const cleanup of [...cleanups].reverse()) {
        try { cleanup(); } catch (error) { if (!failed) firstError = error; failed = true; }
      }
      if (failed) throw firstError;
    },
  };
}

export function getDirection(element: Element): Direction {
  const computed = element.ownerDocument.defaultView?.getComputedStyle(element).direction;
  if (computed === 'rtl' || computed === 'ltr') return computed;
  return element.closest('[dir]')?.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr';
}

export function isDisabled(element: Element): boolean {
  return element.matches(':disabled') || element.getAttribute('aria-disabled') === 'true' || element.hasAttribute('disabled');
}

export function restoreFocus(element: HTMLElement | null | undefined): boolean {
  if (!element?.isConnected || isDisabled(element) || element.closest('[hidden], [inert]')) return false;
  element.focus({ preventScroll: true });
  return element.ownerDocument.activeElement === element;
}

/**
 * Returns focus to `element` once a dialog has closed. The browser itself puts focus back on the element that had it
 * before the dialog opened (`previous`) and reports the closing in a later task. By then the reader, or the
 * application, can have moved on, for example to the field beside the button. Focus that is not on `previous`, not in
 * the dialog and not lost on the page therefore stays where it is.
 */
export function restoreFocusAfterClose(dialog: HTMLElement, element: HTMLElement | null | undefined, previous: Element | null | undefined = element): boolean {
  const { activeElement: active, body, documentElement } = dialog.ownerDocument;
  const unclaimed = !active || active === body || active === documentElement || active === previous || dialog.contains(active);
  return unclaimed && restoreFocus(element);
}
export { observeFieldValue } from './field-value.js';
export { observeReadonlyChoice } from './readonly-choice.js';
export { observeFailedSubmission } from './failed-submission.js';
export type { FailedSubmissionObserver } from './failed-submission.js';
export { observeFormReset, sameValue } from './form-reset.js';
export type { FormResetObserver } from './form-reset.js';
export type { FieldValueElement, FieldValueObserver } from './field-value.js';

export * from './site-verification.js';
export { normalizeRatingMax, normalizeRatingValue } from './rating.js';
export { isNumberStepLimit, stepNumberInput } from './number-step.js';
export type { NumberStepRules } from './number-step.js';
export { getPaginationItems, normalizePaginationTotal, normalizePaginationPage } from './pagination.js';
export type { PaginationItem } from './pagination.js';
export { observeTabOverflow, getTabOverflowIndices } from './tab-overflow.js';
export type { TabOverflowObserver, TabOverflowOptions } from './tab-overflow.js';
export { observeContentNavigation } from './content-navigation.js';
export type { ContentNavigationItem, ContentNavigationOptions, ContentNavigationObserver } from './content-navigation.js';
export { getSearchSuggestions, requestSearchDialogClose } from './search-suggestions.js';
export type { SearchSuggestionMatch, SearchSuggestionSegment } from './search-suggestions.js';
export { prepareToastDismissFocus } from './toast-focus.js';
export { prepareRemovalFocus } from './removal-focus.js';
export type { RemovalFocusOptions } from './removal-focus.js';
export { getPortalBranchSummary } from './portal-branch.js';
export { normalizeHeadingLevel } from './heading.js';
export type { HeadingLevel } from './heading.js';
export { hasText, requireText, resetTextWarnings, formatTextTemplate, warnInDevelopment } from './text.js';
export { getFragmentHref, getFragmentId, bindFragmentLink } from './fragment-link.js';
export type { FragmentLink, FragmentLinkOptions } from './fragment-link.js';

export { createFileUploadAnnouncer, fileUploadProgress } from './file-upload-state.js';
export type { FileUploadItem, FileUploadStatus } from './file-upload-state.js';
export { evaluateFileSelection, matchesFileAccept, isFileDrag } from './file-selection.js';
export type { FileSelectionRules, FileRejectionReason, FileSelectionResult } from './file-selection.js';

export { copyText, createCopyFeedback, copyFeedbackIcons, COPY_FEEDBACK_DURATION } from './copy.js';
export type { CopyStatus, CopyFeedbackState, CopyResult, CopyFeedbackOptions, CopyFeedback } from './copy.js';
export { bindLinkNavigation, isLinkNavigationHandled } from './link-navigation.js';
export type { LinkNavigation, LinkNavigationOptions, LinkNavigationTarget } from './link-navigation.js';
export { getNavigationItemKind, getNavigationGroupEntries, isNavigationGroupOpen, getNavigationCurrentId, revealNavigationCurrent } from './navigation-list.js';
export type { NavigationItem, NavigationItemKind } from './navigation-list.js';
export { getSummaryListActions, prepareSummaryListFocus, checkLabelInName, checkDistinctName } from './summary-list.js';
export type { SummaryListAction, SummaryListItem, SummaryListActionEvent } from './summary-list.js';
export { confirmationIcons } from './confirmation-panel.js';
export type { ConfirmationTone } from './confirmation-panel.js';
export { getStepProgress, getStepProgressState } from './step-progress.js';
export type { StepProgressItem, StepProgressState } from './step-progress.js';
export { closeFilterPanel, prepareAppliedFilterFocus, prepareFilterClearFocus } from './filter-panel.js';
export type { AppliedFilterItem } from './filter-panel.js';
export * from './date-fields.js';
export * from './identifier-field.js';
export { rewriteInputText } from './input-text.js';
export { setCheckboxGroupValidity } from './checkbox-group.js';
export { setOwnValidity } from './own-validity.js';
export { getErrorTarget, getErrorSummaryEntries, focusErrorTarget, focusErrorSummary, cancelMissingErrorLink } from './error-summary.js';
export type { ErrorSummaryItem } from './error-summary.js';
export { bindGroupLabel, observeFieldFocus } from './field-focus.js';
export type { FieldFocusHandlers, FieldFocusObserver } from './field-focus.js';
