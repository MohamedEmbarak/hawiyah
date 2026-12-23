// The public names of @hawiyah/core: what an application has a documented reason to import. What only the four
// adapters use is in internal.ts, the entry @hawiyah/core/internal. A name added here stays for the whole major version.
import { requireLocale } from './locale.js';

export { announce } from './announce.js';
export type { CloseRequest, FocusTarget } from './dialog.js';
export { getDirection } from './direction.js';
export type { Direction, Orientation } from './direction.js';
export { filterOptions } from './options.js';
export { groupOptions } from './options.js';
export type { Option } from './options.js';
export { normalizeSearch } from './search.js';
export { getMatchSegments, getOptionSegments } from './search-segments.js';
export { getCalendarMonth, moveCalendarDate, isDateInRange, formatCalendarDate, getDateViolation } from './calendar.js';
export type { CalendarSystem, CalendarDay, CalendarMonth, CalendarMonthOptions, CalendarDateFormatOptions, DateViolation, DateViolationOptions } from './calendar.js';
export { normalizeDigits } from './digits.js';
export { normalizePinInput } from './pin-input.js';
export { sortRows } from './sort.js';
export { SaudiUmalquraCalendar, getCalendarDateParts, convertCalendarDate, isCalendarDateSupported, UMALQURA_MIN_DATE, UMALQURA_MAX_DATE } from './saudi-calendar.js';
export type { CalendarDateParts } from './saudi-calendar.js';
export { layoutStyles } from './layout.js';
export type { LayoutBreakpoint, Responsive, LayoutSpaceToken, LayoutSpacing, LayoutAlign, LayoutJustify, LayoutSide, LayoutProps } from './layout.js';

/** The value of Feedback. `helpful` is null until the reader has chosen. `reasons` is present while Feedback offers
 * reasons for either answer: the values of the checked reasons of the current answer, in list order. Choosing another
 * answer empties it. */
export interface FeedbackValue {
  helpful: boolean | null;
  comment: string;
  reasons?: string[];
}
/** The value of RatingFeedback. `rating` counts the stars and is 0 before the first choice. `reasons` is present from that
 * choice on while RatingFeedback offers reasons: the values of the checked ones, in list order. Another rating keeps the
 * comment and those reasons that it offers too. */
export interface RatingFeedbackValue {
  rating: number;
  comment: string;
  reasons?: string[];
}
/** Where the answer is that Feedback or RatingFeedback has reported: not sent, on its way, arrived or failed. The
 * application sets it. */
export type FeedbackStatus = 'idle' | 'loading' | 'success' | 'error';
/** The choice CookieConsent reports through its consent action. */
export type ConsentChoice = 'accepted' | 'rejected';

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

export { observeFieldValue } from './field-value.js';
export type { FieldValueElement, FieldValueObserver } from './field-value.js';
export { observeFormReset, sameValue } from './form-reset.js';
export type { FormResetObserver } from './form-reset.js';
export type { SiteVerificationLabels, SiteVerificationOptions } from './site-verification.js';
export { normalizeRatingMax, normalizeRatingValue } from './rating.js';
export { observeOverflow } from './overflow.js';
export type { OverflowEdges, OverflowObserver, OverflowOptions } from './overflow.js';
export { getPaginationItems } from './pagination.js';
export type { PaginationItem } from './pagination.js';
export type { ContentMount } from './content-mount.js';
export type { HeadingLevelOption } from './heading.js';
export type { ContentNavigationItem } from './content-navigation.js';
export { prepareRemovalFocus } from './removal-focus.js';
export type { RemovalFocusOptions } from './removal-focus.js';
export { reserveBottomSpace } from './reserve-space.js';
export type { HeadingLevel } from './heading.js';
export type { IconName } from './icons.js';
export { resetTextWarnings } from './text.js';
export type { HawiyahCommonTexts, HawiyahTexts, HawiyahSettings } from './shared-texts.js';
export { fileUploadProgress } from './file-upload-state.js';
export type { FileUploadItem } from './file-upload-state.js';
export { evaluateFileSelection, matchesFileAccept } from './file-selection.js';
export type { FileSelectionRules, FileRejectionReason, FileSelectionResult } from './file-selection.js';
export { copyText } from './copy.js';
export type { CopyStatus, CopyFeedbackState, CopyResult } from './copy.js';
export { bindLinkNavigation } from './link-navigation.js';
export type { LinkNavigation, LinkNavigationOptions, LinkNavigationTarget } from './link-navigation.js';
export type { NavigationLink, NavigationLinkGroup } from './navigation-link.js';
export { getNavigationGroupEntries } from './navigation-list.js';
export type { NavigationItem } from './navigation-list.js';
export type { SummaryListAction, SummaryListItem, SummaryListActionEvent } from './summary-list.js';
export type { ConfirmationTone } from './confirmation-panel.js';
export { getStepProgress } from './step-progress.js';
export type { StepProgressItem } from './step-progress.js';
export type { AppliedFilterItem } from './filter-panel.js';
export { parseDateFields, getDateFieldParts } from './date-fields.js';
export type { DateFieldPart, DateFieldParts, DateFieldsViolation, DateFieldsOptions, DateFieldsResult } from './date-fields.js';
export { identifierFormats, normalizeIdentifier, formatIdentifier, getIdentifierViolation } from './identifier-field.js';
export type { IdentifierFormatRule, IdentifierFormatName, IdentifierFormat, IdentifierViolation } from './identifier-field.js';
export { focusErrorTarget } from './error-summary.js';
export type { ErrorSummaryItem } from './error-summary.js';
export { toneIcons } from './tone-icons.js';
export type { TypeScale } from './type-scale.js';
export type { FieldValidationIssue } from './validation.js';
