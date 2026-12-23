# Behavior contracts

Frameworks own their rendered trees. Core exports pure utilities and optional DOM
lifecycle helpers; it does not render components. Vanilla enhances existing markup.
Adapters document their own props and events; this page specifies the functions
an application imports from `@hawiyah/core` and the behavior the adapters share.
The [versioning policy](../../docs/versioning.md) says what may change. The entry
`@hawiyah/core/internal` is not part of it: see [Internal functions](#internal-functions).

## Core

- `Direction = 'ltr' | 'rtl'`; `Orientation = 'horizontal' | 'vertical'`.
- `Option = { value: string; label: string; disabled?: boolean; keywords?:
  readonly string[]; description?: string; group?: string; icon?: IconName;
  disabledReason?: string; exclusive?: boolean; divider?: { label?: string } }`.
  `keywords` are extra search terms (synonyms, abbreviations) that filtering
  matches; no adapter displays them. `description` is a second text: RadioGroup
  and CheckboxGroup show it under the label. The table of a component says which
  of the others it shows. `exclusive` is an answer that rules out all others, such as
  "None of these": checking it clears them, and checking another one clears it.
- `groupOptions<T extends { group?: string }>(readonly T[]): { label?: string;
  options: T[] }[]` gathers the options of each `group` where the first of them
  stands. Options without a group stay in their place, each run of them as an
  entry without a `label`. A list shows its options in this order, and its keys
  follow it: `groupOptions(options).flatMap(group => group.options)`.
- `normalizeSearch(string)` folds Unicode compatibility forms, combining marks
  (Arabic diacritics and Latin accents), tatweel, case and redundant whitespace,
  the Arabic letter variants: أ إ آ ٱ to ا, ؤ to و, ئ ى ی to ي, ة to ه and
  ک to ك, and the Arabic-Indic and Persian digits to 0 to 9. Signs that nobody
  sees go as well, such as the direction marks that Intl writes into an Arabic
  date, so a typed 23/12/2026 finds it. It does not alter displayed text or
  values. Apart from these letters, digits and signs, other scripts fold as they
  did before these variants were added.
- `filterOptions<T extends Option>(readonly T[], query): T[]` keeps the options
  whose normalized label, or whose normalized keywords read in order as one run
  of words, contain the normalized query. It preserves option objects, order and
  disabled options; an empty query keeps every option.
- `getOptionSegments(label, query): { text: string; match: boolean }[]` cuts the
  label of an option that `filterOptions` found, so that a template can mark the
  match, for example in `<mark>`. The query counts as one text, and its first
  place in the label is marked; a match by `keywords` marks nothing.
  `getMatchSegments(text, query)` marks every place of every word of the query,
  as the results of a search need it. Both compare as `normalizeSearch` folds and
  return the original letters: the pieces joined are the text again, none is
  empty, and a letter is never cut from its vowel marks or its tatweel.
- `formatNumber(value, { locale, ...Intl.NumberFormatOptions })`. `locale` is a
  required BCP 47 tag or priority list of tags (`string | string[]`).
- `SAUDI_RIYAL_SIGN` is `'⃁'`. `formatRiyalToParts(value, { locale,
  ...number options })` formats an amount in Saudi riyals as Intl parts with
  Latin digits: Intl places the currency and keeps its spaces and direction
  marks, and only the currency part changes, from Intl's SAR label to U+20C1.
  English puts the sign before the number; `ar-SA` puts it after the number,
  which shows to its left in right-to-left text. `formatRiyal` joins the parts
  into one string. The style, the currency (`SAR`) and its display are fixed;
  `locale` is required. See docs/saudi-riyal.md for the accessible pattern.
- `formatDate(Date|number|string, { locale, calendar='gregory',
  timeZone='Asia/Riyadh', ...Intl.DateTimeFormatOptions })`. `locale` is
  required. The calendar and time zone defaults are not locale choices. Use ISO
  date strings with an explicit offset for instants. Calendar, numbering system, locale and
  direction are independent. This general formatter uses the runtime's Intl
  calendar data; use `formatCalendarDate` below for canonical picker-compatible
  Hijri date-only formatting.
- No default locale: `formatNumber`, `formatRiyal`, `formatRiyalToParts`,
  `formatDate`, `sortRows`, `getCalendarMonth` and `formatCalendarDate` have no
  built-in locale and never
  fall back to the locale of the host. The options argument is required, a
  missing `locale` is a type error, and at run time a missing, empty or
  non-string locale throws `TypeError: Hawiyah: <helper> requires a locale from
  the application. There is no default locale.` A component without its
  `locale` warns in development and never throws.
- `getDirection(element)` is the direction of an element in the page, `'ltr'` or
  `'rtl'`, so a script moves with the arrow keys the way the reader sees.

### Expanded pure helpers

- `normalizeRatingMax(max=5)` floors/clamps finite capacities to 1…20; nonfinite
  capacities become 5. `normalizeRatingValue(value,max)` clamps finite scores to
  0…max while preserving fractions; nonfinite scores become 0. Integer rating
  inputs floor the normalized score, while aggregate displays retain fractions.
- `getPaginationItems(page,total,siblingCount=1): PaginationItem[]` returns
  bounded visible page numbers and inclusive `{start,end}` gaps. The sibling
  radius floors/clamps to 0…5, defaulting to 1 for nonfinite values. Empty or
  single-page gaps become direct page numbers. It never allocates every page.
  `total` and `page` are floored and held inside 1…total first.
- `normalizeDigits(value)` converts Arabic-Indic/Eastern Arabic digits to ASCII.
- `normalizePinInput(raw, length, previous?, inputType?)` returns the digits of a
  one-time code: digits are normalized, every other character is removed, and
  only then is the result limited to `length`, so a pasted `123 456` keeps six
  digits. When a typed character (`inputType === 'insertText'`) would exceed the
  length and `previous` is given, `previous` is returned. Adapters therefore set
  no native `maxlength` on the input.
- `sortRows(rows, key, 'ascending'|'descending', locale)` returns a stable
  immutable sort; numbers compare numerically, strings use Intl.Collator for the
  required `locale` (`string | string[]`, no default), and missing values remain
  last in either direction.
- `CalendarSystem = 'gregory'|'islamic-umalqura'`.
- `getCalendarDateParts(iso, calendar?)` returns `{year,month,day}`;
  `convertCalendarDate(parts, calendar?)` returns Gregorian `YYYY-MM-DD`.
- `formatCalendarDate(iso, {locale,calendar?,numberingSystem?,year?,month?,day?,
  weekday?,era?,dateStyle?})` formats those same date-only fields. `locale` is
  required and has no default. It uses the
  pinned reference for all numeric Hijri values, including dates where ICU differs.
- `isCalendarDateSupported(iso, calendar?)` checks conversion support;
  `isDateInRange(iso,min?,max?)` validates actual Gregorian dates and bounds.
- `getDateViolation(draft, {calendar, min?, max?, isDateDisabled?}): DateViolation`
  names the first constraint a typed ISO date violates, in one order for every
  adapter: `'invalid'` (not a date), `'unsupported'` (outside the range the
  calendar system can show), `'invalid'` (outside `min` and `max`),
  `'unavailable'` (`isDateDisabled(draft)` returns `true`), else `''`. An empty
  draft returns `''`. It chooses no text and uses neither Intl nor the DOM.
- `moveCalendarDate(iso, amount, 'day'|'month'|'year', calendar?)` uses calendar
  math and clamps to the destination month's actual last day. Unsupported Hijri
  movement throws RangeError instead of silently using another calendar.
- `getCalendarMonth({locale,month?,value?,min?,max?,calendar?,weekStartsOn?})`
  returns `{label,weekdays,days,previous,next}`. `locale` is required and has no
  default; month names, weekday names and the Hijri era in `label` are Intl
  output for it, and core adds no words of its own. Each day is
  `{value,label,disabled,outside,selected,today}`. Week starts Sunday (0) by default;
  complete grids have 28/35/42 cells. Values are always Gregorian ISO dates.
- `UMALQURA_MIN_DATE='1924-08-01'`, `UMALQURA_MAX_DATE='2077-11-16'` bound the
  pinned published HijriDate reference (AH1343–1500). Month display anchors clamp
  into this range, unsupported adjacent cells are blank/disabled, and previous/
  next point to the current month at its corresponding boundary.
- `SaudiUmalquraCalendar` implements @internationalized/date's Calendar interface
  for the same bounded reference; it has no civil-calendar fallback. Its table
  provenance and third-party license are bundled with core.
- `parseDateFields({day,month,year}, {calendar?,min?,max?})` reads three texts as
  one date and returns `{value,violation,part}`: the Gregorian ISO date, or `''` with
  the first violation (`'empty'`, `'incomplete'`, `'invalid'`, `'unsupported'`) and the
  part to correct. It accepts Arabic and Persian digits. DateFields itself submits the
  ISO date; use this function for texts that arrive in three parts.
  `getDateFieldParts(iso, calendar?)` is the way back.
- `identifierFormats` holds the packaged formats of IdentifierField.
  `normalizeIdentifier(text, format)` returns the canonical value,
  `formatIdentifier(value, format)` the grouped text for display, and
  `getIdentifierViolation(value, format)` `'incomplete'`, `'invalid'` or `''`. A value of the
  right form is not a verified one: nothing looks a number up.
- `getStepProgress(index, total)` is the percentage at a zero-based step, that step
  included; 0 without steps.
- `layoutStyles(props)` and its `LayoutProps`/`Responsive` types emit CSS variables
  for the shared layout primitives, without browser or viewport reads.

## Vanilla

`enhance(root?: ParentNode, options?: EnhanceOptions): () => void` initializes
descendants (and the root, if it matches) with supported `data-hw` hooks, including
tabs, dialog, combobox, tooltip and pagination. `options` are `HawiyahSettings`, the
texts, the language and the calendar that the controllers in the root share (see
[Application text](#application-text)), and `onError` and `observe`. A second call with
other values updates the controllers in place. An element whose markup has a mistake stays
as it was written and all others start; [the package README](../vanilla/README.md#start)
describes `onError`, `observe` and `getController`.
[The expansion contract](../vanilla/EXPANSION-API.md) lists the additional control,
calendar, disclosure and content hooks. Repeated
enhancement shares existing controllers; each cleanup releases its registration.
Only the last release destroys the controller. Direct controllers must be
destroyed by their owner; all `destroy()` methods are idempotent. Cleanup restores
attributes changed during enhancement and removes generated nodes/listeners.

Direct exports: `createTabs(element, options?)`, `createDialog(dialog, options?)`,
`createCombobox(element, options?)`, `createTooltip(element, options?)`, and
`createPagination(element, options?)`. Every controller has `destroy()`.
Selection and dialog controllers dispatch bubbling `hw:change` CustomEvents with
the detail below.

### Tabs

```html
<div class="hw-tabs" data-hw="tabs">
  <div class="hw-tab-list" role="tablist" aria-label="Request details">
    <button class="hw-tab" role="tab" id="overview-tab" aria-controls="overview"
      aria-selected="true" data-hw-value="overview">Overview</button>
    <button class="hw-tab" role="tab" id="history-tab" aria-controls="history"
      data-hw-value="history">History</button>
  </div>
  <section class="hw-tab-panel" id="overview" role="tabpanel"
    aria-labelledby="overview-tab">…</section>
  <section class="hw-tab-panel" id="history" role="tabpanel"
    aria-labelledby="history-tab" hidden>…</section>
</div>
```

Options `{ value?, activationMode?: 'automatic'|'manual', onValueChange? }`.
Controller `{ value, select(value), destroy }`. Value defaults to `data-hw-value`
then tab ID. `aria-orientation="vertical"` on tablist changes arrow keys.
`data-hw-activation="manual"` on root enables manual activation. Detail `{value}`.

### Native modal dialog

```html
<button data-hw-dialog-open="request-dialog" aria-haspopup="dialog">Open request</button>
<dialog id="request-dialog" class="hw-dialog" data-hw="dialog"
  aria-labelledby="request-title">
  <header class="hw-dialog-header">
    <h2 id="request-title">Request</h2>
    <button class="hw-button" data-variant="ghost" type="button" aria-label="Close"
      data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" aria-hidden="true"></span></button>
  </header>
  <form>
    <div class="hw-dialog-body">…</div>
    <footer class="hw-dialog-footer"><button class="hw-button">Send</button></footer>
  </form>
</dialog>
```

Options, each with the attribute that stands for it in the markup:

| Option | Attribute | Meaning |
| --- | --- | --- |
| `closeOnBackdrop` | `data-hw-close-on-backdrop` | whether a press beside the dialog closes it; `true` |
| `closeOnEscape` | `data-hw-close-on-escape` | whether Escape and the Back gesture close it; `true` |
| `initialFocus` | `data-hw-initial-focus` | what takes the focus on every opening: `title`, or an element (a selector inside the dialog) |
| `finalFocus` | `data-hw-final-focus` | what takes it after closing, in place of the trigger (a selector for the document) |
| `onOpenChange` | | the new state |
| `onCloseRequest` | | a way out is about to be used; `request.preventDefault()` keeps the dialog open |
| `onOpenChangeComplete` | | the movement of opening or closing has ended |

Controller `{ open: boolean, show(trigger?), close(returnValue?), destroy }`.
Native `showModal()` supplies modality and focus containment. A browser
with native dialog support is required. Without `initialFocus` the control with
`autofocus` takes the first focus, else the first control of the dialog.
Open triggers use document-level delegation, so triggers may be outside root.
Details `{open}`, `{closeRequest}` and `{openChangeComplete}`; the event with
`closeRequest` is cancelable, and preventing it refuses the request. The attribute
of `data-hw-dialog-close` can hold the `returnValue`. Destroy closes a dialog opened by
the controller and restores the connected trigger. It leaves a dialog already open
before enhancement open.

### Confirm dialog

```html
<button data-hw-dialog-open="delete-request" aria-haspopup="dialog">Delete</button>
<dialog id="delete-request" class="hw-dialog hw-confirm-dialog" data-hw="confirm-dialog"
  data-variant="notification" data-tone="danger"
  aria-labelledby="delete-title" aria-describedby="delete-description">
  <header class="hw-dialog-header">
    <span class="hw-icon-background hw-dialog-icon" data-variant="featured" data-size="lg"
      data-tone="danger" aria-hidden="true"><span class="hw-icon" data-icon="cancel-circle"></span></span>
    <h2 id="delete-title">Delete the request?</h2>
  </header>
  <div class="hw-dialog-body"><p id="delete-description">It cannot be restored.</p></div>
  <footer class="hw-dialog-footer">
    <button class="hw-button" data-variant="secondary" data-hw-dialog-close>Keep it</button>
    <button class="hw-button" data-variant="danger" data-hw-dialog-confirm>Delete the request</button>
  </footer>
</dialog>
```

Options `{ initialFocus?, finalFocus?, loadingMessage?, onConfirm?, onOpenChange?,
onOpenChangeComplete? }`; `loadingMessage` is also `data-hw-loading-message`.
Controller `{ open, loading, show(trigger?), close(returnValue?), setLoading(loading),
confirm(question?), destroy }`. `role="alertdialog"` is written by the controller.
The button with `data-hw-dialog-confirm` is required, the one with
`data-hw-dialog-close` optional. A form around the body and the footer is checked and
its data handed on; a form around the whole dialog is left alone.
Details `{open}`, `{confirm}` (a `FormData`) and `{openChangeComplete}`.
`confirm({ title?, description?, confirmLabel?, cancelLabel?, finalFocus? })` shows
these texts in place of the authored ones until the dialog has closed, and resolves to
`true` or `false`. CONTRACT.md, "Dialogs", has the rules of the component.

### Editable, single-select combobox

```html
<div class="hw-combobox" data-hw="combobox">
  <label for="city">City</label>
  <input id="city" class="hw-input" data-hw-combobox-input autocomplete="off">
  <input type="hidden" name="city" data-hw-combobox-value>
  <ul class="hw-listbox" data-hw-combobox-list hidden>
    <li class="hw-option" data-hw-value="riyadh">الرياض</li>
    <li class="hw-option" data-hw-value="jeddah" aria-disabled="true">جدة</li>
  </ul>
  <span class="hw-sr-only" data-hw-combobox-status role="status"></span>
</div>
```

Options `{ value?, onValueChange?, getResultsMessage?: (count)=>string,
invalidSelectionMessage?: string }`.
Controller `{ value, open: boolean, select(value), show(), close(), destroy }`.
Input must have an accessible name from its surrounding markup. Options have
stable string values and plain text labels; `aria-disabled="true"` skips them.
The optional hidden input receives the selected value and a bubbling `change`.
Query changes clear committed selection; blur retains the query without silently
selecting. Escape closes without selecting; Tab closes and moves focus normally.
Arrow and PageUp/PageDown navigation uses `aria-activedescendant`, keeping input
focus; Home, End, ArrowLeft and ArrowRight move the caret and clear the active
option. Enter commits the active option, or without one the best match of a typed
query: the enabled option whose label equals it, else the first enabled match.
`data-hw-keywords` on an option holds extra
search terms separated by spaces or commas (Latin or Arabic); they are matched
and never shown. The
optional status node announces the text of `getResultsMessage`; a
missing status is generated and removed on destroy. Detail `{value, label}`;
empty selection emits `{value:'', label:''}`. No multiselect/async/virtualization.
When the input is required, uncommitted query text fails native validation;
`invalidSelectionMessage` is the message. Cleanup
restores the input's original custom validity.

### Tooltip and pagination

Tooltip root: `data-hw="tooltip"`, one `[data-hw-tooltip-trigger]`, and one
`[role="tooltip"]` with plain descriptive text and `hidden`. Controller
`{show(), close(), destroy()}`. Opens on hover/focus, closes on Escape/blur/outside,
and remains open while pointer is over the tooltip. No interactive tooltip content.

Pagination root: `data-hw="pagination"`, native buttons with `data-hw-page="1"`
etc., optional `data-hw-page="previous|next"`, and `data-hw-total="N"`.
Options `{page?, totalPages?, onPageChange?}`; controller `{page, select(page),
destroy()}`. Current page uses `aria-current="page"`; boundaries disable previous
and next. Detail `{page}`. The application supplies the nav label and every other
text (see "Application text"). It does not fetch data.

Buttons, fields, selects, tables and file inputs use native HTML and CSS.
Accordions work natively without enhancement; opt-in vanilla motion uses
`createAccordion` or `data-hw="accordion"` with `enhance`. See
[accordion motion](../../docs/accordion-motion.md) for adapter lifecycle and state contracts.

## Numeric display policy

Hawiyah-generated numeric and calendar text always uses Latin digits (0–9), including
Arabic locales. formatNumber, formatDate, and formatCalendarDate enforce latn after
caller options; locale extensions or a conflicting numberingSystem option do not
change this policy. Locale still controls language, month/day names and formatting
order. No language is the default: the application passes the locale. Caller-provided
prose is not rewritten. normalizeDigits continues to accept Arabic and Persian
digits for input normalization.

## Native form reset

`observeFormReset(control: Element, onReset: () => void)` returns `{ destroy() }`.
It calls `onReset` after a native reset of the form that owns `control`, once
the browser has reset the controls, and never for a reset that a listener
prevented or after `destroy()`.

- The owning form is resolved when the event arrives: `control.form` for an
  `input`, `select`, `textarea`, `button` or `output`; otherwise the form of the
  first `input`, `select` or `textarea` inside `control`; otherwise the closest
  `form` ancestor. The `form` attribute, a later association and a moved
  control are followed without a new observer. Resets of other forms are ignored.
- Timing: a reset started from script (`form.reset()`, a scripted click) is
  reported in the next microtask. A reset the reader activates is still being
  dispatched in that microtask, before the browser has reset the controls; it is
  reported before the next paint (the first of `requestAnimationFrame` and a
  zero timeout).
- One capture listener is added at the control's root: the document, the shadow
  root of a shadow tree, or the root of a tree that is not connected yet
  together with the document. A DOM that cannot listen yields an observer that
  does nothing.

`sameValue(a, b)` is `Object.is(a, b)`, or two arrays of equal length whose
entries are pairwise `Object.is`. Adapters use it to notify the application
only when a reset changed the value.

## Value presence

`observeFieldValue(element)` keeps `data-hw-filled="true|false"` on a native `input`,
`textarea` or `select`, which the styles read for the border of a filled field. It
returns `{ refresh(), destroy() }`: call `refresh()` after a value written from script.
The components do this themselves; use it for an `.hw-input` the application writes.
It follows `input`, `change`, a native form reset and changed options.

## Upload list

`fileUploadProgress(value)` bounds a percentage to 0 to 100 and returns
`undefined` for unknown progress. `FileUploadItem` is the shape of one
file: `{id, name, size?, href?, status, progress?, message?, removable?}`.

## Type-ahead

Menu and TreeView move focus to the entry whose visible text starts with what the
reader types, compared with `normalizeSearch`.

- The typed text is cleared 500 ms after the last key.
- The search starts after the current entry, wraps and skips disabled entries.
  Repeating one letter cycles through the entries that start with it.
- A key with Ctrl, Meta or Alt, a space, and a key pressed while an input method is
  composing take no part.

## File selection

- `evaluateFileSelection(files, {accept?, multiple?, maxSize?}?)` returns
  `{accepted, rejected, reasons}` for one batch of chosen or dropped files, where
  `reasons[i]` (`'count' | 'type' | 'size'`) belongs to `rejected[i]` and
  `rejected` keeps the order given. More than one file without `multiple`
  rejects every file with `'count'`. Otherwise a file is rejected with `'type'`
  when it does not match `accept`, else with `'size'` when `maxSize` is a finite
  number above 0 and the file is larger. `accepted` is a copy of the batch when
  nothing was rejected and empty otherwise: a batch is accepted whole or not at
  all. Files are any objects with `name`, `type` and `size`.
- `matchesFileAccept(file, accept)` compares without regard to case: `.ext`
  with the end of the file name, `type/*` with the start of the MIME type, any
  other token with the whole MIME type. Tokens are separated by commas and
  trimmed; an empty list matches every file.

## Focus after a removal

`prepareRemovalFocus(container, control, {item, control, fallback?})` keeps
keyboard focus when a control removes its own item (a chip, a tag, a
notification). Call it at activation, before the item is removed, and call the
returned function after every later render. It acts once, when the item has gone, so an
application may remove the item only after its server has answered, or after a dialog
has asked for confirmation. While such a dialog, outside the container, holds focus,
the function waits until it has closed: a dialog returns focus to the control that
opened it, and that control has gone.

- `item` is a selector evaluated on `container` for the items; the innermost
  one that contains the control is the item being removed. `control` is a
  selector evaluated on an item for the control that receives focus.
- The returned function does nothing unless focus was on the control at
  activation, the control is now gone, disabled or `aria-disabled`, and focus
  is on the document body or inside the removed item. Focus placed elsewhere in
  the meantime is left alone.
- Focus then goes to the control of the next item, else of the previous ones,
  nearest first, skipping controls that are disconnected, disabled,
  `aria-disabled` or inside `[hidden]` or `[inert]`; else to `fallback` when it
  is connected (it must be focusable, for example with `tabindex="-1"`).
- It never throws and never scrolls.

## Focus on an error

`focusErrorTarget(element)` does what a link of ErrorSummary does with the field it
names: it opens the closed `details` around it, scrolls the whole field into view and
focuses its first available control, or the checked radio of a group. Use it for an
error list of the application's own.

The label of the field is in view afterwards: what stays on the screen over that
place, such as a sticky header, is measured and left free, and the page's own
`scroll-padding` counts.

## Shared value types

- `FeedbackValue` is `{ helpful: boolean | null; comment: string; reasons?: string[] }`;
  `helpful` is `null` until the reader has chosen. `reasons` is present while
  Feedback offers reasons for either answer: the values of the checked reasons
  of the current answer, in list order, emptied when the answer changes.
- `CloseRequest` is `{ reason, event, defaultPrevented, preventDefault() }`: a dialog is
  about to close because the reader asked for it. `reason` is `'escape'`, `'backdrop'`,
  `'close-button'` or `'swipe'`, and `event` the native event. `preventDefault()` keeps
  the dialog open.
- `FocusTarget` is `HTMLElement | null | (() => HTMLElement | null)`: where the focus goes
  when a dialog opens or has closed. A function is asked at that moment.
- `ConfirmOptions` is a question that the application asks from code: `title`,
  `description`, `confirmLabel`, `cancelLabel?`, `tone?`, `icon?`, `headingLevel?` and
  `finalFocus?`. In React title and description are `ReactNode`.
- `ConsentChoice` is `'accepted' | 'rejected'`, the payload of the consent
  action of CookieConsent.
- `ContentMount` is `'all' | 'visited' | 'active'`: when the content of a panel is
  rendered. `all`: from the start. `visited`: when it is shown for the first time,
  after which it stays. `active`: only while it is shown, so its local state is lost.
- `FieldValidationIssue` is what is wrong with a value, by the name the browser gives
  it: `valueMissing`, `typeMismatch`, `patternMismatch`, `tooLong`, `tooShort`,
  `rangeUnderflow`, `rangeOverflow`, `stepMismatch` or `badInput`. Of several, the
  first in this order counts, and `badInput` before all of them: a text that cannot
  be read leaves the value empty, but it is not a missing answer.
- `NavigationLink<Label = string>` is `{label, href, current?, external?, disabled?,
  icon?, description?, badge?, badgeLabel?, lang?}`, one link of a header, a footer or
  another navigation; `NavigationLinkGroup` is `{label?, links}`. The table of a
  component says which fields it shows.
- `TypeScale` names the 14 sizes of the class `hw-type`, from `display-2xl` to `body-xs`.
- `toneIcons` is the packaged icon of each tone, as an `IconName`: `info`, `success`,
  `warning`, `danger` and `neutral`.
- `HeadingLevelOption` is a `HeadingLevel`, or `false` for a title that need not be a heading.
- `HeadingLevel` is `1 | 2 | 3 | 4 | 5 | 6`, the type of `headingLevel` in every adapter.
- `IconName` is the type of every `icon` and of `name` in Icon: the packaged names, which an
  editor offers, and any other text for an icon of the application. The build writes the
  names from the files in `packages/styles/src/assets/icons`.

## Content navigation

`ContentNavigationItem` is `{id, label, disabled?, children?}`. IDs refer to
existing sections in the same document; nested items are supported and duplicate
IDs are considered once. Disabled, missing, hidden, inert and CSS-concealed
sections are excluded. Content inside closed details is excluded except the
first direct summary subtree; every closed ancestor is checked. Changes to
`open` refresh tracking.

Current selection is deterministic: the latest target whose top has passed the
viewport start plus offset plus 20px; otherwise the first upcoming target. At an
actual scrollable page/container bottom, the final target is selected. This keeps
a current section through tall content and gaps. The change is reported only
when the ID changes (including the first one); an empty ID clears selection if
no eligible target remains. Passive updates never focus content or scroll the
host. An overflowing navigation region may scroll itself to reveal its current
link, identified by `data-hw-section`.

An activated link scrolls only the configured viewport, uses the offset (80px for a
value that is not finite) and respects reduced motion, even when the application
declares smooth scrolling in CSS. It does not modify the URL or history. A keyboard
activation also focuses the destination, with a temporary `tabindex="-1"` when needed.

One activation reports one change. While the scroll of an activation is in
progress, the target stays current and measured updates wait, so a smooth scroll
past several sections does not step the marker through them. The hold ends when
the scroll position reaches the target (or the end of the scroll range, when the
target cannot reach the top), on `scrollend` from the scroll root or the window,
or after a pause in scroll events: 150 ms where `scrollend` is missing, and
1000 ms as a safety net where it exists. A `scrollend` that arrives short of the
target is confirmed by 150 ms without movement, because it can belong to a scroll
that a second activation replaced. The reader takes over at once with a wheel, a
touch move or a scrolling key (arrows, Page Up/Down, Home, End, Space), and when
the position moves away from the target, as a dragged scrollbar does; measurement
then resumes immediately. A second activation replaces the first. After a
scroll that arrived, the target stays current until the scroll position changes,
including when the page ends before the section reaches the top; a scroll that
stopped short of its end is measured where it stopped. A changed scroll root, a
target that disappears and the removal of the component end the hold. An instant scroll (reduced
motion) needs no hold.

## Local search suggestions

A suggestion of SearchField matches when it contains the query as one text, both as
`normalizeSearch` folds them: case, vowel marks, tatweel, digits, direction marks, runs of
white space and the variants of a letter make no difference. The first match is highlighted in a
`strong` element, cut as `getOptionSegments` does it, and the suggestion is shown as
given.

Exact duplicates are removed and the order of the list is kept. An empty query and a
query of marks or tatweel only have no suggestions. `maxSuggestions` is floored and held inside
0 to 100, 8 for a value that is not a number. The filter is local: it has no network,
ranking or remote dictionary.

Escape closes an open suggestion list first, then a panel that is open in the modal
dialog around the input, and then that dialog, unless it has `closedby="none"`.

## Toast dismissal

When the dismissed toast held the focus, the focus goes to the next enabled dismiss
button, else to the nearest previous one, else to the labelled region. A request that
the application refuses, and focus that it placed elsewhere, are left alone.

## Announcements

`announce(message, { politeness? })` says a text to screen readers that nobody can see.
It is for news that can only be heard, for example the new order of a list. A message
that everybody sees has a region of its own, as in Alert and ToastRegion, and is not
repeated here.

- `politeness` is `'polite'` by default: the text waits until the reader pauses, and
  those that come within 150 ms are said as one. `'assertive'` comes at once, interrupts,
  and drops the polite texts that still wait.
- The same text can be said again. An empty text says nothing.
- The text is in the language of the page. One in another language belongs on the page,
  where it can have `lang`.
- The first call adds two hidden regions to the end of `body`, with `role="status"` and
  `role="alert"`, and fills them 100 ms later, so that a screen reader knows them before.
  The text goes away after five seconds. While a modal dialog is open the regions stand
  inside it, because some screen readers read nothing outside. Their class `hw-sr-only`
  needs the stylesheet.
- On a server nothing happens.

## Overflow of a scrolling area

`observeOverflow(element, { axis?, onChange? }?)` says which edges of a scrolling area
hide something. It returns `{ refresh(), destroy() }`.

- `onChange` gets `'none'`, `'start'`, `'end'` or `'both'`, in the direction of the text:
  at once, then whenever the answer changes. `axis` is `'inline'`, the default, for an
  area that scrolls sideways, or `'block'`.
- It follows the scroll position, the size of the element and of its children, and
  children that come or go. `refresh()` measures again in the next frame.
- With the axis `inline` two lengths stand on the element for the stylesheet:
  `--hw-table-visible-size`, the width of the visible part, and `--hw-table-header-size`,
  the height of the header of a table inside. `destroy()` removes them.
- Nothing is reported while the element has no box, and nothing happens on a server.

## Space for a bar at the bottom

`reserveBottomSpace(element)` publishes the height of a bar that stays at the bottom of
the window, so that floating buttons, messages and the control that has the focus can
keep clear of it. Call it when the bar is in the document. The returned function releases
the space.

- The largest height of all registered bars is `--hw-floating-offset` on the root element.
  It follows the size of the bars. A bar that is not shown counts as 0.
- On a server nothing happens.

## Application text

Core holds no user-visible or accessible-name strings and no language registry. A
component that misses a required text warns once per component and input with
`console.warn` in development and renders nothing in its place. Development means
`process.env.NODE_ENV` is not `'production'`. A bundler replaces that expression, so a
production bundle is silent in the browser; where nothing replaced it and `process`
does not exist (a page without a bundler) the build counts as development, and such
a page can set `globalThis.__HAWIYAH_DEV__` to `true` or `false`.

`HawiyahSettings` is what the provider of an adapter takes: `texts`, `locale` (one BCP
47 tag) and `calendar` (`CalendarSystem`), all optional and without a default.
`HawiyahTexts` is `HawiyahCommonTexts` with exceptions by component:

```ts
const texts: HawiyahTexts = {
  closeLabel: 'Close',
  getPageLabel: 'Page {page}',
  components: { Dialog: { closeLabel: 'Close window' } },
};
```

`HawiyahCommonTexts` has one key for each text that means the same in every
component, named as the input at the component, and its comment says what the text is
for and which values it has. A `get…` text is a string with the names of its values in
braces or a function that receives those values in the order of the comment, as plain
strings and numbers. The text at the component comes first, then the one for the
component (named as React and Vue export it, in every adapter), then the common one;
an empty string counts as not given. A name in braces that the text does not have
stays as written and is reported once in development.

`resetTextWarnings()` clears the once-only memory, for tests. `SiteVerificationLabels` is
the shape of the texts of SiteVerification; every label is required.

## Copying text

- `copyText(text): Promise<CopyStatus>` with `CopyStatus = 'copied' | 'denied' |
  'unavailable' | 'failed' | 'empty'`. `empty`: the text is not a string or holds
  only white space; nothing is written. `unavailable`: there is no
  `navigator.clipboard.writeText` (a server, an insecure context). `denied`: the
  write was rejected with `NotAllowedError` or `SecurityError`. `failed`: any
  other rejection. The text is written as given, without trimming. The function
  reads `navigator` only when called, never reads the clipboard, has no
  `document.execCommand` fallback and never throws.

## Routed links

- `bindLinkNavigation(root, {navigate, base?})` returns `{destroy()}`. `root` is a
  document or an element. One click listener is added to it in the bubble phase,
  so component handlers and application guards run first. Nothing is rendered and
  no node is changed. Without a root, or without a browser window, the handle is
  inert, so the call is safe during server rendering.
- It acts on a click with button 0, no modifier key and the default not prevented
  (Enter on a link arrives as such a click), on an HTML `a[href]` inside `root`
  that is same-origin, inside the base path, has no `download`, no `target` other
  than `_self` (its own, or the one on `<base target>`), no `rel="external"`, is
  not inside `[aria-disabled="true"]` or `[inert]`, is not editable content, and
  is not a link to the current document whose href holds a fragment. SVG anchors
  are left alone.
- `navigate({url, path, link, event})`: `url` is the resolved `URL`; `path` is
  pathname, search and hash relative to the base path, starting with `/`. The
  base path is `base` when given, else the directory of a same-origin
  `<base href>`, else `/`. Returning `false` leaves the click to the browser. Any
  other return prevents the default; a navigation drawer still closes. If `navigate`
  throws, the default is not prevented and the browser follows the link.

## Navigation lists

`NavigationItem` is `{id, label, href?, icon?, current?, disabled?, expanded?,
children?}`. NavigationDrawer and SideNavigation render it with the same markup.

- `getNavigationGroupEntries(item)`: the children, preceded by the group itself
  as a link when the group has an `href`, under the id `<id>-page` (suffixed again
  until no child uses it).

## Internal functions

`@hawiyah/core/internal` exports what only the adapters of the same version use. There
is no promise between versions: a name can change or go in any release, and the
published adapters depend on the exact version of core. An application does not
import from it. The comment of each function in `src/` is its reference.

- Lists: `getNextEnabledIndex` (arrows wrap in visual direction, Home and End, disabled
  options are skipped) and `getPageEnabledIndex`, whose last argument `isReachable` can
  let disabled options in, `getListboxPageSize`,
  `toggleOption` (list order, exclusive options, values that are not loaded),
  `getSelectAllState`, `toggleAllOptions`, `createRovingFocus` (one tab stop for a
  toolbar), `isRemoveKey`, `createTypeahead`, `isTypeaheadKey`, and the combobox state
  (`createComboboxState`, `transitionCombobox`, `getComboboxOptions`,
  `getComboboxCommitOption`).
- Text: `requireText`, `hasText`, `formatTextTemplate`, `warnInDevelopment`,
  `checkLabelInName`, `checkDistinctName`, `normalizeHeadingLevel`; `needText` and
  `findText` (the text of a component, else that of the provider), `fillText` and
  `inheritSettings` (a provider inside another).
- Forms: `observeFailedSubmission`, `setOwnValidity` (keeps a custom validity of the
  application), `observeReadonlyChoice`, `setCheckboxGroupValidity`,
  `rewriteInputText`, `stepNumberInput`, `isNumberStepLimit`, `clampRange`,
  `isFileDrag`, `createFileUploadAnnouncer`, `observeFieldFocus`,
  `bindGroupLabel`, and the parts of DateFields and IdentifierField.
- Checking a value: `getValidateOn` (when a field checks), `getValidationIssue`,
  `getFirstInvalidControl`, `observeFormSubmit`, `observeRequiredMessage` (the words of
  the application for a missing answer) and `groupClasses` (elements that stand for
  several controls). `observeReadonlySelect` keeps the value of a read-only select.
- Focus and lifecycle: `createCleanup`, `undoOnError` (runs a factory and destroys the
  scopes it has opened when it throws), `isDisabled`, `restoreFocus`,
  `restoreFocusAfterClose`, `focusClickedTrigger`, `prepareToastDismissFocus`,
  `getErrorTarget`, `focusErrorSummary` and the focus helpers of SummaryList and FilterPanel
  (`observeFilterPanel` keeps the control in use when a closed panel starts to hide it);
  for `focus()` of a component `getGroupControl` (the control of a group),
  `focusContent` (a title or a section, focusable only while it has the focus),
  `replaceFocus` and `observeScriptFocus` (tells a script that moves the focus from the
  reader, so that only the reader opens a list by reaching its input).
- Open panels: `placePanel` (beside the trigger, inside the window), `openInTopLayer`,
  `observeOutsidePress`, `watchCloseRequest` (Escape and the Back gesture, the last panel
  first) and `createHoverTimer` (when a tooltip opens and closes, with the long press).
  `placePanel` takes the place of `keepPanelInView`.
- Modal dialogs: `createModal` is the behaviour of one dialog, and the adapter keeps its
  state. It uses `openWithFocus`, `createCloseRequest`, `cancelDialog` (closes as Escape
  does), `lockPageScroll`, `getOpenModal`, `observeVisibleArea` (the on-screen keyboard),
  `observeScrollableBody` (a stop for the keyboard) and `afterMotion` (the end of a
  movement). `holdsContent` says whether the content of an overlay is rendered, from its
  `ContentMount` and what has become of it. `observeOpenModal` and `prepareAnnouncer` (the regions of `announce`, in
  advance) are for what stands outside a dialog. ConfirmDialog adds
  `createConfirmQuestion` (one open question, one answer), `getConfirmFocus` and
  `holdFields` (read-only fields for as long as the application works with them).
- Gestures: `createSwipe` turns pages, `bindSwipeDismiss` pushes an element over its edge.
- Layout: `keepPanelInView`, `observeTabOverflow`, `getTabOverflowIndices`,
  `createAccordionMotion`, `revealNavigationCurrent`.
- Rows that do not fit: `observeItemOverflow` says which entries belong into a menu and
  takes the place of `observeTabOverflow`; `revealInline` brings an entry into view.
- Links and lists of links: `bindFragmentLink`, `getFragmentHref`, `getFragmentId`,
  `isLinkNavigationHandled`, `observeContentNavigation`, `getNavigationItemKind`,
  `isNavigationGroupOpen`, `getNavigationCurrentId`, `getPortalBranchSummary`,
  `normalizePaginationTotal`, `normalizePaginationPage`. The type `NavigationEntry` is
  the next form of `NavigationItem`, with sections and actions; no component reads it yet.
- State of one component: `createCopyFeedback`, `getStepProgressState`,
  `getSearchSuggestions`, `requestSearchDialogClose`.
