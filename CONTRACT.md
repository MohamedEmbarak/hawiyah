# Implementation contract (0.2 source preview)

Package names: @hawiyah/tokens, @hawiyah/styles, @hawiyah/core, @hawiyah/vanilla,
@hawiyah/react, @hawiyah/vue, @hawiyah/angular. ESM, explicit exports. Published to
npm only from verified tarballs through scripts/publish-packages.mjs; source
manifests stay private.

The initial scope below is extended by [EXPANSION.md](EXPANSION.md) and the
portal/mobile compositions to 85 entries. See [coverage](docs/coverage.md).
Calendar conversion uses the pinned published reference described in
[docs/date-calendars.md](docs/date-calendars.md); do not substitute host Intl
conversion or an arithmetic Hijri fallback for the reference provider.

## Shared CSS

- `.hw-button` data-variant=primary|default|secondary|outline|outline-white|light|danger|ghost|soft|link data-size=sm|md|lg
- `.hw-field`, `.hw-label`, `.hw-input`, `.hw-textarea`, `.hw-select`,
  `.hw-hint`, `.hw-error`, `.hw-checkbox`, `.hw-radio`, `.hw-switch`;
  `.hw-input`, `.hw-textarea` and `.hw-select` data-size=sm|md|lg data-variant=outline|filled
- `.hw-tabs`, `.hw-tab-list`, `.hw-tab`, `.hw-tab-panel`
- `.hw-dialog` (native dialog) data-size=sm|lg|full data-placement=top
  data-narrow-layout=sheet|full data-variant=notification data-tone=neutral|info|success|warning|danger,
  `.hw-dialog-header`, `.hw-dialog-icon`, `.hw-dialog-body`, `.hw-dialog-footer`;
  `.hw-drawer` beside `.hw-dialog` data-side=start|end|bottom data-surface=muted, `.hw-drawer-handle`;
  `.hw-confirm-dialog` beside `.hw-dialog` names a ConfirmDialog
- `.hw-combobox`, `.hw-listbox`, `.hw-option`
- `.hw-card`, `.hw-card-header`, `.hw-card-body`, `.hw-card-footer`
- `.hw-badge` data-tone=neutral|success|warning|danger|info data-variant=soft|outline|dot; optional `.hw-badges` wrapping group
- `.hw-alert` data-tone=neutral|info|success|warning|danger
- `.hw-table-wrap`, `.hw-table`, `.hw-pagination`, `.hw-breadcrumb`
- `.hw-accordion`, `.hw-accordion-item` (details), `.hw-accordion-trigger` (summary)
- `.hw-progress`, `.hw-skeleton`, `.hw-spinner`, `.hw-avatar`, `.hw-divider`
- `.hw-toolbar`, `.hw-chip`, `.hw-empty`, `.hw-stepper`, `.hw-step`, `.hw-timeline`
- `.hw-upload`, `.hw-tooltip`, `.hw-sr-only`, `.hw-stack`, `.hw-cluster`, `.hw-container`

CSS handles native disabled/invalid, aria-selected/expanded, data-state. A selected
table row carries `data-selected` (present, or `true`) on its `tr`: `aria-selected`
belongs to rows of a grid or a treegrid, which a plain table is not. Reset
must be separately importable; base components do not globally reset applications.

### Content policy

A page works under the header `default-src 'self'; style-src 'self'; style-src-attr
'unsafe-inline'`, without a nonce or a hash:

- No package makes a `style` or a `script` element, a style sheet in a script, or
  code from a string, and none writes a handler into an attribute.
- No address holds data (`data:`, `blob:`), in the style sheet or in a script.
- A `style` attribute holds custom properties only, beside the `style` of the
  application. In the browser a value is set through the style object of the element
  (`element.style`), never with `setAttribute`, because a policy may refuse the
  attribute.
- So that a page of the server also works where the attribute is refused, React and Vue
  set the values that are not layout once more after hydration: `cssValue` in
  `shared.tsx` and `shared.ts` returns the attribute and does so. Angular sets every
  value itself when it starts.

`tests/content-policy.test.ts` reads the sources, and
`tests/host/content-policy.spec.ts` serves a page of every adapter with the header.

## What is public

An application imports from the entry points of the packages, and a name it can
import stays for a whole major version. An entry point therefore exports only what
an application has a documented reason to use. `tests/public-surface.txt` lists the
entry points and every name they export at run time, and
`tests/public-surface.test.ts` compares it with the builds, so a change of the surface
is a changed line in review. [The versioning policy](docs/versioning.md) says when a
name may go.

- `@hawiyah/core` has two entries. `@hawiyah/core` is public.
  `@hawiyah/core/internal` is for the adapters of the same version: there is no promise
  between its versions, and a published adapter depends on the exact version of core.
  Both export from the same modules, so a state such as the memory of the text
  warnings exists once. A type that a public prop, event or option uses is public.
- React, Vue and Angular export components and directives with the types of their
  props, items and values. Shared base types, base classes, template strings and
  helper functions stay inside the package. Angular also exports `HW_FIELD`,
  `HwFieldContext` and `HwIdSource` for controls that the application writes.
- React: every module with a component or a hook starts with `'use client'`. The entry
  has no directive, so a React server build can import it. A `ref` is the principal
  native element of the component, for a field the control itself. `focus()` of the ref of
  ConfirmationPanel and of ResultsView focuses the heading, as `focus()` does in Vue and Angular.
- Vue: a template ref has the members that the component passes to `expose()`, and
  `InstanceType<typeof X>` has their types.
- Angular: inputs, outputs, the methods the README documents and the members of
  Angular Forms are public. A member that only a template uses is `protected`, a
  member that only its class uses is `private`, and a member that another class of
  the package calls carries `@internal`, which keeps it out of the declarations.
- A list that a component takes is `readonly`. A list that it reports belongs to the
  application, which may change it.
- `@hawiyah/styles` exports `styles.css`, `styles.min.css`, `reset.css`, `fonts.css`, the
  part files that its README names, and `assets/*`.

## Core intended exports (coordinate additions)

Public, from `@hawiyah/core`: `Direction = 'ltr' | 'rtl'`, `Option = {value: string; label:
string; disabled?: boolean; keywords?: readonly string[]; description?: string}`; keywords are
matched by filtering and never displayed, and `description` is shown under the label by
RadioGroup and CheckboxGroup. `normalizeSearch(value: string): string`,
`filterOptions(options, query): Option[]`.
`formatNumber(value, options)`, `formatDate(value, options)` using Intl with a
required `options.locale` and explicit calendar/numberingSystem/timeZone;
`sortRows(rows, key, direction, locale)` with a required locale; never hand-code
Hijri conversion. `copyText`, `bindLinkNavigation` (routed links) and
`getNavigationGroupEntries` (the list NavigationDrawer and SideNavigation share): all below.
`observeFormReset`, `sameValue` (native form reset); `observeFieldValue` (a filled native
field); `evaluateFileSelection`, `matchesFileAccept`, `fileUploadProgress` (files);
`prepareRemovalFocus` (focus after a control removes its own item);
`focusErrorTarget` (focus on a field with an error); `getDateViolation`, `parseDateFields`,
`getIdentifierViolation` and `normalizePinInput` (values that a server checks again); the
types `FeedbackValue` and `ConsentChoice`. `packages/core/API.md` specifies them.

Internal, from `@hawiyah/core/internal`: what only the adapters call, such as
`getNextEnabledIndex(current, key, items, direction?, orientation?, wrap = true): number` where
items have optional disabled, key is KeyboardEvent.key, orientation horizontal|vertical;
with `wrap` false an arrow key at either end returns `current`.
`requireText`, `hasText` and `formatTextTemplate` report and format application text;
`needText` and `findText` read it from the component and from the provider;
`getFragmentHref`, `getFragmentId` and `bindFragmentLink` serve in-page links (both below);
`observeFieldFocus` and `bindGroupLabel` serve the focus of DateFields and IdentifierField.
The last section of `packages/core/API.md` lists them by purpose. A new helper starts here,
and moves to the public entry when a document tells an application to use it.
DOM utilities may be invoked by adapters but may not render into framework trees.

## Text and localisation

The packages are agnostic to localisation. They offer layout direction and one
place for the texts, the language of values and the calendar that the application
supplies (see Common texts, language and calendar), and nothing else in that area:
no language registry, no translations and no default strings.

- Every user-visible string and every accessible-name string is content that the
  application supplies: children, a slot, projected content or authored markup
  for a component's primary content, and a named input for text the component
  places itself (accessible names, labels of internal controls, headings it
  renders, live-region and validation messages, templated text).
- A named input has the same name and shape as a React prop, a Vue prop, an
  Angular input and a vanilla controller option. Strings are `<thing>Label` or
  `<thing>Message`; templated text is a function `get<Thing>Label(...)` or
  `get<Thing>Message(...)` with one signature in every adapter, returning the
  whole string, or a string with the names of its values in braces
  (`getPageLabel="Page {page}"`), so that a translation file can hold it. Forms of
  plural stay with the function. Adapters never join texts with words or
  language-specific punctuation.
- Vanilla uses authored markup as written; otherwise the controller option of the
  same name; otherwise `data-hw-<name>` on the controller root (for a function
  input, a template such as `data-hw-page-label="… {page}"`, filled by
  `formatTextTemplate`); otherwise the text of the nearest `enhance`. The option wins
  over the attribute. An authored name of
  a root or landmark (`aria-label`, `aria-labelledby`) is never replaced. In three
  controllers an option that is passed explicitly replaces the authored name of
  an inner control: SearchField `clearLabel`, PasswordField `showLabel` and
  PortalHeader `brandLabel`; without the option the authored `aria-label` or text
  of that control is its name. The messages of ResultsView belong to its status: an
  option, an attribute or `setStatus` replaces the authored text of that status.
- Text needed in every use is required: a required prop in React types,
  `@Input({ required: true })` in Angular, `required: true` in Vue. Text needed
  only when a prop, slot, handler or attribute switches a feature on is required
  under that condition. Text whose need depends on runtime data (an empty list,
  overflow, a failed validation) is required always. Optional text has no default.
  A name in `HawiyahCommonTexts`, `locale` and `calendar` are the exception: the
  provider can give them, so no type requires them at the component and the
  development warning takes over.
- A root or field name (`label`) is satisfied by an `aria-label`, an
  `aria-labelledby` or a parent Field label in every adapter (see Accessible
  names). React types this as a union; Vue declares such a name without
  `required: true` and checks it at render; Angular declares `label` as an
  optional input and checks it at render, because the host forwards the two
  attributes (see Angular hosts); vanilla uses authored markup.
- An optional action (dismiss, mark as read, preferences, remove or retry a file) is rendered only while
  the application has bound its handler, and its text is required under that
  condition. An optional status whose text is a function (FileDropzone
  `getSelectedMessage`) is rendered only when the function is supplied.
- A component reads every text through the function of its adapter, where the text
  would be rendered: `text()` of `shared` in React and Vue, `HwTexts` in Angular,
  `text()` and `requireText()` of `dom.ts` in vanilla. All of them call `needText`
  from `@hawiyah/core/internal`. It warns once per component and input
  in development and does nothing in production builds; it is safe during server
  rendering. The warning names the component as its adapter exposes it: the
  component name in vanilla, React and Vue (`Hawiyah: FileDropzone requires
  "label"`) and the selector in Angular (`Hawiyah: hw-file-dropzone requires
  "label"`). It also names the provider where that could give the text.
- When a missing text is reported depends on the adapter and is not part of the
  contract: React reports every required text of a component when it renders;
  vanilla reports most texts when the controller is created and some when they
  are first needed (the toggle labels of a TreeView); Vue and Angular report a
  text when it is first needed (a results message after the reader filters, the
  collapse label once a branch is expanded). In each adapter a warning is issued
  once per component and input, and never in a production build.
- When required text is missing the component renders nothing in its place and
  omits the attribute. It does not invent a name, reuse another input or hide the
  control. A constraint with a missing validation message still blocks submission
  through a single-space custom validity; `aria-invalid` is what it would be with
  the message present and never depends on the text.
- No adapter writes punctuation or words between two texts or between text and
  data. One space may separate two inline runs: the screen-reader-only external
  link text is `<span class="hw-sr-only"> text</span>` with the space inside, and
  a data value follows its label as label, space, `<bdi>value</bdi>`.
- A component made of another one (the calendar in a DatePicker, the drawer in a
  NavigationDrawer) looks its texts up and reports them under the name that the
  application wrote. A component that passes a text to an inner component reports a
  missing one under its own name first; the inner component may report it once more.
- Direction is read from `dir` and never from `lang`. No component sets `dir`
  unless the application supplies it. No adapter reads `lang`, the document
  language or a locale to choose a string, a default or a behaviour.
- `locale` is a formatting argument only: a BCP 47 tag (or a priority list of
  tags) handed to Intl. Formatting adds no words of its own.
- There is no default locale. Core `formatNumber`, `formatDate`, `sortRows`,
  `getCalendarMonth` and `formatCalendarDate` take a required locale; none falls
  back to a built-in locale or to the locale of the host. A missing locale of a
  helper is a type error and throws a `TypeError` ("Hawiyah: <helper> requires a
  locale from the application.") at run time. The `formatDate` defaults for calendar
  (`gregory`) and time zone (`Asia/Riyadh`) are not locale choices and remain.
- No adapter chooses a locale, and nothing under `packages/*/src` calls `Intl` or
  `toLocaleString` without a locale that came from the application. A component
  that formats a number or a date, or sorts text, takes a `locale` input with the
  same name in every adapter (vanilla: the `locale` option or `data-hw-locale` on
  the controller root; the provider can fill it everywhere), or a formatter function
  from the application. Calendar
  and DatePicker, which print month names, weekday names and the era from Intl,
  and DataTable, which collates text, require it. A component that only shows
  a value prints what the application's function returns (Slider and RangeSlider
  `formatValue`, RangeSlider `getRangeLabel(lower, upper)`) or the value as
  given, and writes no separator between two values. The one exception is a figure
  that is hidden from assistive technology and stands beside a text that says the
  same: the ring of StepProgress and the score of RatingDisplay, such as `2/5`.
- A missing locale of a component is treated like a missing text that the provider
  can give: no type error, and in every adapter a warning in development before a
  helper would be called. The component then renders
  nothing that Intl would have produced (no month grid, no formatted value, rows
  in their source order) and does not throw.
- Thrown errors and console warnings are developer diagnostics in English. They
  never reach the document.

### Common texts, language and calendar

An application writes what is the same in every component once, as
`HawiyahSettings` of `@hawiyah/core`: `texts` (`HawiyahTexts`), `locale` and
`calendar`. The provider is `<HawiyahProvider>` in React, `createHawiyah(settings)`
for the application and `<HawiyahProvider>` for a part of the page in Vue,
`provideHawiyah(settings)` in Angular and `enhance(root, settings)` in vanilla.

- The order is the input at the component, the text for the component
  (`components: { Dialog: { closeLabel } }`), the common text. An empty string counts
  as not given. A component has the name that React and Vue export, in every adapter.
- `HawiyahCommonTexts` holds the names whose text means the same everywhere. `label`,
  `title`, `emptyMessage`, `navigationLabel` and every other name whose meaning depends
  on the component are not in it and are never taken from the provider.
- The provider fills texts and never adds a part. A text that switches a part on, such
  as `getSelectedMessage`, is read from the component alone (`ownText`, `HwTexts.own`);
  an optional text that the provider may fill is read without a warning (`sharedText`,
  `HwTexts.shared`).
- A function of the provider receives plain values in the order that the documentation
  of the name gives, the same values that a string names in braces: `{label}` of a tree
  node, not the node. A function at a component keeps its own arguments. A name that a
  text does not have stays as written and is reported once in development.
- A provider inside another replaces each value it is given as a whole; texts are not
  merged name by name, so a part of the page in another language never shows a word of
  the first.
- A change of the values updates everything that is shown, an open dialog included, and
  keeps the focus: another calendar shows the month of the day that has it. A calendar
  that the reader chose stays. Another language is no change of a value: no control
  reports one, and a form of Angular hears nothing of it.
- The values belong to the tree: a React context, a Vue injection, an Angular injector,
  the root of `enhance`. Nothing is kept in a module, so two requests on a server never
  share a value.
- The provider writes nothing into the document: `lang` and `dir` stay with the
  application. Theme and density of a part of the page are `data-hw-theme` and
  `data-hw-density`; other common inputs belong in a component of the application.

## Accessible names

Every control, group and landmark takes its accessible name from the first of
these that is present: an `aria-label` from the application, an
`aria-labelledby` from the application, the label of the surrounding Field, the
component's own `label`. The order is the same in the four adapters.

- `label` is required only when none of the others is present. A missing name
  is reported once through `requireText` under the component's own name; the
  component then renders no empty label, legend or attribute.
- The attribute lands on the element that carries the role: the native control,
  the fieldset of a group, the landmark, the panel of a popover, the tab list.
  Where that element is not the root (Popover, Menu, Tabs), React and Vue move
  the two attributes from the root to it; every other attribute stays on the root.
- Rich content never replaces a name. A string field (`label`, `title`) remains
  what type-ahead, accessible names and development warnings read.

## Angular hosts

An Angular component is one of two kinds.

- The host is the root. Where the root needs no particular native element, the
  host element carries the `hw-` class and the state attributes, and `class`,
  `id`, `style`, `aria-*` and `data-*` written on it are on the styled element.
  Where the root must be a native element the application can write (`a`,
  `button`, `nav`), the component is an attribute selector on that element
  (`a[hwLink]`, `button[hwButton]`, `nav[hwSideNavigation]`). Such a host writes
  an attribute the application may also write (`aria-label` from `label`, a
  role) only while it has a value and puts the application's value back
  afterwards; it never removes one.
- The host is a wrapper around a native root the component renders (an input in
  a field, a fieldset, a dialog, a table, a progress element). Exactly four
  attributes are forwarded from the host to that element, as inputs under their
  own names: `aria-label`, `aria-labelledby`, `aria-describedby` and, on form
  controls, `aria-invalid`. They are written statically or bound as
  `[aria-label]="expression"`; the host itself keeps none of them. A binding of
  the form `[attr.aria-label]` on a wrapper host is not supported.
- Nothing else is forwarded from a wrapper. `id` stays on the host and the
  inner control takes `controlId`, so no id is duplicated; `class` and `style`
  stay on the host. Documented `data-variant`, `data-size` and `data-tone`
  values are inputs (`variant`, `size`, `tone`).
- A wrapper host is a box through zero-specificity rules in the stylesheet
  (`layout.css`): a block box by default, `display: contents` for
  `hw-toggle-group` and `hw-content-navigation`, an inline block for
  `hw-popover` and `hw-menu`. The rules leave a host with `hidden` to the browser.
- A named region that Angular must always render (a dialog or card footer, the
  icon of an empty state, the trend of a stat) is hidden by the stylesheet while
  it is empty.

## Native form reset

A native reset is a value change made by the form. After a `reset` event that
no listener prevented, every Hawiyah control holds its reset target, shows it
and submits it in `FormData`, and has reported it once through its ordinary
value notification if and only if its value changed (arrays are compared by
content). The three always agree afterwards, also when the application
controls the value and ignores the notification: the control then shows and
submits the application's value again.

- Reset target. React and Vue: `defaultValue` (or the matching default prop),
  else the component's documented empty value. Angular: Angular Forms owns the
  value when it is attached and the component changes nothing by itself;
  otherwise the target is the value the component held after its first inputs.
  Vanilla: the values authored in the markup when the controller was created.
- Read-only and disabled controls are reset like editable ones.
- Secondary state returns to its initial state at the same moment, with a
  notification only where it changed: popups close, a calendar shows its first
  month (the given one, else that of the value, else that of today) unless the
  month is controlled, a query or draft is cleared, PasswordField returns to
  hidden, file lists are emptied, custom validity is recomputed and an
  `aria-invalid` set by a failed submission is removed.
- Timing. The state is settled one microtask after a reset started from script
  (`form.reset()`), and before the next paint after a reset the reader
  activates, because the browser resets the controls only after that event has
  been dispatched. Core `observeFormReset` is the one listener; it follows the
  `form` attribute.
- React TextField, Textarea, Select, Checkbox, Radio and Switch are native
  pass-through controls: uncontrolled, they return to `defaultValue` without
  `onChange`; controlled, they keep and show the application's value.

## Validation state and messages

`aria-invalid="true"` is on the native control (on the fieldset of a group)
exactly when one of these holds, and the attribute is absent otherwise.
DateFields marks the input to correct for reasons 3 and 4, and its fieldset for
reasons 1 and 2, which name no input:

1. the application passes a non-empty `error`;
2. the application passes an explicit `aria-invalid`;
3. a submission failed on this control: its `invalid` event fired, and the
   state lasts until the control is valid again after a value change, or until
   the form resets;
4. the reader committed a non-empty value that violates a constraint the
   component checks itself (DatePicker: malformed, out of range, unsupported or
   unavailable; DateFields: incomplete, no such date, out of range or
   unsupported; IdentifierField: not the format; PinInput: an incomplete code;
   FileDropzone: a rejected file).

An `error`, a failed submission and a violation win over an explicit
`aria-invalid` of `false`.

Reason 3 holds for every form control, whether or not the component checks a
constraint itself: a native constraint and a custom validity the application sets
count alike, the value can become valid through the reader or through the
application, and a group ends with its last invalid control. A text field that the
markup of a vanilla RadioGroup or CheckboxGroup also holds counts for itself, not
for the group. Core `observeFailedSubmission` is the shared observer.

A rule the component checks itself blocks the submission through the custom
validity of its input. While the rule is broken, its message stands in place of
one the application has set. When the rule holds again, the component withdraws
its own message only (`setOwnValidity` of `@hawiyah/core/internal`).

It is never set because a required control is still empty before a submission,
and never because a message text is missing. The `invalid` event is not
prevented, so the browser's own report remains.

- Order inside a field: label or legend, control, hint, error. The hint is
  `<p class="hw-hint" id="{controlId}-hint">` and the error
  `<p class="hw-error" id="{controlId}-error">` in every adapter. The control's
  `aria-describedby` lists the application's ids, the Field's ids, the hint id
  and the error id, in that order and without duplicates.
- There is at most one `.hw-error` per control. The application's `error` is
  static text without a role. A message the component produces after the
  reader acted (from a `...Message` input or `getRejectedMessage`) is rendered
  in the same element with `role="alert"`, only while it applies. The
  application's `error` wins when both exist.
- Status that is not an error is never in `.hw-error`: it is a
  `role="status"` element that exists, empty, from the first render.
- A required ToggleGroup needs at least one option. Radios carry `required`
  themselves; toggle buttons take no part in constraint validation, so a
  `multiple` group renders one unnamed checkbox, hidden visually and from
  assistive technology, that blocks the submission, hands the focus to the first
  option and carries `requiredMessage`, which is required under that condition.
- A required CheckboxGroup needs at least one option. No checkbox carries `required`:
  the first enabled one carries `requiredMessage` as its custom validity while none is
  checked.
- A required control with a visible label shows one marker,
  `<span class="hw-required-marker" aria-hidden="true"> *</span>`, as the last
  child of its `label.hw-label` or `legend.hw-label`. The marker is never the
  only carrier of the requirement.
- A missing value is reported in one of two ways. Where one native control or
  one group of radios holds the whole value (TextField, Select, DatePicker,
  PinInput, IdentifierField), `required` is the native constraint and the
  browser words the message. Where none does (Combobox, MultiSelect, TagInput,
  CheckboxGroup, ToggleGroup with `multiple`, DateFields), the message is
  `requiredMessage`, which is required under that condition.

## Field size and variant

TextField, Textarea, Select and the fields built on them (PasswordField,
NumberField, SearchField, Combobox, DatePicker, IdentifierField, DateFields) take `size` (`sm`, `md`, `lg`;
default `md`) and `variant` (`outline`, `filled`; default `outline`) in React, Vue
and Angular. The control always renders them as `data-size` and `data-variant`,
the defaults included, as Button does; a button inside the field (the step
buttons, the password toggle, the search submit) follows the size. The native
`size` attribute, a width in characters, is not offered. Vanilla markup writes
the two attributes.

DateFields renders them on its fieldset and on each of its three inputs, whose labels
take the small text of `sm`. `createDateFields` gives the two of an authored fieldset to the
inputs that state none of their own.

The optional regions of InputGroup are `start` and `end` in every adapter, and an
addon element exists only while its region has content.

## Heading levels

A component that prints a heading takes `headingLevel`, 1 to 6, in React, Vue and
Angular. Authored vanilla markup holds its own headings; Calendar and DatePicker,
whose controllers write the name of the month, and ErrorSummary without an authored
heading take the option or `data-hw-heading-level`.

- The default is 1 for PageHeader, MobileTopBar and ConfirmationPanel; 2 for Dialog, Drawer, ConfirmDialog,
  NavigationDrawer, DatePicker (the title of its dialog), ContentNavigation, ErrorSummary,
  PortalHeader (the groups of a branch), PortalFooter, SiteVerification,
  CookieConsent, NotificationList, ResultsView and ServiceDetails; 3 for EmptyState, Timeline,
  ServiceCard, SummaryCard, Calendar (the month) and the slide titles of the Angular Carousel.
- A heading under another one of the same component is one level below it: the
  items of NotificationList, the requirements of ServiceDetails, the month of
  DatePicker, the empty message of ResultsView. No level passes 6.
- Core `normalizeHeadingLevel` settles the level in every adapter. The stylesheet
  gives the heading of a component one look at all six levels, so the level
  follows the outline of the page and never the design.

## Item content

A list component takes data. Where an application displays more than the fields of
an item, it writes one slot or template for all items, which receives the item and
its index; there is no slot for one id or value.

- Vue: `#item="{ item, index }"` on DescriptionList, Timeline,
  NotificationList and SummaryList; `#tab` and `#panel` with the same two values on Tabs.
- Angular: the input `itemTemplate`, whose context is `$implicit` (the item) and
  `index`, on the same four. The tabs are `hw-tab` elements with projected panels.
- React: the fields of an item (`title`, `description`, `content`, `label`) are nodes,
  so an item carries its own content.
- In DescriptionList the content stands in place of the description, in SummaryList in
  place of the value of every item that has one; in Timeline
  and NotificationList it follows the fields of the item and comes before its
  buttons. The component keeps the list, the item element, its state and its key.
- A table has one slot per column instead: `cell-<key>` in Vue, `cell` of the
  column in React and Angular.

## Controlled and observable state

Every piece of state other than the value (`open`, `visible`, `expanded`,
`query`, `page`, `pageSize`, `index`, `month`, `calendar`, `current`, `sort`, `sortKey`,
`sortDirection`) has one name in the four adapters
and three members derived from it.

- React: `<state>`, `default<State>`, `on<State>Change(value)`; controlled when
  `<state>` is not `undefined`.
- Vue: prop `<state>`, prop `default<State>`, event `update:<state>`, so
  `v-model:<state>` applies.
- Angular: input `<state>` and output `<state>Change`, so `[(<state>)]` applies.
  There is no `default<State>` input: a value written once is the initial value.
- Vanilla: option `on<State>Change(value)`, the event `hw:change` on the
  controller root with `detail.<state>`, and a controller member to read or set it.
- State that is only observable has the notification member alone, under the
  same name (`onQueryChange`, `update:query`, `(queryChange)`): `query` of
  Combobox and `current` of ContentNavigation.
- A state that several items share is one array on the component, not a flag on
  each item: `expanded` of Accordion and TreeView holds the values of the open
  items. `open` on an accordion item is its initial state, read only while
  neither `expanded` nor `defaultExpanded` is given and no item has been opened
  or closed. Opening an item of an `exclusive` accordion is one change: it
  reports once, with the one open item.
- A calendar system that no control of the component can change is a plain input:
  `calendar` is a state of DatePicker, whose switch `calendarSwitchable` (default
  true) shows, and an input of Calendar.
- The value keeps its own names: `value`, `defaultValue`, `onValueChange`
  (React); `modelValue`, `defaultValue`, `update:modelValue` (Vue); `value`,
  `valueChange` and ControlValueAccessor (Angular). The empty value of NumberField
  is `null` in every adapter; text that is not a number yet stays in the input and
  counts as `null`. `setValue` of a vanilla controller writes the value without a
  notification, as a bound value does in the framework adapters.
- The files of FileUpload and FileDropzone are the state `files`: `onFilesChange(files)`
  in React and vanilla (`detail.files`), `update:files` in Vue. A rejected batch is
  the action `reject` with the rejected files as its whole payload (`onReject(files)`,
  `@reject`, `(rejected)`, `detail.reject`). One exception: Angular keeps `value`,
  `valueChange` and ControlValueAccessor for the files, because they are its value
  in Angular Forms.
- A notification fires once per change with the new value, after the state
  changed, and not when the application changes a controlled prop. Controlled
  and uncontrolled state render the same DOM on the server.
- Only React and Vue have a controlled-only mode, in which the component shows
  the bound value until the application changes it. Angular and vanilla have
  none: the component applies the reader's change and reports it. An Angular
  application that must veto a change writes the previous value back in
  `(<state>Change)`, or binds `[(<state>)]` and corrects its own field.
- A second change before the first is rendered builds on the first, also when
  the state is bound: two branches of a TreeView that open in one task are both
  open.
- The framework adapters stay silent when the application changes the bound
  state. A method that the application calls reports the change like an
  interaction does, in every adapter that has one: `show`, `close`, `setOpen` and
  `toggle` of a vanilla controller, the `show` and `close` that Vue exposes, and
  those of the Angular components. It reports once and at once, and a call that
  changes nothing reports nothing. React has no such methods: the ref of Dialog is
  the native dialog, whose `close()` reports with the native `close` event.
- In React, Vue and Angular `disabled` closes an open Popover or Menu, and one
  that the application opens while it is disabled stays closed. Both report
  `false` once. In vanilla the native `disabled` of the trigger is the state:
  `show()` does nothing then.
- An action is not state and is named by its verb with the same payload in
  every adapter (Menu `action`, CookieConsent `consent`, Feedback `feedback`,
  PinInput `complete`, which reports the code once when the reader has entered its
  last digit, after the value change).
  It has one channel on the component; an item carries data, not a callback.
- Nothing is stored. A component reports a choice, and the application keeps it
  (CookieConsent).

## Angular outputs

The name of an output follows one of three rules. None is the name of a native
event: a listener for `(close)` or `(search)` would also hear the event of an
element inside the component. `packages/angular/test/outputs.test.ts` compares the
tables with the package.

State is `<state>Change`, so `[(<state>)]` applies wherever the state is an input
too. `queryChange` and the `currentChange` of ContentNavigation report state that
is only observable.

| Output | Components | Value |
| --- | --- | --- |
| `valueChange` | the value controls, `hw-tabs`, `hw-feedback` | the value |
| `openChange` | `hw-dialog`, `hw-drawer`, `hw-navigation-drawer`, `hw-confirm-dialog`, `dialog[hwDialogRoot]`, `dialog[hwDrawerRoot]`, `hw-popover`, `hw-menu`, `hw-collapsible`, `hw-combobox`, `hw-filter-panel`, `hw-filter-group`, `hw-portal-header`, `hw-cookie-consent`, `hw-site-verification` | `boolean` |
| `visibleChange` | `hw-password-field` | `boolean` |
| `queryChange` | `hw-combobox` | the text of the filter |
| `currentChange` | `hw-content-navigation` | the id of the section |
| `indexChange` | `hw-carousel` | the index of the slide |
| `expandedChange` | `hw-accordion`, `hw-tree-view` | the values of the open items; the ids of the open branches |
| `sortKeyChange` | `hw-data-table` | the key of the column |
| `sortDirectionChange` | `hw-data-table` | `'ascending'` or `'descending'` |
| `sortChange` | `hw-results-view` | the `value` of the sort option |
| `pageChange` | `hw-pagination` | the page number |
| `pageSizeChange` | `hw-results-view` | the number of results on a page |
| `monthChange` | `hw-calendar` | an ISO date inside the month |
| `calendarChange` | `hw-date-picker` | the `CalendarSystem` |
| `hwAccordionOpenChange` | `details[hwAccordionOpen]` | `boolean` |

Something that happened in the component is a past participle.

| Output | Components | Value |
| --- | --- | --- |
| `focused` | the value controls | the `FocusEvent` |
| `blurred` | the value controls | the `FocusEvent` |
| `activated` | `hw-icon-button` | the `MouseEvent` of the button |
| `applied` | `hw-filter-panel` | the `FormData` of the submitted form |
| `cleared` | `hw-filter-panel` | nothing |
| `searched` | `hw-search-field` | the submitted text, without outer spaces |
| `completed` | `hw-pin-input` | the code |
| `rejected` | `hw-file-dropzone` | the rejected files |
| `removed` | `hw-chip`, `hw-applied-filters`, `hw-file-upload-list` | nothing; the id of the filter or file |
| `retried` | `hw-results-view`, `hw-file-upload-list` | nothing; the id of the file |
| `dismissed` | `hw-alert`, `hw-toast-region`, `hw-notification-list` | nothing; the id of the message or notification |
| `markedRead` | `hw-notification-list` | the id of the notification |
| `preferencesRequested` | `hw-cookie-consent` | nothing |
| `confirmed` | `hw-confirm-dialog` | the `FormData` of its content, empty without any |
| `openChangeCompleted` | `hw-dialog`, `hw-drawer`, `hw-navigation-drawer`, `hw-confirm-dialog`, `dialog[hwDialogRoot]`, `dialog[hwDrawerRoot]`, `hw-popover` | the state that was reached when the movement had ended |
| `closed` | `hw-dialog`, `hw-drawer`, `dialog[hwDialogRoot]`, `dialog[hwDrawerRoot]` | the `returnValue` of this closing: empty unless `close(value)` or a `form[method=dialog]` gave one |

An action with a name of its own has the same noun in every adapter.

| Output | Components | Value |
| --- | --- | --- |
| `action` | `hw-menu`, `hw-summary-list` | the `value` of the item; the `SummaryListActionEvent` |
| `consent` | `hw-cookie-consent` | the `ConsentChoice` |
| `feedback` | `hw-feedback` | the `FeedbackValue` |
| `copyResult` | `hw-copy-button` | the `CopyResult` |
| `closeRequest` | `hw-dialog`, `hw-drawer`, `hw-navigation-drawer`, `dialog[hwDialogRoot]`, `dialog[hwDrawerRoot]` | the `CloseRequest` |

The optional actions of "Text and localisation" are rendered only while their
output is bound: `cleared`, `removed`, `retried`, `dismissed`, `markedRead`,
`preferencesRequested` and the `action` of SummaryList.

## Triggers and panels

Popover and Menu take the application's own element as their trigger: React
through `trigger`, Vue through the slot `#trigger="{ attrs, open }"`, whose
element binds `attrs`, Angular through `button[hwPopoverTrigger]` or
`button[hwMenuTrigger]` projected into the component, vanilla through
`[data-hw-trigger]`. The component keeps `aria-expanded`, `aria-controls`,
`aria-haspopup` (Menu) and its own `disabled` on that element, adds the listeners
and returns focus to it. A click focuses the trigger, also in Safari, which does
not focus a clicked button, so that Escape and Tab start there. Vue and Angular
render a packaged button only without one, and only then is `triggerLabel`
required.

Dialog, Drawer, NavigationDrawer and the roots for the parts take it in the same
places: React through `trigger`, Vue through the same slot, Angular through
`button[hwDialogTrigger]` with the dialog as its value, anywhere in the template,
vanilla through `[data-hw-dialog-open="<id>"]` anywhere in the document. The
adapter writes `aria-haspopup="dialog"` on it; in vanilla the markup does. No
adapter writes `aria-expanded`: a modal dialog hides its trigger while it is open,
so `open` of the Vue slot is the state and nothing more.

`align` (`start`, the default, or `end`; `data-align` on the root) is the edge of
the trigger that the panel lines up with, in the direction of the text. An open
panel stays inside the viewport from 320 px: it is never wider than the viewport,
and core `keepPanelInView` shifts it back inside on opening and on resize. The
helper runs in the browser only and uses no dependency.

## Dialogs

Dialog and Drawer are packaged from parts that an application can also put together
itself: `DialogRoot` or `DrawerRoot`, which is the native dialog with all of the
behaviour, and inside it `DialogHeader`, `DialogTitle`, `DialogDescription`,
`DialogBody`, `DialogFooter` and `DialogClose`. In Angular they are attributes on the
elements of the application: `dialog[hwDialogRoot]`, `dialog[hwDrawerRoot]`,
`hwDialogHeader` and so on. Vanilla works on the authored markup. The parts are for
what the packaged dialog cannot hold, such as a form around the body and the footer.
Title and description name and describe the dialog for as long as they are there.

A change of the state has one order in every adapter: the request, the state with its
report, the focus, then the movement and its report. Nothing waits for a movement.

- `closeRequest` (`onCloseRequest` in React and vanilla, `detail.closeRequest`) comes
  before Escape, a press beside the dialog, a close button of the library or a swipe
  closes it, with `{reason, event, preventDefault()}`; `reason` is `escape`, `backdrop`,
  `close-button` or `swipe`. `preventDefault()` leaves everything as it is. In vanilla the
  `hw:change` event of this detail alone is cancelable, and preventing it is the same.
- The request is not raised when the application closes the dialog itself: by its
  state, with `close` of the content or the controller, or with a form of
  `method="dialog"`. A way out that is off raises none either.
- One key raises one request, also after a refused one. The Back gesture of Android
  and Escape while the focus is on the page can come from a browser that does not let
  them be refused a second time; the dialog then closes and reports it, so a draft that
  must not be lost is kept.
- `closeOnEscape`, `closeOnBackdrop` and `showCloseButton` are on by default. A dialog
  with all three off needs an action that closes it, and the first focus belongs there.
- A finger or a pen pushes a drawer over the edge at which it stands, and a sheet and a
  drawer at the lower edge down by the header, because the body scrolls that way. A dialog
  in the middle and one that fills a narrow window have no swipe. `closeOnBackdrop`
  switches it off together with the press beside the dialog: neither aims at a button.
  Fields, sliders, selected text and what scrolls sideways keep the movement for
  themselves, and so does an area with `data-hw-no-swipe`, such as a map.
- `openChangeComplete` (`(openChangeCompleted)` in Angular) reports the state that was
  reached when the movement has ended, and at once where nothing moves. Popover has it too.
- `mount` (`all`, the default, `visited` or `active`) says when the content of a dialog, a
  drawer or a popover is rendered: from the start, with the first opening, after which it
  stays, or only while it is open. The element that opens, its title and its description
  are always there, so `aria-controls` finds its target.
  `active` takes the content away when the movement of closing has ended. In Angular it
  works on `<ng-template hwDialogContent>`, `hwDrawerContent` and `hwPopoverContent`; in
  vanilla the markup, and so the content, belongs to the application.
- While a dialog is open the page behind it does not scroll, and one backdrop darkens
  it, however many dialogs are open.
- A dialog inside another one closes with it, also when the application closes the outer
  one alone, and reports it: the answer of a question in a form may simply close the form.
  With an open state inside a closed dialog it waits and opens with that one, because
  nobody would see it there and the page would stand still. A dialog that has to show alone
  stands beside the other one.
- The look is a set of attributes on the native dialog, so a server writes the same page:
  `size` (`sm`, `md`, `lg`, `full`), `placement` (`center`, `top`), `narrowLayout`
  (`center`, or `side` for a drawer, `sheet`, `full`) for a window below 40rem, `tone` with
  its icon in the header (`icon` on the packaged dialog and on `DialogHeader`; `false`
  leaves it out), and `surface` (`default`, `muted`) for a drawer. An input that is not
  given writes no attribute. `--hw-dialog-inline-size` and `--hw-drawer-inline-size` set a
  width of the application's own, `--hw-dialog-block-offset` the distance of `top`.
- Header and footer stay in view and the body scrolls between them, also with one element
  such as a form around body and footer. A low window and a dialog without `hw-dialog-body`
  scroll as a whole. The body is a stop for the keyboard only while it scrolls and holds no
  control. It cuts off what is placed inside it: a list or a panel that has to reach over
  its edge opens in the top layer.

`ConfirmDialog` asks before something that cannot be taken back, or lets the reader take
note of a message: a `role="alertdialog"` with `title`, `description`, `confirmLabel` and
an optional `cancelLabel`. Its rules differ from those of a dialog on purpose.

- It has no close button and no `closeRequest`, and a press beside it does nothing. Escape
  and the cancel button close it, and neither confirms.
- The first focus goes to the confirm button, with `tone="danger"` to the cancel button.
- `confirm` (`onConfirm` in React and vanilla, `(confirmed)` in Angular, `detail.confirm`)
  carries a `FormData`. The dialog stays open until the application closes it, so an
  action that fails can say so in place.
- Fields in its content make it a form: the browser checks them, and Enter confirms.
  Without content there is no form, so nothing is sent by accident. A form inside another
  one is not HTML, so a ConfirmDialog with fields stands outside of every form.
- `loading` with `loadingMessage` is the state of an action at work: the confirm button
  keeps its place, its name and the focus, the fields can be read and not changed, and
  nothing closes the dialog.
- `confirm(options)` asks from code and resolves to `true` or `false`; it never rejects.
  React and Vue have `useConfirm()`, Angular the method of the component, vanilla the
  method of the controller. Cancel, Escape, a component that goes away, a second question
  and a server all answer `false`.

## Unavailable controls and focus

A control's own activation never drops keyboard focus to the document body.

- A control that stays in the DOM but becomes unavailable through its own
  activation (the previous or next arrow of Carousel and Pagination at a bound,
  a step button of NumberField at `min` or `max`)
  carries `aria-disabled="true"`, stays focusable with a visible focus
  indicator, keeps its name and ignores activation. The `disabled` attribute
  remains for unavailability the reader did not cause on that control.
- A control that its own activation removes (the remove button of a chip or a
  tag, the dismiss button of a notification, the remove button of a file) hands
  focus to the same control of the next item, else of the previous item, else to
  the component's primary control or its focusable container (core
  `prepareRemovalFocus`), also when the application removes the item later: after
  a server has answered, or after a dialog has asked for confirmation, in which
  case focus moves once that dialog has closed. A component
  that is itself removed by the application (Alert, CookieConsent) moves no
  focus; the application places it.
- A popup that closes returns focus to its trigger only when focus was inside
  it, whoever closed it: a key, a control of its content, a method or the bound
  state. A press outside, Tab and focus that moves to an element outside a
  non-modal popup close it without moving focus. `close(true)` and
  `close(false)` of the vanilla controllers and the Angular components decide it
  for one call.
- A Menu that opens focuses its first enabled item, or the last one after
  ArrowUp, whoever opened it. One that is open on the first render leaves focus
  where it is.
- Read-only is not disabled: a read-only control keeps its place in the tab
  order, its name and its value in `FormData`, and cannot be changed by
  pointer, keyboard, paste or drop.
- The first focus of a dialog goes to `initialFocus`: `'title'`, an element, or a
  function that returns one (React also takes a ref, Angular an `ElementRef`, the
  markup of vanilla `data-hw-initial-focus` with `title` or a selector). Without it
  the browser decides: the control with `autofocus` in the content (`autoFocus` in
  React), else the first control, which is the close button.
- After closing, the focus goes to `finalFocus`, which takes the same values except
  `'title'`, and without it to the control that opened the dialog, also when the
  application opened it from a click and Safari had not focused the button. When that
  control has gone with what the dialog was about, a warning in development asks for
  `finalFocus`: the next row, or the heading of the list.

## Refs and focus

A component with a control has `focus(options?: FocusOptions)`, which moves the
focus to that control. Every other component gives its root element.

- React: `ref` is a native element: the control of a button, a link or a field (the
  text field of DatePicker), the `dialog` of a dialog or a drawer, and the root of
  everything else. Where the root is not the control, its `focus()` is the one of
  the component. ConfirmationPanel has a handle with `focus()` and the root as
  `element`.
- Vue: a template ref has `element`, which is what `ref` is in React, and `focus()`.
- Angular: the class has `focus()`. Every component and directive has `exportAs`, the
  name of its selector in camel case, so `#city="hwCombobox"` reads it in a template.
- Vanilla: the controller has `focus()` where its root is not the control.

Where it goes:

- a group: the checked radio, else the first enabled control; the filter input of
  MultiSelect, the day of DateFields, the first answer of Feedback;
- Calendar, TreeView and Tabs: the day, row or tab in the tab order;
- Popover and Menu: the trigger; Collapsible and FilterGroup: the summary;
- PageHeader, ResultsView and ConfirmationPanel: the title, which is no tab stop;
  ErrorSummary: the summary itself.

What holds for all of them:

- On a disabled control `focus()` does nothing. A control that is read-only, or that
  carries `aria-disabled` and stays in the tab order, takes the focus.
- `focus()` never opens a list. Combobox and SearchField open when the reader reaches
  the input with Tab or a click, not when a script moves the focus there: the
  application, a form library or a link of an ErrorSummary. The state `open`
  opens the list of Combobox (`show()` in Vue and vanilla).
- The library moves the focus itself only in the cases that this contract names: a
  removal, a dialog or a popup that closes, an error summary, an in-page link.
- Core has the parts in `@hawiyah/core/internal`: `getGroupControl`, `focusContent`,
  `replaceFocus` and `observeScriptFocus`.
- The focus test of each adapter (`react.focus.test.tsx`, `focus.test.ts`) names every
  component: a new one gets a row with its control, or a place in the list of those
  that have none.

## In-page links

Packaged in-page links (the AppShell, PortalHeader and PortalLayout skip links,
ContentNavigation links and the links of ErrorSummary) are rendered as a bare `#id` on the server and on
the first client render. In the browser the adapter binds each link with
`bindFragmentLink`: from the reader's first interaction the href resolves to the
current document under any `<base href>`, including after client-side route
changes, so modified clicks, "open in new tab" and "copy link" stay on the page.
A plain activation is handled in the page: the target is scrolled into view and
receives focus. The URL fragment is not written unless the application asks for
it (`updateHash` on ContentNavigation), so hash-routed applications keep their
route. A skip link is rendered only when its target id is known. Adapters do not
read the location during server rendering.

## Routed links

Packaged links (Breadcrumb, NavigationDrawer, SideNavigation, SecondaryNav,
PortalHeader, PortalFooter, Card, ServiceCard, SummaryList, Link) are plain `a[href]` anchors
in every adapter and stay so: pages work without script, and "open in new tab"
and "copy link" keep working. No adapter depends on a router. An application with
a client-side router calls core `bindLinkNavigation(root, {navigate, base?})`
once, in the browser. It adds one delegated click listener to the root the
application names, renders nothing and changes no node, which is why a core DOM
utility may run over framework-owned trees here. It hands over a plain primary
activation of a same-origin link inside the base path and leaves everything else
to the browser: a prevented click, a modifier key or another button, `download`,
a `target` other than `_self`, `rel="external"`, aria-disabled or inert links,
and links to the current document that only add a fragment, which stay with
`bindFragmentLink`. `navigate` receives `{url, path, link, event}`; `path` is
relative to the base path and starts with `/`. Returning `false` leaves the click
to the browser. A handled click has its default prevented, so a component that
closes on a link activation "unless it was prevented" (NavigationDrawer) uses
`!event.defaultPrevented || isLinkNavigationHandled(event)`. No handler on a
packaged link may return `false`, which Angular treats as `preventDefault()`.
Focus after navigation, route announcements, scroll restoration and
`aria-current` remain the application's.

## Copying

`copyText(text)` resolves to `copied | denied | unavailable | failed | empty` and
never throws. The clipboard is written only inside that call, which an activation
makes; nothing is written on mount, nothing is ever read from the clipboard, and
there is no `document.execCommand` fallback. CopyButton keeps its state in
`createCopyFeedback`: only the latest activation counts, `copied` returns to
`idle` after `feedbackDuration` (3000 ms), a failure stays until the next
activation, and a result that arrives after the component is destroyed is
ignored. The button's accessible name never changes; the outcome is announced by
a polite status element that exists, empty, from the first render. `label`,
`copiedMessage` and `failedMessage` are required text with no default.

## Navigation lists

NavigationDrawer and SideNavigation render one list from one item model,
`{id, label, href?, icon?, current?, disabled?, expanded?, children?}`, with the
same markup and classes (`hw-navigation-drawer-row`, `-group`, `-label`), so one
array feeds the page sidebar and the phone drawer. Core decides what must not
differ: how an entry renders (`getNavigationItemKind`), the entries of a group
(`getNavigationGroupEntries`) and whether a group is open
(`isNavigationGroupOpen`: `expanded` is true, or a link inside it is the
current page). The `open` attribute is rendered on the server and written again
only when that value changes, so the reader's own toggles stand in between.
Groups are native `details`; there is no tree role and no roving focus.

## Vanilla markup

`enhance(root?: ParentNode, options?: EnhanceOptions): () => void` starts the
controller of every element with `data-hw='tabs|dialog|combobox|...'`, the root
included, and returns the function that releases them. Each controller is also
exported for direct use with cleanup. Native static elements and details work
without JavaScript.

- The options hold the common texts, the language and the calendar for every controller
  in the root ("Common texts, language and calendar"), and `onError` and `observe`.
- A mistake in the markup concerns one element: it stays as it was written, all
  others start, and `onError(error, { element, name })` gets the error, or else the
  console. A factory checks its markup before it changes it, and registers each
  change in a `createCleanup` scope, so an error that shows later is undone as well.
  A controller that runs and cannot take the texts, the language or the calendar of a
  later `enhance` is reported in the same way, and the others change. A callback that
  throws stops the start: everything is released and `enhance` throws that error.
- With `observe: true`, hooks in content that is added to the root later start, and
  those in content that is removed are released. An element that only moves keeps its
  controller. It is never used on a tree of React, Vue or Angular.
- `getController(element, name)` returns the controller that `enhance` started, with
  the type that `HwControllerMap` gives the hook. The caller does not destroy it.
- The table `factories` in `packages/vanilla/src/index.ts` is the only list of the
  hooks, one line for each controller. A new controller is started, observed and typed
  through its line. The guides read the names from the built table.

Every option `on<Name>` of a controller has one `hw:change` detail key: `<name>`
without "on", and for a state also without "Change" (`onExpandedChange` is
`detail.expanded`, `onAction` is `detail.action`, `onDismiss` is `detail.dismiss`,
`onCopyResult` is `detail.copyResult`). The payload is the one the option receives.
The event is typed for every element and for the document: `HwChangeEvent<Detail>`,
where `HwChangeDetail` has each key of each controller, all optional, and
`<Name>ChangeDetail` is the detail of one controller. A listener that knows its
component reads `event.detail as TabsChangeDetail`. These types are written from
the `on<Name>` options, and a controller sends with `emit<'Tabs'>(root, detail)`, so
an event without its option does not compile.
Every controller `create<Name>` returns the exported type `<Name>Controller` and
takes the exported type `<Name>Options`. A popup, a dialog and a tooltip open with
`show()` and close with `close()`.

The core and vanilla API guides define behavior markup shared by framework adapters.

## Shared component scope

Button, Field/TextField, Textarea, Select, Checkbox, Radio, Switch, Tabs, Dialog,
Combobox, Accordion, Card, Badge, Alert, Table, Pagination, Breadcrumb, Progress,
Skeleton, Spinner, Avatar, Divider, Tooltip, FileUpload, Stepper, EmptyState.
Native semantics first. Framework-specific props idiomatic, except text inputs,
which share one name and shape (see Text and localisation). Blocks and examples
add service discovery, conditional application/review, request management.

## Package build

Root owns workspace/dependency tooling. TS packages compile to dist, CSS packages
copy source CSS to dist; Angular uses Angular Package Format/ng-packagr. Styles
export styles.css and reset.css. Framework peers stay external. Keep manifests
private until npm package names and release requirements have been verified.

Two files serve pages without a build step. `styles.min.css` is `styles.css` without
comments and spaces, and no rule differs. `hawiyah.min.js` in `@hawiyah/vanilla/browser`
is one classic script with the global `Hawiyah`: the exports of vanilla, the public
functions of core and `version`, so no name exists in both. It loads nothing, names in
its first comment and in NOTICE every package that it includes, and starts by itself
only with `data-hw-auto` on its own tag. `check:packages` holds both files to a size and
puts them in the archive of the release, with the example page
`packages/vanilla/browser/example.html`.
