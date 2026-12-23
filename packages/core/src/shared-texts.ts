// What an application gives once, through the provider of its adapter, instead of at every component: the texts that
// mean the same everywhere, the language of the values and the calendar. The provider holds what the application gave
// it; nothing here adds a word, and nothing is kept in this module, so two requests on a server never share a value.
import type { CalendarSystem } from './calendar.js';
import { formatTextTemplate, hasText, requireText, warnInDevelopment } from './text.js';

/** The texts that mean the same in every component. Each key is the name of the input at the component. A text with a
 * value is a string with the names of its values in braces, such as "Page {page}", or a function that receives the same
 * values in the order given here. A text whose meaning depends on the component, such as `label`, `title`,
 * `emptyMessage` or `navigationLabel`, is given at the component alone. */
export interface HawiyahCommonTexts {
  /** Button that applies what the reader chose in a panel. */
  applyLabel?: string;
  /** Link or button that leads to the page before this one. */
  backLabel?: string;
  /** Name of the dialog that holds the calendar. */
  calendarLabel?: string;
  /** Name of the choice between the Gregorian and the Hijri calendar. */
  calendarSystemLabel?: string;
  /** Button that empties a search field or a group of filters. */
  clearLabel?: string;
  /** Button that closes a dialog, a drawer or a message. */
  closeLabel?: string;
  /** Visible label of the comment field of a feedback form. */
  commentLabel?: string;
  /** State of a finished step or of a finished upload. */
  completeLabel?: string;
  /** Status after a value was copied. */
  copiedMessage?: string;
  /** Label of the input for the day of a date. */
  dayLabel?: string;
  /** Instruction inside the area that accepts dropped files. */
  dropLabel?: string;
  /** State of an upload that failed. */
  errorLabel?: string;
  /** Text for screen readers after a link that opens in a new window. */
  externalLabel?: string;
  /** Status after a value could not be copied. */
  failedMessage?: string;
  /** Button that shows the filters on a small screen. */
  filterLabel?: string;
  /** Names a button of a row of results or answers. `{label}`: the visible text of the action; `{term}`: the question; `{value}`: the answer. */
  getActionLabel?: string | ((label: string, term: string, value: string) => string);
  /** How many filters are on. `{count}`: their number. */
  getActiveMessage?: string | ((count: number) => string);
  /** Names the button that closes a branch of a tree. `{label}`: the text of the branch; `{id}`: its id. */
  getCollapseLabel?: string | ((label: string, id: string) => string);
  /** Names the button that dismisses a message. `{title}`: the title of the message, or its text where it has none. */
  getDismissLabel?: string | ((title: string) => string);
  /** Names the button that opens a branch of a tree. `{label}`: the text of the branch; `{id}`: its id. */
  getExpandLabel?: string | ((label: string, id: string) => string);
  /** Names the pages left out of a pagination. `{start}` and `{end}`: the first and the last of them. */
  getGapLabel?: string | ((start: number, end: number) => string);
  /** Names the button that marks a notification as read. `{title}`: the title of the notification. */
  getMarkReadLabel?: string | ((title: string) => string);
  /** Names the marker for the people that are not shown. `{count}`: their number. */
  getOverflowLabel?: string | ((count: number) => string);
  /** Names a page button. `{page}`: the number of the page. */
  getPageLabel?: string | ((page: number) => string);
  /** Names one choice of a rating. `{value}`: the choice; `{max}`: the highest one. */
  getRatingLabel?: string | ((value: number, max: number) => string);
  /** Says that files were refused. `{count}`: their number. */
  getRejectedMessage?: string | ((count: number) => string);
  /** Names the button that removes one entry. `{label}`: the text of the entry. */
  getRemoveLabel?: string | ((label: string) => string);
  /** Says how many options or suggestions match. `{count}`: their number. */
  getResultsMessage?: string | ((count: number) => string);
  /** Names the button that starts one upload again. `{label}`: the name of the file. */
  getRetryLabel?: string | ((label: string) => string);
  /** Names one slide. `{position}`: its place, from 1; `{total}`: the number of slides. */
  getSlideLabel?: string | ((position: number, total: number) => string);
  /** Button that goes to the page number the reader typed. */
  goLabel?: string;
  /** Choice of the Gregorian calendar. */
  gregorianLabel?: string;
  /** Button that hides the password again. */
  hideLabel?: string;
  /** Choice of the Hijri calendar. */
  hijriLabel?: string;
  /** Name of the group of buttons that lead to the slides of a carousel. */
  indicatorsLabel?: string;
  /** Label of the field for a page number. */
  jumpLabel?: string;
  /** Status while results are loading. */
  loadingMessage?: string;
  /** Button that opens the main navigation on a small screen. */
  menuLabel?: string;
  /** Text in place of an answer that was not given. */
  missingMessage?: string;
  /** Label of the input for the month of a date. */
  monthLabel?: string;
  /** Button that moves to the next month, page or slide. */
  nextLabel?: string;
  /** Answer "no" of a feedback form. */
  noLabel?: string;
  /** Button that opens the calendar of a date field. */
  openLabel?: string;
  /** Name of the button that shows the tabs for which there is no room. */
  overflowLabel?: string;
  /** Visible label of the choice of results per page. */
  pageSizeLabel?: string;
  /** Button that moves to the previous month, page or slide. */
  previousLabel?: string;
  /** Text that introduces the first and the last date the calendar supports. */
  rangeLabel?: string;
  /** Button that removes one entry. */
  removeLabel?: string;
  /** Message of a required field that was left empty. */
  requiredMessage?: string;
  /** Button that tries again what failed. */
  retryLabel?: string;
  /** Button or field that searches. */
  searchLabel?: string;
  /** State of a file that is chosen and not yet sent. */
  selectedLabel?: string;
  /** Button that shows the password. */
  showLabel?: string;
  /** Link that skips to the main content of the page. */
  skipLabel?: string;
  /** Visible label of the choice of an order. */
  sortLabel?: string;
  /** Button that sends a feedback form. */
  submitLabel?: string;
  /** Message for a date that cannot be chosen. */
  unavailableMessage?: string;
  /** Marks a notification that was not read yet. */
  unreadLabel?: string;
  /** Message for a date that the calendar does not support. */
  unsupportedMessage?: string;
  /** State of a step that is still to come. */
  upcomingLabel?: string;
  /** State of an upload that is running. */
  uploadingLabel?: string;
  /** Label of the input for the year of a date. */
  yearLabel?: string;
  /** Answer "yes" of a feedback form. */
  yesLabel?: string;
}

/** The common texts of an application or of a part of the page, with exceptions by component:
 * `{ closeLabel: 'Close', components: { Dialog: { closeLabel: 'Close window' } } }`. A component is named as React and
 * Vue export it, in every adapter. A text given at the component comes first, then the one for the component, then the
 * common one. */
export interface HawiyahTexts extends HawiyahCommonTexts {
  components?: { readonly [component: string]: HawiyahCommonTexts | undefined };
}

/** What a provider holds. There is no default for any of it. */
export interface HawiyahSettings {
  texts?: HawiyahTexts;
  /** BCP 47 tag for the `locale` of every component that formats a number or a date. The language of the document stays `lang`. */
  locale?: string;
  /** For the `calendar` of every component that has one. */
  calendar?: CalendarSystem;
}

// One line per key of HawiyahCommonTexts; the type reports a missing one. A name that is not here is read from the
// component alone, whatever a translation file holds.
const commonNames: Readonly<Record<keyof HawiyahCommonTexts, true>> = {
  applyLabel: true,
  backLabel: true,
  calendarLabel: true,
  calendarSystemLabel: true,
  clearLabel: true,
  closeLabel: true,
  commentLabel: true,
  completeLabel: true,
  copiedMessage: true,
  dayLabel: true,
  dropLabel: true,
  errorLabel: true,
  externalLabel: true,
  failedMessage: true,
  filterLabel: true,
  getActionLabel: true,
  getActiveMessage: true,
  getCollapseLabel: true,
  getDismissLabel: true,
  getExpandLabel: true,
  getGapLabel: true,
  getMarkReadLabel: true,
  getOverflowLabel: true,
  getPageLabel: true,
  getRatingLabel: true,
  getRejectedMessage: true,
  getRemoveLabel: true,
  getResultsMessage: true,
  getRetryLabel: true,
  getSlideLabel: true,
  goLabel: true,
  gregorianLabel: true,
  hideLabel: true,
  hijriLabel: true,
  indicatorsLabel: true,
  jumpLabel: true,
  loadingMessage: true,
  menuLabel: true,
  missingMessage: true,
  monthLabel: true,
  nextLabel: true,
  noLabel: true,
  openLabel: true,
  overflowLabel: true,
  pageSizeLabel: true,
  previousLabel: true,
  rangeLabel: true,
  removeLabel: true,
  requiredMessage: true,
  retryLabel: true,
  searchLabel: true,
  selectedLabel: true,
  showLabel: true,
  skipLabel: true,
  sortLabel: true,
  submitLabel: true,
  unavailableMessage: true,
  unreadLabel: true,
  unsupportedMessage: true,
  upcomingLabel: true,
  uploadingLabel: true,
  yearLabel: true,
  yesLabel: true,
};

type TextValues = Readonly<Record<string, unknown>>;
// Every text with a value: what a component hands to its function, by the names that a string has in braces. A function
// of the provider receives the same values in this order. A text that no component had before gets its line here.
const textValues: Readonly<Record<string, (...args: never[]) => TextValues>> = {
  getActionLabel: (action: { label: unknown }, item: { term: unknown; value?: unknown }) => ({ label: action.label, term: item.term, value: item.value }),
  getActiveMessage: (count: number) => ({ count }),
  getBackLabel: (item: { label: unknown }) => ({ label: item.label }),
  getCollapseLabel: (node: { id: string; label: unknown }) => ({ label: node.label, id: node.id }),
  getDayLabel: (value: string) => ({ value }),
  getDismissLabel: (item: { title?: unknown; message?: unknown }) => ({ title: hasText(item.title) ? item.title : item.message }),
  getExpandLabel: (node: { id: string; label: unknown }) => ({ label: node.label, id: node.id }),
  getGapLabel: (start: number, end: number) => ({ start, end }),
  getMarkReadLabel: (item: { title: unknown }) => ({ title: item.title }),
  getNextLabel: (step: { label: unknown; value: string }) => ({ label: step.label, value: step.value }),
  getOverflowLabel: (count: number) => ({ count }),
  // The address of a page in a Pagination of links, so that a template works for it as well.
  getPageHref: (page: number) => ({ page }),
  getPageLabel: (page: number) => ({ page }),
  // StepProgress hands over the place and the number of steps, FileUploadList the name of the file.
  getProgressLabel: (position: number | string, total?: number) => typeof position === 'string' ? { label: position } : { position, total },
  getRangeLabel: (lower: number | string, upper: number | string) => ({ lower, upper }),
  getRatingLabel: (value: number, max: number) => ({ value, max }),
  getRejectedMessage: (files: readonly unknown[]) => ({ count: files.length }),
  getRemoveLabel: (entry: string | { label: unknown }) => ({ label: typeof entry === 'string' ? entry : entry.label }),
  getResultsMessage: (count: number) => ({ count }),
  getRetryLabel: (name: string) => ({ label: name }),
  getSelectedMessage: (selected: number | readonly unknown[]) => ({ count: typeof selected === 'number' ? selected : selected.length }),
  getSlideLabel: (position: number, total: number) => ({ position, total }),
  getSortLabel: (column: { label: unknown }) => ({ label: column.label }),
  getStatusLabel: (page: number, total?: number) => ({ page, total }),
  getValueLabel: (value: number, max: number) => ({ value, max }),
};
// The name a string at the component may use as well, because its function calls the value so.
const ownNames: Readonly<Record<string, readonly [name: string, common: string]>> = { FileUploadList: ['name', 'label'], TagInput: ['tag', 'label'] };

type TextFunction = (...args: never[]) => string;
/** A text as a component uses it: of a text with a value, the function. */
export type FoundText<T> = [Extract<T, TextFunction>] extends [never] ? NonNullable<T> : Extract<T, TextFunction>;

/** How an adapter reads texts. */
export interface TextReader {
  /** What the nearest provider holds. */
  settings?: HawiyahSettings | undefined;
  /** The provider as the application writes it, for the development warning. */
  provider: string;
  /** The key in `components`, where the component reports a missing text under another name (`hw-dialog`). */
  key?: string;
  /** The words of a value that is rendered content, such as a React element, for a string with names in braces. */
  words?: (content: unknown) => string;
  /** The values of the text by name, where the component hands over something else than in the other adapters, such as an element of the page. */
  values?: ((...args: never[]) => TextValues) | undefined;
}

/** Whether the provider can give the input `name`: a common text, `locale` or `calendar`. */
function isShared(name: string): boolean {
  return Object.hasOwn(commonNames, name) || name === 'locale' || name === 'calendar';
}

/** The text for the input `name`: the component's own, else the provider's text for the component, else its common one.
 * Undefined when none of them can be rendered, without a report. A text with a value comes back as a function, also
 * where the application gave a string. For a text that is optional; `needText` is for one that is required. */
export function findText<T>(reader: TextReader, component: string, name: string, own: T): FoundText<T> | undefined {
  const { settings, key = component, words = String } = reader;
  let text: unknown = own, given = false;
  if (!hasText(text) && settings && isShared(name)) {
    given = true;
    if (name === 'locale' || name === 'calendar') text = settings[name];
    else {
      const exception = settings.texts?.components?.[key]?.[name as keyof HawiyahCommonTexts];
      text = hasText(exception) ? exception : settings.texts?.[name as keyof HawiyahCommonTexts];
    }
  }
  if (!hasText(text)) return undefined;
  const valuesOf = (reader.values ?? textValues[name]) as ((...args: unknown[]) => TextValues) | undefined;
  if (!valuesOf || (!given && typeof text !== 'string')) return text as FoundText<T>;
  return ((...args: unknown[]) => {
    const values: Record<string, string | number> = {};
    for (const [value, content] of Object.entries(valuesOf(...args))) values[value] = typeof content === 'number' ? content : hasText(content) ? words(content) : '';
    if (typeof text === 'function') return (text as (...values: (string | number)[]) => string)(...Object.values(values));
    const alias = given ? undefined : ownNames[key];
    if (alias && Object.hasOwn(values, alias[1])) values[alias[0]] = values[alias[1]]!;
    return fillText(component, name, text as string, values);
  }) as FoundText<T>;
}

/** `findText` for a required text: a missing one is reported once per component and input in development, with the
 * provider where that could give it. Nothing is rendered in its place. */
export function needText<T>(reader: TextReader, component: string, name: string, own: T, when?: string): FoundText<T> | undefined {
  const text = findText(reader, component, name, own);
  return requireText(component, name, text, when, isShared(name) ? reader.provider : undefined) ? text : undefined;
}

/** Fills the names in braces of a string. One that the text does not have stays as written and is reported once in development. */
export function fillText(component: string, name: string, template: string, values: Readonly<Record<string, string | number>>): string {
  return formatTextTemplate(template, values, unknown => warnInDevelopment(`${component}\u0000${name}\u0000{${unknown}}`, `Hawiyah: ${component} has no value for {${unknown}} in "${name}", so it stays as written. The names of this text are ${Object.keys(values).map(value => `{${value}}`).join(', ')}.`));
}

/** The settings below a provider: what it was given replaces the outer value as a whole, the rest is the outer one.
 * Texts are not merged name by name, so a part of the page in another language never shows a word of the first. */
export function inheritSettings(outer: HawiyahSettings | undefined, own: HawiyahSettings): HawiyahSettings {
  const given = <T>(value: T, inherited: T): T => hasText(value) ? value : inherited;
  return { texts: given(own.texts, outer?.texts), locale: given(own.locale, outer?.locale), calendar: given(own.calendar, outer?.calendar) };
}
