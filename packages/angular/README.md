# @hawiyah/angular

Angular components for Hawiyah — هوية, a UI library built to comply with the DGA
Platforms Code. Install with `npm install @hawiyah/styles @hawiyah/angular`. This is a
pre-1.0 release, so a minor version may still change its API.

The 85 catalog entries render native HTML with Angular templates. There are no
custom-element wrappers, schemas, runtime HTML injection, or framework renderers
inside core. Angular owns state and DOM; the shared core supplies pure combobox
transitions and keyboard navigation. Shared `hw-` classes provide appearance.

## Use

Build the workspace packages before starting the example. Import the standalone
components you use. The library builds with `ng-packagr` to Angular Package Format
(partial compilation); production Angular applications link it through their
normal Angular AOT build.

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HwTextFieldComponent, HwComboboxComponent, HwButtonDirective } from '@hawiyah/angular';

@Component({
  standalone: true,
  imports: [FormsModule, HwTextFieldComponent, HwComboboxComponent, HwButtonDirective],
  template: `
    <form #form="ngForm" (ngSubmit)="save()">
      <hw-text-field controlId="name" label="Name" name="name" [(ngModel)]="name" [required]="true" />
      <hw-combobox controlId="city" label="City" name="city" [(ngModel)]="city" [options]="cities"
        emptyMessage="No matching city" [getResultsMessage]="results" />
      <button hwButton type="submit">Save</button>
      <button hwButton variant="secondary" type="button" (click)="form.resetForm()">Reset</button>
    </form>
  `,
})
export class Example {
  name = ''; city = '';
  cities = [{value: 'riyadh', label: 'الرياض · Riyadh'}];
  results = (count: number) => `${count} cities match`;
  save() { /* application action */ }
}
```

Load `@hawiyah/styles/styles.css` once in the host application. The optional
`@hawiyah/styles/reset.css` is separate. Themes apply to a containing element:

```html
<main data-hw-theme="dga" data-hw-mode="light"
      data-hw-density="comfortable" dir="rtl" lang="ar">
  <!-- application -->
</main>
```

Theme, locale and text direction are independent. Use `dga` for the Platforms Code
palette or `custom` with your own documented CSS token overrides.

## Text is supplied by the application

Hawiyah ships no user-visible or accessible-name strings, in any language. The
components do not read `lang`, the document language or a locale to choose text,
and none of them has a default label. The application passes every string:

- Primary content (button and link text, dialog bodies, option and item labels)
  is projected content or data, as before.
- Text that a component places itself is a named input. Strings are named
  `...Label` (names and visible labels) or `...Message` (status, live-region and
  validation text). Templated text is an input named `get...Label` or
  `get...Message`: a function that receives the data and returns the whole string, or
  a string with the names of the values in braces (`getPageLabel="الصفحة {page}"`). The
  component adds no words or punctuation to it.
- Text needed in every use is `@Input({ required: true })`, so a missing one is a
  template type error. Text needed only when a feature is switched on (an
  alert with a bound `(dismissed)`, a required combobox, a header with `mainId`) is an optional
  input that is required under that condition. The tables below say which. A text that
  means the same in every component can be written once with `provideHawiyah`, so its
  input is optional as well; where the tables call it required, it comes from the input
  or from the provider.
- When a required text is missing at run time, the component renders nothing in
  its place and omits the attribute; it does not invent a name or hide the
  control. In development it warns once per component and input through
  `console.warn`, with the prefix `Hawiyah:`. Production builds (`ngDevMode` false)
  stay silent.
- A constraint with a missing message (`requiredMessage`, `invalidMessage`,
  `unsupportedMessage`) still blocks submission and sets `aria-invalid`.
- `locale` is a formatting argument only: a BCP 47 tag that the component hands to
  `@hawiyah/core`, which hands it to `Intl`. There is no default locale. Calendar
  and DatePicker require it because month names, weekday names and the era come
  from `Intl`; DataTable requires it because text is sorted with a collator. The
  input is named `locale` in all three, and `provideHawiyah` can fill it. A locale
  that is missing at run time is reported once like a missing
  text (`Hawiyah: hw-calendar requires "locale"`), and nothing that `Intl` would
  have produced is rendered: Calendar keeps its root element, hidden input, hint
  and error but renders no toolbar and no grid; DatePicker keeps its field,
  dialog and value, shows the ISO date as typed and announces no formatted date;
  DataTable keeps its sort state, `aria-sort` and its two sort outputs and leaves the rows
  in their source order. The package itself calls no `Intl` API and reads no
  locale from the document or the browser. Numbers that are data (page numbers,
  counts, ratings, file sizes) are rendered as given.
- `dir` is rendered only where the application supplies it.

```html
<hw-pagination label="صفحات النتائج" previousLabel="الصفحة السابقة" nextLabel="الصفحة التالية"
  jumpLabel="الانتقال إلى صفحة" goLabel="انتقال" [getPageLabel]="pageLabel" [getGapLabel]="gapLabel"
  [totalPages]="20" [(page)]="page" />
```

```ts
pageLabel = (page: number) => `الصفحة ${page}`;
gapLabel = (start: number, end: number) => `الصفحات من ${start} إلى ${end}`;
```

### Common texts, language and calendar

`provideHawiyah` gives every component below it the texts that mean the same
everywhere, the `locale` and the `calendar`, so that each is written once. It goes
into the `providers` of the application, of a route, or of a component or directive
for a part of the page:

```ts
import { provideHawiyah, type HawiyahTexts } from '@hawiyah/angular';

const texts: HawiyahTexts = {
  closeLabel: 'إغلاق',
  previousLabel: 'السابق',
  nextLabel: 'التالي',
  getPageLabel: 'الصفحة {page}',
  getResultsMessage: count => (count === 0 ? 'لا توجد نتائج' : `عدد النتائج: ${count}`),
  components: { Dialog: { closeLabel: 'إغلاق النافذة' } },
};

bootstrapApplication(App, {
  providers: [provideHawiyah({ texts, locale: 'ar-SA', calendar: 'islamic-umalqura' })],
});
```

- The input at a component comes first, then the text for that component under
  `components`, then the common text. Where all three are missing, the development
  warning names the component, the input and `provideHawiyah`. The keys of
  `components` are the names without `Hw` and `Component`, the same in every adapter:
  `Dialog` for `hw-dialog`.
- Each option is a value or a signal. A change of the signal updates everything that
  is shown, an open dialog included.
- `provideHawiyah(() => ({ … }))` runs in the injection context of the provider and may
  call `inject`. Use it on a server, where the configuration of the application is one
  object for all requests and the language comes from the request:
  `provideHawiyah(() => inject(LanguageService).settings())`.
- `HawiyahCommonTexts` lists the names with one sentence each. `label`, `title`,
  `emptyMessage`, `navigationLabel` and the other texts that mean something else in
  each component stay with the component.
- A text with a value is a string with names in braces or a function. A function of
  the provider receives the same values in the same order, as plain strings and
  numbers: `getExpandLabel: label => …`, while the input of `hw-tree-view` receives the
  node. Forms of plural need the function.
- The provider fills texts and adds no part: a text that switches a part on, such as
  `getSelectedMessage` of `hw-file-dropzone`, is read from the component alone.
- A provider below another replaces each value that it gets as a whole; texts are not
  merged. The `providers` of a component reach the content that is projected into it.
- It does not write `lang` or `dir`; set them on the page or on the part of it. Theme
  and density of a part are `data-hw-theme` and `data-hw-density`.

Inputs renamed in this release, without aliases: Combobox `validationMessage` →
`requiredMessage` and `resultsMessage` → `getResultsMessage`; SearchField
`resultsMessage` → `getResultsMessage`; Pagination `pageLabel` → `getPageLabel` and
`gapLabel` → `getGapLabel`; Carousel `slideLabel` → `getSlideLabel`; Rating
`ratingLabel` → `getRatingLabel`; RatingDisplay `valueLabel` → `getValueLabel` (and
`label` is removed); TagInput `removeLabel` → `getRemoveLabel(tag)` and
`validationMessage` → `requiredMessage`; MultiSelect `validationMessage` →
`requiredMessage` and `selectedMessage` → `getSelectedMessage`; DatePicker
`dialogTitle` → `calendarLabel` and the former `calendarLabel` →
`calendarSystemLabel`; FileDropzone `instruction` → `dropLabel` and
`selectedMessage(count)` → `getSelectedMessage(files)`; AvatarGroup `overflowLabel` →
`getOverflowLabel`; ToastRegion and NotificationList `dismissLabel` →
`getDismissLabel(item)`; Feedback `positiveLabel`, `negativeLabel`, `thanksMessage` →
`yesLabel`, `noLabel`, `successMessage`; Tooltip `id` → `tooltipId`; Popover and
Menu `id` → `panelId`. SiteVerification `locale` and PortalLayout `lang` are removed.
ServiceCard no longer appends the card title to its action link: `actionLabel` is the
whole accessible name. PortalLayout passes `brandLabel` and projected `[hwFooterBrand]`
artwork to its footer.

Also changed in this release:

- DataTable `locale` is required. It used to default to `ar-SA`; pass
  `locale="ar-SA"` to keep the previous order. Calendar and DatePicker `locale`
  were already required; an empty value now renders no calendar and no formatted
  date, where it used to fall back to the locale of the host.
- FileDropzone `getSelectedMessage(files)` is optional and is the switch for the
  selection status: when it is bound, one visible `<p role="status">` follows the
  input (it is no longer visually hidden); when it is not bound, no status
  element is rendered and nothing is reported. `dropLabel` is rendered as
  `<p class="hw-file-dropzone-instruction" id="{controlId}-instruction">` and is
  the first id in the input's `aria-describedby`; it never names the input.
- PortalFooter writes `brandLabel` as `aria-label` with `role="group"` on
  `.hw-portal-footer-brand-marks` instead of the outer `.hw-portal-footer-brand`,
  and renders the `brand` text inside that group, after the projected artwork.
  The description stays outside the group.

## Inputs and outputs

All value controls implement `ControlValueAccessor` for `ngModel` and
reactive forms. Alternatively, use `[(value)]`. Do not bind both on the same
control. `error` presents validation feedback; validation decisions belong to the form.
Every value control takes these inputs and outputs:

| Input or output | Type and default | Notes |
| --- | --- | --- |
| `controlId` | `string`; generated | Id of the native control. The application's id wins, then the id of a surrounding `hw-field`, then a generated one that is the same on the server and after hydration. Ids of label, hint and error derive from it. |
| `label` | `string = ''` | Visible label (`label.hw-label`, or the `legend` of a group). Optional: without it no label or legend element is rendered. |
| `name` | `string = ''` | Name under which the value is submitted. |
| `form` | `string \| null = null` | Id of the owning form when the control is not a descendant of it. Written as `form` on every native control the component renders, hidden value inputs included, never on a fieldset. |
| `hint`, `error` | `string = ''` | `<p class="hw-hint" id="{controlId}-hint">` and `<p class="hw-error" id="{controlId}-error">`, after the control, in that order. The application's `error` has no role; a message the component produces itself is rendered in the same element with `role="alert"`. |
| `required`, `disabled` | `boolean = false` | `required` is also inherited from a surrounding `hw-field`. |
| `aria-label`, `aria-labelledby`, `aria-describedby` | `string \| null = null` | Forwarded to the native control, or to the fieldset of a group. See "Attributes on wrapper hosts". |
| `aria-invalid` | `boolean = false` | Forwarded; `aria-invalid="false"` sets nothing. |
| `value`, `(valueChange)` | per control | Also `[(value)]`. |
| `(focused)`, `(blurred)` | `FocusEvent` | A single control emits on the native focus and blur of its control, a group (`hw-radio-group`, `hw-checkbox-group`, `hw-range-slider`, `hw-rating`, `hw-toggle-group`, `hw-multi-select`) when focus enters and leaves its fieldset; moving between two options emits nothing. They fire for read-only controls and never for disabled ones. |

State other than the value (`open`, `visible`, `expanded`, `sortKey`,
`sortDirection`) has no controlled-only mode in Angular: an input written once is
the initial state, the component applies the reader's change and reports it
through `(<state>Change)`. Bind `[(<state>)]` to keep your field in step; to veto
a change, write the previous value back in the `(<state>Change)` handler.
Every other output is a past participle (`(dismissed)`, `(closed)`, `(completed)`)
or the noun of an action (`(action)`, `(consent)`); [CONTRACT.md](../../CONTRACT.md)
lists them all under "Angular outputs".

A component that prints a heading takes `[headingLevel]`, 1 to 6; the default is in
the tables below. The look does not change with the level. An item type is `Hw` and
the name the other adapters use: `HwTimelineItem`, `HwDataTableColumn`.

`(focus)` and `(blur)` written on a host never fire, because the native events do
not bubble: use `(focused)` and `(blurred)`. Other native attributes
(`enterkeyhint`, `autocapitalize`, `spellcheck`, `list`, `title`, `tabindex`)
cannot be set on Hawiyah controls in 0.3.0: use a native input with the `hw-`
classes inside `hw-field`.

The public members of a component class are its inputs, its outputs, the members
of Angular Forms and these methods: `show()` and `close()` of Dialog, Drawer and
NavigationDrawer; `show()`, `close()` and `toggle()` of Popover and Menu;
`close()` of PortalHeader; and `focus()`. Every other member is `protected` or
`private`, so a template reference or a `viewChild` cannot read it.

Every component and directive has a name for template references, the one of its
selector in camel case: `hwCombobox`, `hwTextField`, and `hwButton` and `hwLink` for
the directives, whose reference is otherwise the native element.

```html
<hw-combobox #city="hwCombobox" label="City" [options]="cities" emptyMessage="No matching city" [getResultsMessage]="results" />
<button hwButton type="button" (click)="city.focus()">Change the city</button>
```

### Focus

`focus(options?: FocusOptions)` moves the focus to the control of a component:

| Components | `focus()` goes to |
| --- | --- |
| `hwButton`, `hwLink`, IconButton, CopyButton, Card with `href` | the `button` or the `a` |
| every field with one control, DatePicker among them | the `input`, `textarea` or `select` |
| RadioGroup, CheckboxGroup, ToggleGroup, Rating, RangeSlider, MultiSelect, DateFields | the checked radio, else the first enabled control: the filter input of MultiSelect, the day of DateFields |
| Calendar, TreeView, Tabs | the day, the row or the tab in the tab order |
| Popover, Menu | the trigger |
| Collapsible, FilterGroup | the summary |
| Feedback | the first answer |
| PageHeader, ResultsView, ConfirmationPanel | the title |
| ErrorSummary | the summary itself |

A disabled control does not take the focus, and a list does not open: Combobox and
SearchField open when the reader reaches the input with Tab or a click. Every other
component gives its host element and nothing to focus.

### Attributes on wrapper hosts

A value control is a wrapper element around the native control it renders. Four
attributes written on the host are inputs of those names and are forwarded to the
native control (the fieldset of a group); they are removed from the host, on the
server too:

```html
<hw-text-field aria-label="الاسم" />
<hw-select [aria-label]="name" aria-describedby="note" [options]="cities" />
<hw-toggle-group aria-labelledby="heading" [options]="views" />
```

Write them as attributes or bind them as `[aria-label]="expr"`;
`[attr.aria-label]` on a wrapper host is not supported. `aria-describedby` on the
control lists the application's ids, the ids of a surrounding field, the id of a
part that describes the control (the chosen date in words, the instruction of a
FileDropzone), the hint id and the error id, in that order and without duplicates.
`id`, `class` and `style`
stay on the host, and the inner control keeps `controlId`, so no id is duplicated.
Wrapper components that are not value controls (`hw-progress`, `hw-meter`,
`hw-timeline`, `hw-icon-button`, `hw-card`, `hw-notification-list`, `hw-feedback`
and the components under Names) forward `aria-label`, `aria-labelledby` and
`aria-describedby` in the same way: see "Where attributes land".
The hosts of form controls are block boxes; `hw-toggle-group` generates no box
(`display: contents`), so its fieldset is the flex or grid item. Both rules leave
`hidden` on a host working.

A control is named, in this order, by `aria-labelledby`, by `aria-label`, by its
own `label`, or by the label of a surrounding `hw-field`. An empty text names
nothing and renders no element. `label` is required text only where a component
cannot be used without a name and none of the other three is given:
`hw-radio-group`, `hw-checkbox-group`, `hw-toggle-group`, `hw-multi-select`,
`hw-date-fields`, `hw-date-picker`, `hw-identifier-field`, `hw-search-field` and
`hw-file-dropzone` then report the missing text once in development.

### Field

`hw-field` renders `div.hw-field > label.hw-label#{id}-label[for={id}]`, the
projected control, `p.hw-hint#{id}-hint` and `p.hw-error#{id}-error`. A Hawiyah
value control or group declared inside it takes the field's id and is labelled,
described, required and invalid through the field, so it needs no `label`,
`controlId` or `required` of its own:

```html
<hw-field label="الاسم" hint="كما في الهوية" [error]="nameError" required>
  <hw-text-field name="name" [(value)]="name" />
</hw-field>
```

A control that also carries its own `label`, `hint` or `error` gives those
elements ids from its own generated id. The field reaches controls declared in the
same template as the `hw-field`, not controls inside another component's view. A
native control is bound through a template reference:

```html
<hw-field #f label="المدينة" hint="مدينة الإقامة" [error]="cityError" required>
  <select class="hw-select" [id]="f.controlId" [required]="f.required"
    [attr.aria-describedby]="f.descriptionIds" [attr.aria-invalid]="f.invalid ? 'true' : null">…</select>
</hw-field>
```

An application-written control reads the same state from the exported `HW_FIELD`
token (`HwFieldContext`: `controlId`, `label`, `labelId`, `descriptionIds`,
`required`, `invalid`), injected with `{ optional: true, host: true }`.

### Native form reset

A native reset is a value change made by the form. With an Angular Forms directive
on the control (`ngModel`, `formControl`, `formControlName`) the form model owns
the value: the component changes nothing itself and shows what it holds, which is
what `NgForm` and `FormGroupDirective` write on a native reset. Without one, the
value returns to the value the component held after its first inputs, and
`(valueChange)` emits it once, only when it differs from the current value (arrays
are compared by content); Angular has no `defaultValue` input. Read-only and
disabled controls are reset too, and a default-prevented reset does nothing.
Secondary state returns with it: the Combobox list and the SearchField suggestions
close, the PasswordField is hidden, the TagInput draft and the MultiSelect filter
are emptied, a FileDropzone rejection goes away, and `aria-invalid` from a failed
submission is removed. Use `resetForm()` / `FormGroup.reset()` to reset from code.
To keep a value across a reset, handle `(reset)` on the form and call
`preventDefault()`.

### Validation state and the required marker

`aria-invalid="true"` is on the native control (the fieldset of a group) exactly
when the application passes a non-empty `error`; or an explicit `aria-invalid`; or
a submission failed on the control (its `invalid` event fired) and it has not
become valid, through the reader or the application, or been reset since; or the reader committed a value that violates a
constraint the component checks itself (an incomplete PinInput after blur, a
rejected file). It is never set because a required control is still empty before a
submission, and never because a message text is missing: a missing
`requiredMessage` still blocks submission. A disabled control is not validated:
only an `error` or an `aria-invalid` of the application marks it. The `invalid`
event is not default-prevented, so the browser focuses the control and shows its
message.

A required control with a visible label shows one marker,
`<span class="hw-required-marker" aria-hidden="true"> *</span>`, as the last child
of its `label.hw-label` or `legend.hw-label`; there is no input for the glyph. The
marker is never the only carrier: text-like controls and the select keep the
native `required`, a radio group has it on each radio, a checkbox group blocks the
submission through its first enabled checkbox, and TagInput and
MultiSelect explain the requirement in their hint. Range inputs take no `required`
attribute, and the single choices (`label.hw-choice` of Checkbox and Switch) show
no marker.

### Changed in 0.3.0 for form controls

Renamed and removed, without aliases:

- `describedBy` (all value controls, `hw-field`) → `aria-describedby`:
  `[describedBy]="id"` → `[aria-describedby]="id"`.
- `hw-radio` / `HwRadioComponent` → `hw-radio-group` / `HwRadioGroupComponent`:
  `<hw-radio …>` → `<hw-radio-group …>`.
- TagInput: the Add button and the input for its text are removed; delete that
  attribute. Enter or comma commits.
- PasswordField: the public field `revealed` → `[(visible)]` / `visible`.

Changed defaults and markup:

- `aria-label`, `aria-labelledby`, `aria-describedby` and `aria-invalid` written on
  a value control are on the native control or fieldset and no longer on the host:
  read them from the inner control, and replace `[attr.aria-label]` on a host by
  `[aria-label]`.
- A native reset without Angular Forms restores the initial value and emits
  `(valueChange)`; it used to empty the DOM and leave the value. Remove handlers
  that copied the model back after a reset.
- A value control inside `hw-field` takes the field's id, label, descriptions,
  required and invalid state: remove the wiring that was repeated on it.
  `hw-field` `controlId` and `label` are optional.
- Labels carry `id="{controlId}-label"` and the required marker; remove asterisks
  written into `label` by hand.
- `hw-textarea` `rows` has no default (was 4): add `[rows]="4"` to keep the height.
- `label.hw-choice` of `hw-checkbox`, `hw-switch` and the options of the radio
  group hold the input and then the text, without a span: `.hw-choice > span` →
  `.hw-choice`.
- `hw-slider` renders its output only with `showValue`; `hw-range-slider` wraps
  each input in its `label.hw-label` and renders its output only with
  `[getRangeLabel]`.
- `hw-toggle-group`: `options` is a required input; `label` is optional with
  `aria-label` or `aria-labelledby`; option text sits directly in the label; the
  hidden value inputs are inside the fieldset
  (`hw-toggle-group fieldset > input[type=hidden]`); the host has
  `display: contents`, so margins and sizes move to a wrapper or the parent.
- `hw-combobox`: `div.hw-field > div.hw-combobox` (was `div.hw-field.hw-combobox`);
  the list id is `{controlId}-listbox` and the input has no `aria-haspopup`;
  `(valueChange)` emits only when the value changed, use `(queryChange)` for the
  typed text; an application write no longer closes the list; `aria-invalid` is
  no longer set while `requiredMessage` is missing (also TagInput, MultiSelect).
- `hw-tag-input`: `div.hw-field > label, div.hw-tag-input > ul, input; hint`
  (was `div.hw-field.hw-tag-input` with `div.hw-input-group`). After a remove
  button is activated, focus goes to the next remove button, else the previous
  one, else the text input.
- `hw-multi-select`: `getResultsMessage` is required; `getSelectedMessage` is
  optional and `p.hw-multi-select-selected` is rendered only with it; the filter
  has a visible `label.hw-label`; read-only checkboxes are enabled with
  `aria-disabled="true"`; rows are `label.hw-choice` with a text node.
- `hw-pin-input` has no `maxlength`.
- `hw-password-field`: a value written by Angular Forms no longer hides the value;
  set `visible` to false after a programmatic `reset()` if needed.
- `hw-search-field`: `showSearchButton` defaults to false; add `showSearchButton`
  (and `searchLabel`) where the button is wanted.
- `hw-file-dropzone`: any rejected file empties the selection; `getRejectedMessage`
  is required with `accept` or `maxSize`; no file list is rendered (project
  `hw-file-upload-list`); `data-state="dragging"` replaces `data-dragging`; the
  root has no `aria-disabled`; `readOnly` keeps the input focusable and submitted;
  only file drags are cancelled.
- `hw-file-upload`: no empty `accept` attribute; projected content follows the
  input.

| Catalog entry / standalone export | Selector and specific API |
| --- | --- |
| Button — `HwButtonDirective` | `button[hwButton]`, `a[hwButton]`; `variant` (default `primary`), `size: sm/md/lg` (default `md`), `type`, `disabled`, `loading`. A native button is `type="button"` unless a type is written: the button that submits a form is `<button hwButton type="submit">`. `loading` disables the button natively and writes `aria-busy="true"`: it leaves the tab order and ignores click, Enter and Space and does not submit, so keep its label and return focus to it, or to the result, when the operation ends. `type`, `disabled` and `loading` are inputs, written statically or bound (`[disabled]="x"`, `[loading]="x"`); `[attr.type]`, `[attr.disabled]` and `[attr.aria-busy]` bound on the element are not supported. An `aria-busy` the application wrote stays while `loading` is false. On `a[hwButton]` no `type` and no `disabled` attribute is written and `loading` writes `aria-busy` only; anchors require `href` and have no disabled state. Other native attributes, events and form semantics are preserved. See [button notes](../../docs/nic-buttons.md). |
| Field — `HwFieldComponent` | `hw-field`; optional `controlId` (generated), `label`, `hint`, `error`, `required`, `aria-describedby`. Wraps a Hawiyah value control, which takes its id and state, or a native control bound through a template reference (`#f`: `f.controlId`, `f.labelId`, `f.descriptionIds`, `f.required`, `f.invalid`). See "Field". |
| TextField — `HwTextFieldComponent` | `hw-text-field`; string value, `type`, `placeholder`, `autocomplete`, `inputmode`, `readOnly`; `size: sm/md/lg` (default md), `variant: outline/filled` (default outline) style the native input. The native number input still emits a string; parse at your domain boundary. Text being typed is never rewritten: while a number or date is incomplete the value is `''`, and the input keeps what the user typed. |
| Textarea — `HwTextareaComponent` | `hw-textarea`; string value, `maxLength`, `placeholder`, `readOnly`; `rows` is optional and has no default (the height comes from the stylesheet); `size: sm/md/lg`, `variant: outline/filled` style the native textarea. |
| Select — `HwSelectComponent` | `hw-select`; string value; options through `options: readonly Option[]`, through projected `<option>` / `<optgroup>` elements, which follow them, or both; optional `placeholder` (without it no prompt option is rendered); `size: sm/md/lg`, `variant: outline/filled` style the native select. A bound value selects a projected option, also when it is rendered later. Projected content is not visible to the component: with a projected empty option, leave `placeholder` unset. Native single select; `multiple` is not supported (use `hw-multi-select` or a native select with the `hw-select` class). |
| Checkbox — `HwCheckboxComponent` | `hw-checkbox`; boolean value, `indeterminate`, `readOnly`; `submitValue` is the native value a checked box submits (default: the browser's `on`). The label is `label`, else the projected content, which may hold a link; it follows the input inside `label.hw-choice` without a wrapping span. |
| Radio group — `HwRadioGroupComponent` | `hw-radio-group`; one choice from a visible list, as native radios in a fieldset. String value, `''` while nothing is chosen; `options: Option[]`, whose `description` is shown under the label of the option and describes its radio; `orientation: vertical/horizontal` (default `vertical`), `labelHidden` (false), `readOnly`. `label` is the legend, required unless `aria-label`, `aria-labelledby` or a surrounding `hw-field` names the group; `labelHidden` hides it visually and it stays the name. `fieldset.hw-field.hw-radio-group#{id}[data-orientation] > legend.hw-label, div.hw-choice-list > label.hw-choice > input.hw-radio#{id}-{index} + text, p.hw-hint, p.hw-error`; the text of an option with a description is `span#{id}-{index}-label, span.hw-choice-description#{id}-{index}-description`. The radios share `name`, or the id of the fieldset without one, and each keeps `required`, so the arrow keys and the report of an empty group are those of the browser. A form of Angular Forms turns that report off: beside `ngModel` or `formControl`, `required` is Angular's own validator, and an empty group gets its error `required`. A single option has no Angular component: use a native input with the `hw-radio` class. |
| Checkbox group — `HwCheckboxGroupComponent` | `hw-checkbox-group`; any number of choices from a visible list. `string[]` value in the order of the options; a form model that writes null empties it. `options`, `orientation`, `labelHidden`, `readOnly`, `label` and the markup are those of the radio group, with `hw-checkbox-group` and `input.hw-checkbox`. `required` means at least one and needs `requiredMessage`, the validation text of a group without a choice: the first enabled checkbox holds it as its custom validity, and no checkbox carries `required`. In a form of Angular Forms `required` works as for the radio group, and `requiredMessage` is not shown. The checkboxes share `name`, which is not generated: a form submits one entry for each checked option that is enabled. |
| Switch — `HwSwitchComponent` | `hw-switch`; boolean value, native checkbox with switch role, `readOnly`; `submitValue` and projected label content as for Checkbox. |
| Combobox — `HwComboboxComponent` | `hw-combobox`; string value, `size` and `variant` as for TextField, `options`, `placeholder`, `readOnly`; required `emptyMessage` and `getResultsMessage(count)`; `requiredMessage` is required with `required`. `[(open)]`: `open` (a value written once is the initial state; ignored while the control is disabled or read-only) and `(openChange)`, emitted for the reader's actions and for a reset that closed the list, never when the application changes `open`. `(queryChange)` emits the text of every accepted input event; a selection, a reset and application writes do not emit it. `(valueChange)` emits only when the selected value changed. Structure: `div.hw-field > label, div.hw-combobox, p.hw-hint, p.hw-error`, where `div.hw-combobox` holds the input, the hidden input, `ul.hw-listbox#{controlId}-listbox` and the status; hint and error must not be placed inside `.hw-combobox`, because the list is positioned against it. `aria-label` / `aria-labelledby` name the input and the list. Editable single selection; no async or virtualization. |
| Tabs — `HwTabsComponent`, `HwTabComponent` | `hw-tabs` contains `hw-tab`; tabs `label` (the name of the tab list; required unless `aria-label` or `aria-labelledby` is written on `hw-tabs`, see Names), `id`, `[(value)]`, `orientation`, optional `dir`, `activationMode: automatic/manual`, `overflow: menu/scroll` (default menu); `overflowLabel` is required unless `overflow="scroll"`. Each tab takes `value`, `label`, `disabled` and renders its projected content in its own panel: `<hw-tab>` contains the `<section class="hw-tab-panel" role="tabpanel">`, and the shared stylesheet gives `hw-tab` `display: contents`. Compact horizontal containers disclose excess labels; vertical tabs remain visible. |
| Dialog — `HwDialogComponent` | `hw-dialog`; required `title` (the visible heading, `headingLevel` 2) and `closeLabel`; `description`, `titleId`, `[(open)]`, `closeOnBackdrop`; outputs `(openChange)`, once for each change by the reader or by `show()` and `close()` and never for a value that the application binds, `(cancelled)` (Escape) and `(closed)`, which follows every close with the native event and carries the value given to `close(value)`, or by a `form[method=dialog]`, and `''` without one; methods `show(trigger?)`, `close(value?)`. `aria-describedby`, `aria-labelledby` (replaces the title as the name) and `aria-label` written on `hw-dialog` are inputs forwarded to the native dialog and removed from the host, static or bound (`[aria-describedby]="id"`); `[attr.aria-*]` on the host is not supported. `description` prints the first paragraph of the body and describes the dialog; for a richer one project an element with an id and point `aria-describedby` at it. The first focus goes to the control with `autofocus` in the projected content, else to the close button. Project content and `[hwDialogFooter]`: the footer region is always rendered and the stylesheet hides it while nothing is projected; for a conditional footer wrap the marked element, `@if (canSave) {<div hwDialogFooter>…</div>}`. |
| Accordion — `HwAccordionComponent` | `hw-accordion`; `items: {value,title,content?,open?}[]` (`value` keys the item), `exclusive`, `groupName`; the state is the array of open item values, `[(expanded)]` (an item's `open` is its initial state while `expanded` is not given; with `exclusive`, opening an item reports once, with the one open item). Optional `titleTemplate` and `contentTemplate` (`TemplateRef<{$implicit: HwAccordionItem; index: number}>`) display the title inside the summary and the content inside `div.hw-accordion-content`; `title` stays plain text, and a title template must render text because it names the summary. A click on a link, button or form control inside a rich title does not toggle the item. `aria-label`, `aria-labelledby` and `aria-describedby` written on `hw-accordion` reach `div.hw-accordion`, which then has `role="group"`. Native details/summary. |
| Card — `HwCardComponent` | `hw-card`; project `[hwCardHeader]`, body, `[hwCardFooter]`; `variant: default/flat/elevated/outlined/ghost` (no `data-variant` unless given); with `href` the card is one link (`a.hw-card.hw-card-action`, with `target`, `rel`, `disabled`), else an `article.hw-card`. `aria-label`, `aria-labelledby` and `aria-describedby` written on `hw-card`, static or bound, reach the article or the anchor; `id`, `class` and `style` stay on the host. See "Where attributes land". |
| Badge — `HwBadgeComponent` | `hw-badge`; static label; `tone="neutral\|primary\|success\|warning\|danger\|info"` (default `neutral`), `variant="soft\|neutral\|outline\|inverted\|ghost\|dot"` (no `data-variant` unless given), `icon` and `iconEnd` beside the text, which says the same as they do. The host is the badge (`hw-badge.hw-badge`): class, id and attributes written on it are on the styled element. [Source and adaptations](../../docs/nic-badges.md). |
| Indicator — `HwIndicatorComponent` | `hw-indicator`; a count or a dot on the corner of the element inside it, or alone in a line of text; the host is the wrapper (`hw-indicator.hw-indicator`). `count` (zero shows nothing without `showZero`), `max` (99, above it `99+`), `content` (a word, or the number in other digits), `dot`, `tone="danger\|primary\|neutral\|success\|warning\|info"`, `placement="top-end\|top-start\|bottom-end\|bottom-start"`, `anchor="circle"` for a round element. `label` is its meaning in words, read in place of the mark; a dot needs it. On a button or a link leave it out and put the words into the name of the control. It announces nothing. |
| Alert — `HwAlertComponent` | `hw-alert`; `title`, `tone: neutral/info/success/warning/danger` (default `info`), `variant: default/outline/minimal` (no `data-variant` unless given), `role: alert/status/region/group`. The host is the alert (`hw-alert.hw-alert > div.hw-alert-content`): class, id and aria attributes written on it are on the styled element. Without `role` a danger alert is `role="alert"` and every other tone `role="status"`; set `role="status"` on a danger message that is rendered with the page. `role` and `variant` are inputs, static or bound; `[attr.role]` and `[attr.data-variant]` on `hw-alert` are not supported. Dismiss: while a `(dismissed)` listener is bound a ghost icon button (`button.hw-button.hw-alert-dismiss`) follows the content, named by `closeLabel`, which is required then and not otherwise. The alert never hides itself: the application removes it and moves focus to the element the message was about or to the heading of the surrounding region, never leaving it on the body. |
| ErrorSummary — `HwErrorSummaryComponent` | `hw-error-summary`; lists what stopped a form from being sent and leads to each field. Required `title` (its heading and accessible name, `headingLevel` 2) and `items: {fieldId,message}[]`, which the application builds and empties; `fieldId` is the id of the control, or of the group or wrapper that holds it. `autoFocus` (true): the summary takes focus when `items` goes from none to some. Projected content stands between the title and the list. The host is the summary: `hw-error-summary.hw-error-summary[role=group][tabindex=-1] > heading, projected content, ul.hw-error-summary-list > li > a.hw-link`, `hidden` while `items` is empty. A link opens the closed `details` around its field, scrolls the field into view with its label, also below a sticky header, and focuses the control, or the checked radio of a group; the address stays as it is. A link to an id that is not in the page does nothing and warns once in development. Public `focus()` serves a repeated failed submission: it shows the summary from its title on. |
| Table — `HwTableComponent` | `hw-table`; `caption` (required unless `aria-label` or `aria-labelledby` is written on `hw-table`; both reach the table), `columns: {key,label,rowHeader?,cell?}[]`, `rows: Record<string, unknown>[]`, optional `rowKey(row, index)`, required `emptyMessage`. A column without `cell` prints the row value as text (nothing for null and undefined); `cell` is a `TemplateRef<{$implicit: Row; index: number; column}>` rendered inside the `td` or `th[scope=row]`. Rows are tracked by `rowKey`, else by index. With a caption the scroll wrapper is `div.hw-table-wrap[role=region][aria-labelledby={caption id}]`; without one it has neither attribute. A row type must be assignable to `Record<string, unknown>`: declare it as a type alias, not an interface. `hw-table` ignores projected `thead` / `tbody`: a table with authored rows is a native table with the `hw-` classes. |
| Pagination — `HwPaginationComponent` | `hw-pagination`; `[(page)]`, `totalPages`; `label` (required unless `aria-label` or `aria-labelledby` is written on `hw-pagination`, see Names) and required `previousLabel`, `nextLabel`, `getPageLabel(page)`, `getGapLabel(start,end)`, `jumpLabel` and `goLabel`; `formatPage(page)`, `siblingCount=1`, `disabled`, `hideOnSinglePage=false`. Ellipsis disclosures are named by `getGapLabel`; gaps above 100 pages use bounded integer entry. On the first and the last page the previous / next arrow has `aria-disabled="true"`, keeps focus and its name and ignores activation; the native `disabled` attribute is used only while the whole control is disabled. Parent fetches/slices data; no navigation or scrolling is imposed. |
| Breadcrumb — `HwBreadcrumbComponent` | `hw-breadcrumb`; `items: {label,href?,current?,disabled?}[]`; `label` (required unless `aria-label` or `aria-labelledby` is written on `hw-breadcrumb`, see Names). The current item is the first item with `current: true`, else the last item; it is `span[aria-current=page]`, never a link and never a tab stop, also when it has an `href`. A disabled item is `span[role=link][aria-disabled=true]` without an `href`. |
| Progress — `HwProgressComponent` | `hw-progress`; `value: number\|null` (null, the default, is indeterminate), `max` (100), `size: sm/lg`. One `progress.hw-progress` inside the host, named through `aria-label`: `label` is the accessible name, required unless `aria-label` or `aria-labelledby` is written on `hw-progress` (see Names). No visible label is rendered: write one yourself and reference it, `<span id="p">Upload</span><hw-progress aria-labelledby="p" [value]="v" />`. `value` and `max` are written as given; the browser clamps the position. |
| Skeleton — `HwSkeletonComponent` | `hw-skeleton`; `variant: text/circle`. The host is the skeleton (`hw-skeleton.hw-skeleton[aria-hidden=true]`, no inner element): size it with `style` or `class` on the element, `<hw-skeleton style="inline-size: 60%; block-size: 2rem" />`; the default is a full-width block of 1rem. Decorative and never focusable. Announce loading with a `role="status"` container that holds an `hw-sr-only` text and the skeletons: see "Loading skeletons". |
| Spinner — `HwSpinnerComponent` | `hw-spinner`; `size: sm/lg`. The host is the spinner (`hw-spinner.hw-spinner[role=status]`) and contains its name as `span.hw-sr-only`. The name is, in this order, an `aria-label` or `aria-labelledby` written on the host (no inner span is rendered for those unless `label` is also given), else `label`, which is required when neither is there. A spinner the application marks `aria-hidden="true"` is decorative, for use beside visible text: no name is required and none is reported. |
| Avatar — `HwAvatarComponent` | `hw-avatar`; required `name`; optional `src`, `initials`, `size="40\|64\|80\|120\|sm\|md\|lg\|xl"`, `variant="circle\|square"` (no `data-size` and no `data-variant` unless given). The host is the avatar (`hw-avatar.hw-avatar`) and holds the `img` or the initials in `span[aria-hidden]`. While no image is shown the host is `role="img"` named by `name`; while the image is shown a role and an `aria-label` the application wrote on the host are back. Failed images fall back to initials; changing `src` retries. [Source notes](../../docs/nic-avatars.md). |
| Divider — `HwDividerComponent` | `hw-divider`; native horizontal rule. |
| Tooltip — `HwTooltipComponent`, `HwTooltipTriggerDirective` | `hw-tooltip`; required `content`, `placement`, `align`, `tooltipId` (the id of the tooltip element; no id is left on the wrapper). The host is the positioned wrapper (class `hw-tooltip-anchor`) and renders no focusable element of its own. It wraps exactly one focusable element marked `hwTooltipTrigger`: a button, a link, or text with `tabindex="0"`: `<hw-tooltip content="…"><button hwButton hwTooltipTrigger>…</button></hw-tooltip>`, `<hw-tooltip content="…"><span hwTooltipTrigger tabindex="0">term</span></hw-tooltip>`. The trigger gets the class `hw-tooltip-trigger` and `aria-describedby` with its own ids first, then the tooltip id. Focus or hover shows the tooltip; it hides when focus leaves, 120 ms after the pointer leaves, on Escape (focus stays on the trigger) and on a press outside. Without a marked trigger nothing is described; `hwTooltipTrigger` on a Hawiyah wrapper component such as `hw-text-field` is not supported in 0.3.0: mark a native element. |
| FileUpload — `HwFileUploadComponent` | `hw-file-upload`; readonly `File[]` value (`value` / `valueChange` and Angular Forms; the other adapters name it `files`), `accept` (no attribute without it), `multiple`, `capture: user/environment`, `form`. Projected content follows the input, for example an `hw-file-upload-list`. Selects local files only; no upload occurs. Forms can clear, but browsers forbid programmatically populating file pickers; a native reset empties it and emits `[]` once when files were held. |
| Stepper — `HwStepperComponent` | `hw-stepper`; `items: {value,label,description?,status?}[]`, `current` (the `value` of the current step), `activeIndex` (an index, overrides `current`; -1 not started, `items.length` complete); `label` (required unless `aria-label` or `aria-labelledby` is written on `hw-stepper`, see Names); required `completeLabel` and `upcomingLabel`, rendered as `span.hw-sr-only[data-hw-step-status]` after the label of each complete and each upcoming step (the current step has `aria-current="step"`). With neither `current` nor `activeIndex` no step is current. `li.hw-step > span {label}, span.hw-sr-only, p.hw-hint {description}`. Noninteractive progress list. |
| EmptyState — `HwEmptyStateComponent` | `hw-empty-state`; required `title` (`headingLevel` 3), `description`. The host is the empty state (`hw-empty-state.hw-empty`, no inner section): `span.hw-empty-icon[aria-hidden=true]`, `h3`, `p`, the default content, the action. Project a decorative icon with `[hwEmptyIcon]`, rendered before the title, and the action with `[hwEmptyAction]`, rendered last and without a wrapper: `<hw-empty-state title="…"><span hwEmptyIcon class="hw-icon" data-icon="search-01"></span><button hwButton hwEmptyAction>…</button></hw-empty-state>`. The icon region is always rendered and the stylesheet hides it while it is empty. |

### Names

Every landmark, group and region takes its accessible name from, in this order:
an `aria-label` from the application, an `aria-labelledby` from the application,
`label`. `label` is required only when neither attribute is given; a component
with no name writes no `aria-label` and reports the missing text once in
development under its selector. With `aria-labelledby` and `label` together, both
are written.

Wrapper components forward `aria-label`, `aria-labelledby` and `aria-describedby`
as inputs of those names to the element that needs them and keep
none on the host, on the server too. Write them as attributes or bind them as
`[aria-label]="expr"`; `[attr.aria-label]` on a wrapper host is not supported.

| Component | Element that receives the name |
| --- | --- |
| `hw-tabs` | `div.hw-tab-list[role=tablist]` |
| `hw-breadcrumb`, `hw-pagination`, `hw-secondary-nav`, `hw-content-navigation` | the `nav` element |
| `hw-stepper` | `ol.hw-stepper` |
| `hw-step-progress` | `ol.hw-stepper` and `div.hw-stepper-mobile[role=group]`, one of which is displayed |
| `hw-summary-list` | `dl.hw-summary-list` (no `label` input) |
| `hw-summary-card`, `hw-confirmation-panel` | the `section` (`title` is the default name) |
| `hw-popover` | `div.hw-popover-panel[role=region]` |
| `hw-menu` | `div.hw-menu-content[role=menu]` |
| `hw-filter-panel` | `form.hw-filter-panel` |
| `hw-filter-group` | `details.hw-filter-group` (its `summary` is the default name) |
| `hw-results-view` | `section.hw-results` (`title` is the default name) |
| `hw-carousel` | `section.hw-carousel[role=region]` |
| `hw-accordion` | `div.hw-accordion`, which then has `role="group"` (no `label` input) |
| `hw-table`, `hw-data-table` | the `table` (the caption is the visible name) |
| `hw-dialog`, `hw-drawer` | the native `dialog` (`title` is the default name) |
| `hw-tree-view`, `hw-calendar` | `ul[role=tree]`, `table.hw-calendar-grid`; also named by a surrounding `hw-field` |
| `hw-progress`, `hw-meter` | the native `progress` / `meter` element |
| `hw-timeline` | `ol.hw-timeline` |
| `hw-result-list` | `ul.hw-result-list`, or `div.hw-result-sections`, which then has `role="group"` |
| `hw-icon-button` | `button.hw-icon-button` |
| `hw-notification-list` | `section.hw-notification-list` (`label` is its visible `h2`, which names it through `aria-labelledby`) |
| `hw-feedback` | `div.hw-feedback[role=group]` (`label` is the visible question, which names it through `aria-labelledby`) |
| `hw-card` | `article.hw-card` or `a.hw-card` (no `label` input) |

```html
<h2 id="results-heading">النتائج</h2>
<hw-pagination aria-labelledby="results-heading" [(page)]="page" [totalPages]="12" … />
<hw-popover aria-labelledby="filters-title" triggerLabel="التصفية"><h3 id="filters-title">تصفية النتائج</h3>…</hw-popover>
```

`hw-side-navigation` / `nav[hwSideNavigation]` is the host-root case: the element
itself is the landmark, so `aria-label` and `aria-labelledby` written on it, also
with `[attr.aria-label]`, stay on it and name it. While `label` is given it is
written as the `aria-label` of the element and the application's own value
returns when `label` is removed: give one source of the name.

### Where attributes land

An Angular component is an element of its own. Two kinds exist, and the kind
decides where `class`, `id`, `style` and ARIA attributes written on the element
end up.

The host is the root: the element is the styled, named element itself and its
template is only the content. Class, id, `data-*` and aria attributes written on
it, also with `[attr.…]`, are on the element the stylesheet and assistive
technology see, and there is no inner element with the component's class.

| Host | Class and what the component writes on it |
| --- | --- |
| `hw-alert` | `hw-alert`, `data-tone`, `data-variant`, `role` (from the `role` input or the tone) |
| `hw-badge`, `hw-chip` | `hw-badge` / `hw-chip`, `data-tone`, `data-variant`, `data-size` (chip) |
| `hw-skeleton` | `hw-skeleton`, `aria-hidden="true"`, `data-variant` |
| `hw-spinner` | `hw-spinner`, `role="status"`, `data-size` |
| `hw-avatar` | `hw-avatar`, `data-size`, `data-variant`; `role="img"` and `aria-label` only while no image is shown |
| `hw-avatar-group`, `hw-button-group` | `hw-avatar-group` / `hw-button-group`, `role="group"`; `aria-label` only while `label` is given |
| `hw-empty-state` | `hw-empty` |
| `hw-stat` | `hw-stat`, `data-tone`, `data-variant` |
| `hw-cookie-consent` | `hw-cookie-consent`, `role="region"`, `hidden` while closed, `data-variant`; `aria-labelledby` unless the application names the host |
| `a[hwLink]`, `button[hwButton]`, `a[hwButton]` | directives on the application's own element |
| layout hosts, `hw-side-navigation` | see Responsive composition and Side navigation |

An attribute such a host writes only at times (`role` and `aria-label` of
`hw-avatar`, `aria-label` of the two groups, `aria-labelledby` of
`hw-cookie-consent`, `aria-busy` of `hwButton`, the link attributes of `hwLink`)
is written while the component has a value for it, and what the application
wrote comes back otherwise. The attributes in the table that are always written
belong to the component: use the input of the same purpose (`role`, `variant`,
`tone`, `size`, `type`, `disabled`).

The host is a wrapper: the component renders a native element inside the host,
and `aria-label`, `aria-labelledby` and `aria-describedby` written on the host
are inputs of those names that reach that element; the host keeps none of them,
on the server too, and keeps `id`, `class` and `style`. These are the value
controls (see "Attributes on wrapper hosts"), the components listed under Names,
and `hw-card`. Write the attributes statically or bind them as
`[aria-label]="expr"`; `[attr.aria-label]`, `[attr.aria-labelledby]` and
`[attr.aria-describedby]` on a wrapper host are not supported. The wrapper hosts
`hw-progress`, `hw-meter`, `hw-description-list`, `hw-timeline`,
`hw-notification-list` and `hw-feedback` are block boxes. `hw-divider` renders
its `hr` inside the host.

```html
<hw-badge class="mine" id="state" tone="success">مقبول</hw-badge>        <!-- hw-badge.hw-badge.mine#state -->
<hw-card aria-labelledby="summary-title" id="summary">…</hw-card>         <!-- hw-card#summary > article.hw-card[aria-labelledby] -->
<hw-progress aria-label="رفع الملف" [value]="40" />                        <!-- hw-progress > progress.hw-progress[aria-label] -->
```

### Loading skeletons

Skeletons are decorative. Announce the loading state once, with a container
that has `role="status"` and holds a visually hidden text followed by the
skeletons. The text is application text. When the content arrives, replace the
whole container with it.

```html
<div role="status">
  <span class="hw-sr-only">جارٍ تحميل الطلبات</span>
  <hw-skeleton variant="text" style="inline-size: 70%" />
  <hw-skeleton style="block-size: 4rem" />
</div>
```

`aria-busy="true"` may be added to the region that is being filled; it is never
combined with `aria-label` on an element that has no role.

### Stat with a currency value

`value` and `trend` are text inputs. Rich content is projected with
`[hwStatValue]` and `[hwStatTrend]`, so a currency value can carry the currency
name for assistive technology, as [Saudi riyal display](../../docs/saudi-riyal.md)
describes:

```html
<hw-stat label="الرسوم" trend="12%" trendTone="success">
  <bdi hwStatValue>120 <span class="hw-riyal" aria-hidden="true">⃁</span><span class="hw-sr-only">ريال سعودي</span></bdi>
</hw-stat>
```

### Stat with a chart

The application draws the chart. A screen reader finds one picture with the name
`chartLabel`, so the name says the result and not the kind of chart. The arrow of
`trendDirection` is hidden from a screen reader too, and `trendLabel` says it:

```html
<hw-stat label="Open requests" icon="file-01" [value]="1240" unit="requests"
  trend="12%" trendDirection="up" trendLabel="Up:" trendTone="danger"
  chartLabel="Requests rose from 200 in January to 1,240 in June">
  <my-sparkline hwStatChart [values]="months" />
  <a hwStatActions hwLink href="/requests">All requests</a>
</hw-stat>
```

The chart stands beside the value where the card has the room and below it where
it has not; `chartPlacement="bottom"` gives a large chart the whole width.

### Trigger

Put `hwPopoverTrigger` or `hwMenuTrigger` on your own button, a direct child of
`hw-popover` or `hw-menu`. The directive keeps `aria-expanded`, `aria-controls`,
`aria-haspopup` (Menu) and `disabled` on it, opens and closes the panel and gets
the focus back. It combines with `hwButton`, whose own `disabled` and `loading`
stay in force.

```html
<hw-menu label="إجراءات الطلب" [items]="actions" align="end" (action)="run($event)">
  <button hwMenuTrigger hwButton variant="ghost" type="button" aria-label="المزيد"><span class="hw-icon" data-icon="menu-01" aria-hidden="true"></span></button>
</hw-menu>
```

Without the directive both render the packaged button, named by `triggerLabel`,
which is required only then, and styled by `triggerVariant` (default
`secondary`; any Button variant).

`align` (`start` by default, or `end`) is the edge of the trigger that the panel
lines up with. An open panel is never wider than the viewport and moves back
inside it on opening and on resize, in both directions of text.

### Changed in 0.3.0 outside form controls

Renamed and removed, without aliases:

- `hw-dialog`, `hw-drawer`: `describedBy` → `aria-describedby`:
  `[describedBy]="id"` → `[aria-describedby]="id"`.
- `hw-date-picker`: `[describedBy]="id"` → `[aria-describedby]="id"`; the element
  `#<id>-date-error` → `#<id>-error`.
- Accordion: `HwAccordionItem.id` → `value` (`{id: 'a', …}` → `{value: 'a', …}`);
  the toggle output is replaced by `[(expanded)]`, the values of the open items.
- Stepper: `[steps]="x"` → `[items]="x"`; every step needs a `value`
  (`{label: 'Details'}` → `{value: 'details', label: 'Details'}`); `current` is
  the value of the current step (`[current]="1"` → `[activeIndex]="1"`); add
  `completeLabel="…"` and `upcomingLabel="…"`.
- DataTable: `(sortChange)="f($event)"` → `[(sortKey)]="key"
  [(sortDirection)]="direction"`, or `(sortKeyChange)` and `(sortDirectionChange)`.
- Menu: `HwMenuItem.id` → `value` (`{id: 'edit', …}` → `{value: 'edit', …}`);
  `.hw-menu-panel` → `.hw-menu-content`.
- TreeView: `[nodes]="x"` → `[items]="x"`; `[(expandedIds)]="e"` →
  `[(expanded)]="e"`; add `[getExpandLabel]="fn"` and `[getCollapseLabel]="fn"`;
  `span.hw-tree-toggle` → `button.hw-tree-toggle`.
- PortalHeader: the public field `menuOpen` → `open` (`header.menuOpen` →
  `header.open`, or bind `[(open)]`); `a.hw-portal-brand:not([href])` →
  `div.hw-portal-brand`.
- ServiceCard: `duration="3 days" fee="Free"` → `[metadata]="[{term, description}, …]"`.
  ServiceDetails: `[details]` → `[metadata]`.
- Calendar with `calendar="islamic-umalqura"`: add `unsupportedMessage="…"`.
- Link: the component `hw-link` / `HwLinkComponent` is removed; the link is the
  directive `a[hwLink]` / `HwLinkDirective` on your own anchor:
  `<hw-link href="/x" variant="neutral">Text</hw-link>` →
  `<a hwLink href="/x" variant="neutral">Text</a>`; `target="_blank"` →
  `external` (or keep `target` and write `rel` yourself); import
  `HwLinkDirective` in place of `HwLinkComponent`.
- Alert: the input `dismissible` is removed; the button is rendered while
  `(dismissed)` is bound: `<hw-alert dismissible closeLabel="Close"
  (dismissed)="hide()">` → `<hw-alert closeLabel="Close" (dismissed)="hide()">`.
- Chip: the input `removable` is removed in the same way: `<hw-chip removable
  removeLabel="Remove" (removed)="fn()">` → `<hw-chip removeLabel="Remove"
  (removed)="fn()">`.
- Skeleton: the inputs `width` and `height` are removed: `width="X"` →
  `style="inline-size: X"`, `height="Y"` → `style="block-size: Y"` (or
  `[style.inline-size]="x"`).
- IconButton: `describedBy="id"` → `aria-describedby="id"`;
  `[describedBy]="id"` → `[aria-describedby]="id"`.
- AvatarGroup: `[avatars]="people"` → `[items]="people"`; the items are
  `HwAvatarItem` and may carry `initials`, `size` and `variant`.
- Timeline: the items are `HwTimelineItem`: `state` → `status`; `'pending'` →
  `'upcoming'`; `time` → `dateLabel`; add a unique `id` to every item.
- NotificationList: `HwNotificationItem`: `{unread: true}` → `{read: false}`, items
  without `unread` → `{read: true}`; `time` → `dateLabel` (with `dateTime` for
  the machine-readable value).
- Feedback: `[(value)]` is `HwFeedbackValue` instead of `boolean | null`:
  `[(value)]="helpful"` → `[(value)]="feedback"` with
  `feedback = {helpful: null, comment: ''}`; read `$event.helpful` in
  `(valueChange)`; add `commentLabel="…"` and `submitLabel="…"`. The success text
  is shown after the submit, which emits `(feedback)`, no longer on the choice.
- CookieConsent: `[(visible)]="x"` → `[(open)]="x"`; `(visibleChange)` →
  `(openChange)`; `description` is required.

Changed defaults and markup:

- Tooltip: the host is the wrapper and the projected element marked
  `hwTooltipTrigger` is the trigger: `<hw-tooltip content="T">term</hw-tooltip>` →
  `<hw-tooltip content="T"><span hwTooltipTrigger tabindex="0">term</span></hw-tooltip>`;
  for a control `<hw-tooltip content="T"><button hwButton hwTooltipTrigger>…</button></hw-tooltip>`.
- Popover and Menu: the packaged trigger is a secondary button; add
  `triggerVariant="primary"` to keep the old look. Both close when focus moves
  outside them.
- `label` is optional with `aria-label` or `aria-labelledby` on the components
  listed under Names; replace `[attr.aria-label]="x"` on a wrapper host by
  `[aria-label]="x"`.
- DatePicker: the produced message is `p#<id>-error.hw-error[role=alert]` after
  the hint; the label has an id and the required marker.
- Calendar: the tab stop of an empty calendar is today when it is shown and
  available (was the first day of the month). A calendar or picker shows the
  month of its value only when the value is inside `min` and `max`, else
  today held inside `min` and `max`; each opening of the picker starts from
  the selected day. A month button is disabled only when the whole
  neighbouring month is outside `min` and `max`. A bound or written value
  beyond `max` does not move the month.
- Carousel and Pagination: the arrow at a bound is `aria-disabled="true"` and
  focusable, no longer `disabled`: `[data-hw-next]:disabled` →
  `[data-hw-next]:is(:disabled, [aria-disabled='true'])`.
- Table and DataTable: the wrapper is named by `aria-labelledby` = the caption id
  (`.hw-table-wrap[aria-label]` → `.hw-table-wrap[aria-labelledby]`); an empty
  caption is not rendered; cells of a column without `cell` are unchanged.
- Stepper: `.hw-step small.hw-hint` → `.hw-step > p.hw-hint`; without `current`
  and `activeIndex` no step is current (was the first).
- Breadcrumb: `current: true` on an item chooses the current page; the last item
  is the default.
- TreeView: items carry `--hw-tree-depth` and no inline padding; the tree and its
  hint and error use the ids of the other value controls (`{id}-hint`, `{id}-error`).
- ServiceCard: `article > header.hw-card-header, div.hw-card-body,
  footer.hw-card-footer`; the title is no longer a link, `href` is optional and the
  packaged action is `a.hw-link`, rendered only with `href`. Project
  `<a hwButton variant="secondary" hwServiceAction href="…">` to keep a button.
- ServiceDetails: the root is an `article`; requirements are `section > h3 + ul`
  (`.hw-service-details > ul` → `.hw-service-details > section > ul`); the
  description paragraph is rendered only when given; facts are a stacked
  description list; actions go into the footer:
  `<button hwButton>Start</button>` → `<button hwButton hwServiceAction>Start</button>`.
- Dialog and Drawer: an empty footer region is hidden by the stylesheet.
- Button: `<button hwButton>` without a type is `type="button"` and no longer
  submits its form: `<button hwButton>` that submits → `<button hwButton
  type="submit">`. `[attr.disabled]="x ? '' : null"` → `[disabled]="x"`;
  `[attr.aria-busy]` → `[loading]`.
- The host is the root, where it used to wrap an element with the class: Alert,
  Badge, Chip, Skeleton, Spinner, Avatar, AvatarGroup, ButtonGroup, EmptyState,
  Stat and CookieConsent. Selectors: `hw-alert > .hw-alert` → `hw-alert.hw-alert`
  (or `.hw-alert`), and the same for `hw-badge > .hw-badge`, `hw-chip > .hw-chip`,
  `hw-skeleton > .hw-skeleton`, `hw-spinner .hw-spinner`, `hw-avatar > .hw-avatar`,
  `hw-button-group > .hw-button-group`, `hw-stat > .hw-stat`,
  `hw-cookie-consent > .hw-cookie-consent`; `.hw-avatar-group > hw-avatar >
  .hw-avatar` → `.hw-avatar-group > .hw-avatar`; `section.hw-empty` → `.hw-empty`.
- Default values are no longer written as attributes: `data-variant="soft"`
  (Badge, Chip), `data-variant="default"` (Alert, Card, ButtonGroup),
  `data-size="md"` and `data-variant="circle"` (Avatar),
  `data-orientation="horizontal"` (ButtonGroup), `data-variant="stacked"`
  (DescriptionList) and `data-tone="neutral"` (Stat) appear only when the input
  is given: selectors on those values → `:not([data-variant])` and so on.
- Alert: without `role` a danger alert is `role="alert"` (was `status` for every
  tone): `<hw-alert tone="danger">` that must stay polite → `<hw-alert
  tone="danger" role="status">`.
- Card and IconButton: `aria-label`, `aria-labelledby` and `aria-describedby` on
  the host are forwarded to the article, anchor or button:
  `[attr.aria-label]="x"` on `hw-card` → `[aria-label]="x"`.
- Progress: one `progress.hw-progress` named by `aria-label`, where it rendered
  `label.hw-stack > span + progress`; render a visible label yourself where it is
  wanted: `<span id="p">Upload</span><hw-progress aria-labelledby="p" [value]="v" />`.
  `value` and `max` are written as given (were clamped; a `max` that was not
  positive became 100): clamp in the application if the raw attribute matters.
- Meter: one `meter.hw-meter` named by `aria-label`, where it rendered
  `label.hw-meter > span + meter`; `low`, `high` and `optimum` have no defaults
  (were 25, 75, 100): add `[low]="25" [high]="75" [optimum]="100"` to keep the
  coloured regions.
- Spinner: `hw-spinner.hw-spinner[role=status] > span.hw-sr-only`, where it
  rendered `span[role=status] > span.hw-spinner + span.hw-sr-only`; `label` is
  no longer a required input, so `label=""` on a decorative spinner can go.
- EmptyState: an icon projected as plain content moves to
  `<span hwEmptyIcon>…</span>` and the action to an element with `hwEmptyAction`.
- Stat: the trend is the `trend` input or `[hwStatTrend]` inside the packaged
  `span.hw-stat-trend`: `<span class="hw-stat-trend" data-tone="success">12%</span>`
  inside `hw-stat` → `trend="12%" trendTone="success"`.
- NotificationList: the section is labelled by a visible `h2`
  (`aria-labelledby`), where it had `aria-label`; items are
  `li[data-state] > h3, hw-badge, p, time, buttons`, where they were
  `li.hw-notification[data-unread] > div`; an empty list is a `p`, where it was
  an `li`: `[data-unread='true']` → `[data-state='unread']`; `.hw-notification`
  → `.hw-notification-list > ul > li`. `unreadLabel` is a visible badge, where it
  was screen-reader-only text. `(markedRead)` with `getMarkReadLabel(item)` is new.
- Feedback: `div.hw-feedback[role=group]` with a comment step and a submit
  button; see the Feedback row.
- CookieConsent: the region stays in the document with `hidden` when closed
  (was removed); the buttons are in `div.hw-button-group` in the order Accept,
  Reject, Preferences; the region is named by its heading through
  `aria-labelledby`.
- `label` is optional with `aria-label` or `aria-labelledby` on `hw-progress`,
  `hw-meter`, `hw-timeline`, `hw-icon-button`, `hw-notification-list`,
  `hw-feedback`, `hw-spinner`, `hw-button-group` and `hw-avatar-group`.

## Interaction guarantees

- Combobox options preserve values and display labels. Search normalization is
  shared with core and folds case, diacritics, tatweel and the Arabic letter
  variants (أ إ آ ٱ, ؤ, ئ, ى, ة); an option's `keywords` are matched and never
  rendered. Typing clears the committed value. Arrow keys move the active option,
  PageDown/PageUp move it by the options the open list shows, Home/End move the
  text caret, Enter commits the active option or, without one, the best match of
  the typed query, and Escape/Tab/blur close without silently selecting. Unmatched query text fails native required validation; composition input and modified editing shortcuts are preserved. The input keeps
  focus through `aria-activedescendant`. Disabled options cannot be committed.
- Tabs share core's wrapping navigation, skip disabled tabs, and follow RTL for
  horizontal arrows. Manual activation uses native button Enter/Space. Panels
  stay mounted; hidden panels leave the focus order. The tab list is rendered
  by `hw-tabs` and each panel by its `hw-tab`, in tab order after the list.
- Dialog uses native `showModal()`/`close()` after view creation. Native modality,
  focus containment and Escape behavior require a browser with dialog support.
  Close and destruction restore the opening trigger when it remains connected.
  No DOM globals are touched at module evaluation. A server render leaves the
  dialog closed; the browser opens it during view initialization.
- TextField and NumberField write a value into the native input only when the
  model changes from outside (an input binding, `writeValue`, a form reset) and
  the input does not already show it. Typing `-5` commits `-5`, typing `1e2`
  commits `100` in NumberField and the string `1e2` in TextField, and editing
  one segment of a date keeps the other segments.
- The library imports no global CSS. HTML text is interpolated, never trusted HTML.
  Theme selectors and CSS logical properties come from the shared style package.

## Server rendering and hydration

Every exported component and directive renders with `@angular/platform-server`
without throwing and without logging an error, and the result can be hydrated
with `provideClientHydration()`. On the server the components emit markup only:

- Tab overflow measurement, content navigation tracking, accordion motion,
  read-only choice guards and document-level listeners start in the browser.
  The core observers also return inert handles when the DOM has no layout.
- Native constraint validation (`setCustomValidity` in Combobox, TagInput,
  MultiSelect and DatePicker) is applied in the browser; the server DOM has no
  such method. `required`, `aria-invalid` from `error` and messages are in the server markup.
- The forwarded `aria-label`, `aria-labelledby`, `aria-describedby` and
  `aria-invalid` are on the inner control in the server markup and not on the
  host. No reset, focus or invalid handling runs on the server: the form of a
  value control is observed after the first render in the browser. State that
  only an interaction produces starts empty on both sides: no `aria-invalid`
  from a failed submission, no rejection message, empty status elements.
- A Combobox with `open` and a PasswordField with `visible` render open and
  visible on the server as on the client. Projected options of `hw-select` and
  projected content of `hw-file-upload` and `hw-file-dropzone` are in the server
  markup; the selection of a projected option is applied on hydration.
- Dialog, Drawer, NavigationDrawer and the DatePicker dialog are rendered closed.
- CopyButton is rendered idle, with its empty status element. It reads no
  `navigator`, starts no timer and does not call a `text` function until the
  reader activates it.
- SideNavigation and NavigationDrawer render the whole list, with `open` on the
  groups that hold the current page or are expanded and `aria-current="page"`
  on the current link, so a prerendered page shows the right group open before
  hydration. Nothing is measured or scrolled on the server.
- The layout hosts carry their class and custom properties in the server markup.
- The hosts that are the root (see "Where attributes land") carry their class,
  role, name and `data-*` attributes in the server markup: the role of an alert,
  `role="img"` and the name of an avatar without an image, `role="group"` and
  the name of a button group, `role="region"`, `aria-labelledby` and `hidden` of
  a closed CookieConsent. `type`, `disabled` and `aria-busy` of `hwButton` and
  the attributes of `hwLink` (a disabled link has no `href`) are in the server
  markup; the capturing listeners of a disabled link are added in the browser.
- A dismiss, remove, read or preferences button is in the server markup when
  its listener is bound in the template. Feedback renders its comment step on
  the server when the value already has an answer, and its status element empty.
  The icon region of EmptyState and the regions of Stat are rendered without
  whitespace on both sides, so an empty one stays `:empty`.
  No focus hand-over, timer or listener runs on the server.
- An accordion item that is open is rendered as `<details open>`, and an
  exclusive group keeps its native `name`; `aria-expanded`, `inert` and motion
  are added when the browser takes over.
- Each `hw-tab` renders its own panel, so projected tab content stays in the
  view that declares it. Angular can therefore hydrate a tabset in place.

Generated identifiers come from one injectable source per application
(`HwIdSource`, provided in the root injector). The server render and the
hydration of a page create their components in the same order and therefore
produce the same identifiers, and two server renders of a page produce identical
markup. Applications that share a document set Angular's `APP_ID`, which becomes
part of every generated identifier. An identifier the application passes always
wins: `controlId`, `id` (Tabs), `titleId` (Dialog, Drawer, NavigationDrawer),
`tooltipId` (Tooltip), `panelId` (Popover, Menu), `rangeTooltipId` (Calendar),
`mainId` and `navigationId` (PortalHeader; PortalLayout takes the second in
`headerProps`), `groupName` (Accordion).
Inputs named like a native attribute (`title` on Alert, EmptyState and
CookieConsent, `align` on Tooltip) are not left as attributes on the element;
the `role` of `hw-alert` is on the host, which is the alert. Generated ids of
this family: `{id}-title` (NotificationList, CookieConsent) and `{id}-label`
(Feedback).

Packaged in-page links (the AppShell, PortalHeader and PortalLayout skip links
and the ContentNavigation links) are rendered as the bare `#id`, on the server
and on the first client render. In the browser, from the reader's first
interaction, the `href` of each link resolves to the current document under any
`<base href>`, a plain activation scrolls to and focuses the target without
writing the URL, and modified clicks keep browser behaviour with the corrected
address. `NgModel` delivers its value in a microtask after the first render, so
a calendar bound through `ngModel` rebuilds its day grid once after hydration;
`[(value)]` and reactive forms do not.

Evidence: `packages/angular/test/ssr.test.ts` renders every export with minimal
inputs, and every value control through `[(value)]`, `ngModel` and
`formControl`; it fails on a rejected render, a logged error or an exception
from a timer. `packages/angular/test/hydration.test.ts` renders the same pages
in a separate process and hydrates them in jsdom. Both use the JIT compiler
and a simulated DOM. They do not replace a production Angular CLI build
checked in a browser.

## Example and limits

`examples/angular` demonstrates a bilingual service discovery/application/review
flow, conditional guidance, file selection, and locally simulated request tracking.
It imports the built APF library and loads `@angular/compiler` intentionally for a
small Vite JIT demonstration. This is **not** a production Angular CLI AOT app,
server rendering proof, or hydration certification. Use the normal Angular build
pipeline for a production application. No request or file is submitted externally.

The combobox is local and single-select. Table and DataTable take a `cell`
template per column and Accordion a `titleTemplate` and a `contentTemplate`; no
component accepts an HTML string.

```html
<hw-accordion [items]="questions" [titleTemplate]="title" [contentTemplate]="answer" />
<ng-template #title let-item let-index="index">{{ index + 1 }}. {{ item.title }}</ng-template>
<ng-template #answer let-item><p>{{ item.content }}</p><a [href]="item.href">{{ item.linkText }}</a></ng-template>

<ng-template #reference let-row><a [href]="row.href">{{ row.id }}</a></ng-template>
<hw-table caption="الطلبات" emptyMessage="لا توجد طلبات" [rowKey]="byId" [rows]="rows"
  [columns]="[{key: 'id', label: 'المرجع', rowHeader: true, cell: reference}, {key: 'title', label: 'العنوان'}]" />
```

## Expanded components

Every component below is standalone, exported as `Hw{Name}Component`, and uses
`hw-kebab-case` selectors. Value controls support both `[(ngModel)]`/reactive forms
and `[(value)]` (choose one), with inherited `controlId`, `label`, `name`, `hint`,
`error`, `required`, `disabled`, and `readOnly`. An optional `label` or
`placeholder` that is absent renders nothing: no empty `<label>` or `<legend>` and
no empty `placeholder` attribute. The radio and the checkbox group, Calendar,
DatePicker, FileDropzone, SearchField, ToggleGroup and TreeView cannot be used without a name: `label` is required unless
`aria-label`, `aria-labelledby` or a surrounding `hw-field` gives one, and a
missing name is reported once in development. Angular form reset clears string
and array controls, empties NumberField, restores Slider to `min`, and RangeSlider
to `[min,max]`. Native range, radio, and checkbox controls retain browser keyboard
behavior. Readonly controls retain submitted values where HTML permits it.

| Component | Inputs, outputs and composition |
| --- | --- |
| InputGroup | Project `[hwInputStart]`, a labeled native/control input, and `[hwInputEnd]` (import `HwInputStartDirective`, `HwInputEndDirective`); an addon element exists only while its region is projected. Addons remain ordinary content, so label decorative icons appropriately. |
| PasswordField | String value; `size` (also of the toggle) and `variant` as for TextField; `autocomplete` (written only when given: name `current-password` or `new-password`), `placeholder`; required `showLabel` and `hideLabel`. `[(visible)]`: `visible` (false; a value written once is the initial state) and `(visibleChange)`, emitted once per activation of the toggle and when a native reset hides a visible value, never when the application changes `visible`. The toggle keeps the same input and is ignored while the input is disabled. A value written by Angular Forms does not change visibility. |
| SearchField | String value/CVA; `size` (also of the search button) and `variant` as for TextField; `label` (required unless `aria-label` or `aria-labelledby` names the input); `placeholder`, `autocomplete` (written only when given; `off` with `suggestions`), `autofocus`; required `clearLabel`; `showSearchButton` (false) renders the search button, and `searchLabel` names it and is required only while it is on; Enter runs the search without the button. Optional `suggestions`, `maxSuggestions` (8), and with suggestions `getResultsMessage(count)`. The suggestion list takes the name of the input; `searched(query)` output and public `focus()`. |
| NumberField | `number \| null` value; `size`, `variant`; `min`, `max`, `step` (number or `any`). `incrementLabel` and `decrementLabel` name the two step buttons, which are rendered while both are given (one alone warns and renders none): they call the input's own `stepUp()` / `stepDown()`, start an empty field from `min` or 0, carry `aria-disabled="true"` at a limit and on a read-only field, and are disabled with the field. Empty/invalid native numeric input maps to null. Text that is not yet a number (`-`, `1e`) emits null and stays in the input, so `-5` and `1e2` commit -5 and 100. Native step/min/max validation remains active. |
| Slider | Number value (the initial value is the `value` input, default 0; a null write restores `min`); `min`, `max`, `step`, `readOnly`. `showValue` (false) renders `output.hw-slider-value` after the input, with `formatValue(value)` when given, else the value as it is. `aria-valuetext` is written only when `formatValue` is given. `required` shows the marker and is not written on the range input. |
| RangeSlider | `[lower,upper]` (a null write restores `[min, max]`); `min`, `max`, `step`, required `lowerLabel` and `upperLabel` (visible), `lowerName`, `upperName`; optional `formatValue(value)`, which gives each thumb its `aria-valuetext`, and `getRangeLabel(lower, upper)`, the visible text of the range: no number format and no separator is built in. `fieldset.hw-field.hw-range-slider > legend.hw-label, label.hw-label { lowerLabel, input.hw-slider#{id}-lower }, label.hw-label { upperLabel, input.hw-slider#{id}-upper }, output.hw-range-slider-value (only with getRangeLabel), p.hw-hint, p.hw-error`. Crossing thumbs stop at the other value; absent distinct names, `name` submits two ordered values. |
| Rating | Numeric value, `max` (1–20), required `getRatingLabel(value,max)`; named native radio choices. |
| `HwRatingDisplayComponent / hw-rating-display` | Numeric `value=0`, `max=5` (1–20), `showValue=true`, required `getValueLabel(value,max)`, which returns the whole text alternative (for example the subject and its score); noninteractive fractional aggregate score with one accessible image name. |
| PinInput | String value, `length`; one numeric input with `one-time-code` autocomplete and `pattern="[0-9]{N}"`. Typed, pasted, dropped and autofilled text is normalised before the length is applied: Arabic-Indic and Persian digits become ASCII, every other character is dropped, then the code is cut to `length`, so separators cost no digit. The input carries no `maxlength`; one more character typed into a full code changes nothing. An incomplete code is `aria-invalid` after blur until it is complete, empty or reset. `(completed)` emits the code once, after `(valueChange)`, when the reader has entered its last digit; not for a value the application writes and not for a reset. |
| IdentifierField | String value: the canonical identifier (Latin digits, upper-case letters, no separators), complete or not. Required `format` and `invalidMessage`; `placeholder`, `autocomplete`; `size` and `variant` as for TextField. `label` is required unless `aria-label`, `aria-labelledby` or a surrounding `hw-field` names the input. `format` is `national-id`, `residency` or `commercial-registration` (ten digits that start with 1, 2 and 7; nothing else about them is checked), `iban` (the Saudi IBAN: `SA` and 22 more characters, check digits included), or a rule `{length, prefix?, characters: 'digits' \| 'alphanumeric', groups?, check?: 'mod-97'}`, for example `{ length: 10, prefix: ['1', '2'], characters: 'digits' }` for a national ID or a residency number. A format says how a number is written, never that it was issued. `div.hw-field > label.hw-label, input.hw-input.hw-identifier-field[dir=ltr], input[type=hidden] (with groups and a name), p.hw-hint, p.hw-error`. Typed and pasted text loses spaces, hyphens and direction marks and Arabic-Indic and Persian digits become ASCII; every other character stays in view, and the input carries no `maxlength`. A format with groups shows them while the field is idle and the plain number while it is edited; the value never holds the spaces. The keys are those of a native text input. The message appears when focus leaves the field, after the click when a press takes it away, or after a failed submission; the application's `error` replaces it. Angular Forms errors, none while the control is disabled or read-only: `required` for an empty required field, and `identifier: {violation, actual}`, where `violation` is `incomplete` for the beginning of a number and `invalid` for any other, and `actual` is the canonical text. Public `focus()`. |
| TagInput | `string[]`; `placeholder`; required `getRemoveLabel(tag)`; `requiredMessage` is required with `required`. `div.hw-field > label.hw-label, div.hw-tag-input, p.hw-hint, p.hw-error`; the box holds only `ul[role=list]` (always rendered) and the text input; a chip is `li.hw-chip` with the tag, a bare remove button and a hidden input. Enter or comma commits a unique trimmed tag; there is no Add button; Backspace in an empty draft removes the last tag and keeps focus in the input. After a remove button is activated, focus goes to the next chip's remove button, else the previous one, else the text input. Read-only and disabled render the remove buttons disabled. A required TagInput explains the requirement in its hint. |
| MultiSelect | `string[]`; `options: Option[]`; required `searchLabel` (the visible label of the filter input, not a placeholder), `emptyMessage` and `getResultsMessage(count)`, which is announced politely after the reader filters (the status exists, empty, from the first render); optional `getSelectedMessage(count)`, with which `p.hw-multi-select-selected[role=status]` is rendered; optional `placeholder`; `requiredMessage` is required with `required`. `fieldset.hw-field.hw-multi-select > legend.hw-label, label.hw-label[for], input.hw-input[type=search], div.hw-multi-select-options > label.hw-choice > input.hw-checkbox + text, span.hw-sr-only[role=status], p.hw-multi-select-selected, input[type=hidden] per selected value, p.hw-hint, p.hw-error`. Selected values remain in FormData when the filter hides their checkboxes. Read-only keeps the checkboxes focusable (`aria-disabled="true"`, not disabled), ignores pointer and Space, and keeps filtering and submission. `aria-invalid` is on the fieldset and the filter input. A required MultiSelect explains the minimum in its hint. |
| Calendar | ISO Gregorian string value; `[(month)]` (any ISO date inside the month; it reports once when browsing or a form reset shows another month), `min`, `max`, `calendar: gregory/islamic-umalqura`, `weekStartsOn`, `dir`, `headingLevel` (the month, 3); required `locale`, `previousLabel` and `nextLabel`; `label` names the grid and is required unless `aria-label`, `aria-labelledby` (both forwarded to `table.hw-calendar-grid`; `aria-describedby` joins the hint and error ids there) or a surrounding `hw-field` names it. `rangeLabel` and `unsupportedMessage` are required with `calendar="islamic-umalqura"`: `rangeLabel` names the supported-range information, one focusable `span[role=img]` described by its tooltip (id `rangeTooltipId`); `unsupportedMessage` is announced through the one `p.hw-sr-only[role=status]` after the grid, which is present and empty from the first render, while the value is outside the Umm al-Qura range. Optional `isDateDisabled(isoDate)`: a rejected day is a disabled button, is never the tab stop and is passed over by the arrow keys (the predicate runs while rendering, on the server too, and must be pure). Optional `getDayLabel(isoDate)` replaces the Intl day name. `locale` has no default: while it is empty the toolbar and the grid are not rendered. The tab stop is the day that last had focus, the selected day, today, the first day of the month, the first available day. Grid supports RTL-aware arrows, Home/End, PageUp/Down and Shift+PageUp/Down (year). Bounds restrict selection/focus. A native reset returns the value and the month. A standalone calendar renders no Gregorian/Hijri switch. |
| DatePicker | ISO Gregorian value, a custom text field (`size` and `variant` as for TextField) and modal calendar. Accepts Calendar range inputs, `dir`, `isDateDisabled(isoDate)` and `getDayLabel(isoDate)`. `headingLevel` (2) is the level of the dialog title; the month is one level below it. `label` is required unless `aria-label`, `aria-labelledby` or a surrounding `hw-field` names the input; `aria-describedby` and `aria-invalid` are forwarded to the input as well. Required: `locale`, `calendarLabel` (dialog title and name of the calendar), `openLabel`, `closeLabel`, `previousLabel`, `nextLabel`, `rangeLabel`, `invalidMessage` and `unsupportedMessage`; `calendarSystemLabel` (name of the Gregorian/Hijri switch, which belongs to the picker), `gregorianLabel` and `hijriLabel` are required while the switch is shown, and `[calendarSwitchable]="false"` renders none (default true); `unavailableMessage` is required with `isDateDisabled`. `placeholder` is optional and has no default. The message for a typed date that is malformed, outside `min`/`max`, outside the calendar's range or rejected by `isDateDisabled` (checked in that order) is the one `p.hw-error#{id}-error` after the hint, with `role="alert"` and ISO dates in `bdi[dir=ltr]`; the application's `error` replaces it there, without a role. The same text is the input's custom validity; a missing text still blocks submission. Order: label (with id and required marker), control, hint, error. Angular Forms errors: `required`, `calendarUnsupported`, `calendarUnavailable: {actual}`, `calendarDate`. `locale` has no default: while it is empty the typed ISO date is shown as typed, no formatted date is announced and the calendar in the dialog is empty; the value and validation are unaffected. `output.hw-date-picker-value` announces the full date with the weekday. Switching reports through `[(calendar)]` and preserves the selected ISO date. Opening moves focus to the selected day, or today; closing returns it to the opener. A native reset returns the value, the draft and the month, closes the dialog and clears the message. |
| DateFields | ISO Gregorian value of a date the reader knows, such as a birth date, typed as day, month and year; `''` while the inputs are empty or hold no valid date. `calendar: gregory/islamic-umalqura`, `min` and `max` (inclusive ISO dates), `autocomplete` (`bday` becomes `bday-day`, `bday-month` and `bday-year`, in the Gregorian calendar only), `labelHidden` (false); `size` and `variant` as for TextField, for the three inputs, whose labels take the small text of `sm`. `label` is the legend, required unless `aria-label`, `aria-labelledby` or a surrounding `hw-field` names the group; a click on the label of that field focuses the day. Required: `dayLabel`, `monthLabel`, `yearLabel`, `incompleteMessage` and `invalidMessage`; `requiredMessage` is required with `required`, and `unsupportedMessage` with `calendar="islamic-umalqura"`. `fieldset.hw-field.hw-date-fields#{id} > legend.hw-label, div.hw-date-fields-inputs > label.hw-date-fields-part[data-part=day\|month\|year] > span.hw-label + input.hw-input#{id}-{part}, input[type=hidden] (with a name), p.hw-hint, p.hw-error`. Spaces and direction marks are removed and Arabic-Indic and Persian digits become ASCII; every other character stays in view, and the inputs carry no `maxlength`. Tab and Shift+Tab move through day, month and year; focus never moves to the next input by itself. The message appears when focus leaves the group, after the click when a press takes it away, or after a failed submission, with `aria-invalid` on the input to correct and ISO dates in `bdi[dir=ltr]`; the application's `error` replaces it and marks the group. Angular Forms errors, none while the control is disabled or read-only: `required` for an empty required group; `dateIncomplete: {part, actual}` for a missing text or a year of fewer than four digits; `calendarDate: {part, actual, min, max}` for a date that does not exist or lies outside `min` and `max`; `calendarUnsupported: {calendar, min, max, actual}` for a date outside the Umm al-Qura table, whose bounds are its `min` and `max`. `part` is the input to correct (`day`, `month` or `year`) and `actual` holds the three texts `{day, month, year}`, or the held value when the inputs cannot show it. Public `focus()`. |
| FileDropzone | `File[]`; `accept`, `multiple`, `maxSize` (bytes), `capture`, `form`, `readOnly`; `label` (required unless `aria-label`, `aria-labelledby` or a surrounding field names the input) and required `dropLabel` (the visible instruction, which describes the input and never names it); optional `getSelectedMessage(files)`, which when bound renders one visible `<p role="status">` after the input, empty until files are selected; `getRejectedMessage(rejected)`, required when `accept` or `maxSize` is set. One root: `div.hw-field.hw-file-dropzone[data-state=dragging\|error][data-hw-readonly=true] > label.hw-label, p.hw-file-dropzone-instruction#{id}-instruction, input[type=file], p[role=status], projected content, p.hw-hint, p.hw-error`. The dropzone renders no file list; compose `hw-file-upload-list` as projected content. A batch replaces the selection, and a batch with any rejected file (type, size, or more than one file without `multiple`) leaves the dropzone empty: `(rejected)` emits the rejected files once and `(valueChange)` emits `[]` only if files were held. The rejection is rendered as the one `p.hw-error` with `role="alert"` and marks the input `aria-invalid` until the next accepted selection or a reset; it sets no custom validity and does not block submission, and validation on the server stays the application's task. Only file drags are cancelled; over a disabled or read-only zone the drop effect is `none` and a drop changes nothing. `readOnly` keeps the input enabled, focusable and submitted with `aria-disabled="true"`, and blocks the chooser and drops; use `disabled` to exclude the files. Native picker and local drop handling; no upload/network side effect. Forms can clear files but cannot populate a picker from a stored path. |
| ToggleGroup | `label` (the legend; required unless `aria-label` or `aria-labelledby` names the group: without a name no legend is rendered and one warning is reported), `labelHidden` (false), `hint`, `error`, `required`, `name`, `form`, `readOnly`, required `options`, `variant: segmented/outline`; string value for single (empty value `''`) or `string[]` for `multiple` (empty value `[]`). Single: `label > input[type=radio] + text` per option, without class or span; multiple: `button.hw-button[data-variant=secondary][data-size=md][aria-pressed]` per option after a disabled hidden input that carries `form`, and one hidden input per selected enabled value inside the fieldset after hint and error. `required` asks for at least one option: the legend shows the marker, and a failed submission sets `aria-invalid` on the fieldset until an option is chosen or the form resets. The radios carry `required`; a multiple group needs `requiredMessage`, the validation text of a visually hidden unnamed checkbox inside the fieldset; as in MultiSelect it is native validity, not an Angular Forms error. A reset emits the initial selection once when it changed. `labelHidden` adds `hw-sr-only` to the legend, which stays the first child of the fieldset and the accessible name of the group. Hide the label only where the option texts make the purpose visible, as in a toolbar. |
| Popover | A `button[hwPopoverTrigger]` or `triggerLabel`; `align`; `label` is the accessible name of the panel and prints nothing (required unless `aria-label` or `aria-labelledby` is written on `hw-popover`, see Names; a visible heading is written in the content and referenced with `aria-labelledby`); `triggerVariant` (default `secondary`), `panelId` (the id of the panel; no id is left on the wrapper), `disabled` (an open popover closes, and reports it), `[(open)]` (a value written once is the initial state; `(openChange)` as in Dialog); methods `show()`, `close(restoreFocus?)` and `toggle()`; project interactive content into `div.hw-popover-panel[role=region]`. The content closes it through a template reference: `<hw-popover #p …><button (click)="p.close()">…`. Focus that is inside the panel then returns to the trigger, also when the application sets `open`; `close(true)` focuses the trigger in any case and `close(false)` never. Ordinary Tab order; closes on Escape pressed inside it (focus returns to the trigger), on an outside press and when focus moves outside (focus stays where it went). See Trigger. |
| Menu | Popover inputs and methods (with `button[hwMenuTrigger]`) plus `items: {value,label,disabled?,href?}[]` and `(action)`, which emits `item.value` once. `div.hw-menu > button, div.hw-menu-content[role=menu] > button.hw-menu-item[role=menuitem]`, or `a.hw-menu-item[role=menuitem][href]` for an item with `href` (a disabled link item has no `href` and `aria-disabled="true"`); no list wrapper. Trigger: click, Enter or Space toggles and focuses the first enabled item; ArrowDown opens on the first, ArrowUp on the last enabled item. Menu: ArrowDown/ArrowUp/Home/End move over enabled items; a typed letter moves to the next enabled item that starts with it (letters typed within 500 ms form a prefix, a repeated letter cycles, an unmatched key keeps its default action); Escape closes and focuses the trigger; Tab, an outside press and focus moving outside close without moving focus. Activation closes the menu and focuses the trigger; a link item then navigates. When the application sets `open`, the first enabled item becomes the tab stop and takes focus after the render. See Trigger. |
| Drawer | Dialog inputs/outputs/methods (including the required `closeLabel` and the forwarded `aria-describedby`, `aria-labelledby` and `aria-label`) plus `side: start/end/bottom`; project body and `[hwDrawerFooter]`, whose region is hidden while nothing is projected. Native modal dialog with the markup of Dialog and the classes `hw-dialog hw-drawer`. |
| ToastRegion | `messages: {id,title?,message,tone?,urgent?,dismissible?}[]`, required `label`, `(dismissed)="remove($event)"`. Each toast renders `div.hw-toast-content > strong {title}, p {message}`. Set `variant="banner"` and optionally `position="inline"` or a corner. A dismissal listener enables the button, which is named by `getDismissLabel(message)`, required while messages can be dismissed. |
| Collapsible | `label`, `[(open)]`, `disabled`; native details/summary and projected body. While disabled the summary has `aria-disabled="true"`, stays in the tab order and keeps its name; click, Enter and Space change nothing and notify nothing, and `open` still follows the application. |
| TreeView | String selection; `items: {id,label,disabled?,children?}[]`, `[(expanded)]` (ids of the expanded branches; a value written once is the initial state), `dir`; `label` names the tree and is required unless `aria-label`, `aria-labelledby` or a surrounding `hw-field` names it. Required `getExpandLabel(node)` and `getCollapseLabel(node)` name `button.hw-tree-toggle`, the first child of a branch item: it is for pointer and screen-reader activation, has `tabindex="-1"`, expands or collapses without selecting and leaves focus on the tree item; it also works in a read-only tree. Each item is named by its label element (`aria-labelledby`) and carries `--hw-tree-depth` for its indentation. Roving focus that stops at the first and last item, RTL arrows, Home/End, Enter/Space selection, and type-ahead over the visible nodes (as in Menu). `name`, `form`, `readOnly`, `hint`, `error` and the native reset exist in Angular only in 0.3.0. Caller supplies unique IDs. |
| Carousel | Required slides; `label` names the region (required unless `aria-label` or `aria-labelledby` is written on `hw-carousel`; both and `aria-describedby` reach `section.hw-carousel`); `[(index)]` (zero-based), `loop=false`, `slides` and optional `slideTemplate` with `{ $implicit: HwCarouselSlide, index }`, `headingLevel` (the slide titles, 3), required one-based `getSlideLabel(position,total)`, `previousLabel`, `nextLabel` and `emptyLabel`. `showIndicators=true` needs `indicatorsLabel`; `carouselDescription` and `slideDescription` (`aria-roledescription`) are optional and rendered only when supplied. On the first and the last slide of a carousel that does not loop the previous / next arrow has `aria-disabled="true"`, keeps focus and ignores activation; both arrows are natively disabled only with fewer than two slides. Inert inactive slides, explicit navigation and no autoplay. [Source and motion notes](../../docs/nic-carousel.md). |
| `HwLinkDirective / a[hwLink]` | The link is the application's own anchor: `<a hwLink href="/x">Text</a>`. `href`, `routerLink`, `hreflang`, `download`, ARIA and every other native attribute and event stay on the real element, which gets the class `hw-link`. Inputs: `variant: default/neutral/standalone` (no `data-variant` unless given), `current` (writes `aria-current="page"`), `external` (writes `target="_blank"` and adds `noopener noreferrer` to the `rel` the anchor was written with), `disabled`. A disabled link has no `href`, `role="link"`, `aria-disabled="true"` and `tabindex="-1"`; click and auxclick are cancelled before the browser, a router directive or a listener of the application sees them, and the `href` the application last wrote is put back when `disabled` ends. Without these inputs the directive writes none of the attributes: an `aria-current="step"`, `target`, `rel`, `role` or `tabindex` of the application stays. Works with `routerLink` and with core `bindLinkNavigation` (see Client-side routing). The link is a directive only; the former link component is removed (migration under "Changed in 0.3.0 outside form controls"). [States](../../docs/nic-links.md). |
| Icon — `HwIconComponent` | `hw-icon`; the host is the icon (`hw-icon.hw-icon`). `name: IconName` (required: a packaged name, or an own one), `size: sm/md/lg` (14, 20, 24px; without it the size that the component around it gives, 24px on its own), `label`, `directional`. Hidden from assistive technology; with `label` it is an image with that name. An `aria-label` on the host does the same and wins over `label`. The arrows to the left, to the right and out of the page turn in a right-to-left page; `[directional]="false"` keeps one that is meant physically, `directional` turns an own one. An own drawing is a CSS rule that sets `--hw-icon-image`; in development a warning names an icon without artwork. |
| FeaturedIcon — `HwFeaturedIconComponent` | `hw-featured-icon`, for an icon larger than 24px; the host is the tile. `icon` (required), `size: sm/md/lg/xl` (32, 40, 48, 56px; `md`), `tone: neutral/primary/info/success/warning/danger` (`primary`), `iconStyle: light/outline/dark` (`light`), `shape: circle/square` (`circle`), `directional` as for the icon. Decoration beside a text; an `aria-label` on the host makes it an image. |
| IconButton | `hw-icon-button`; `label` is the accessible name, required unless `aria-label` or `aria-labelledby` is written on the host (see Names); `aria-describedby` is forwarded as well and the host keeps none of the three. `type` (button), `disabled`, `loading`, `pressed`, `expanded`, `controls`, `hasPopup`, `variant` (ghost), `size` (md), `shape: square/circle`, `form`, `name`, `value`; `activated(MouseEvent)`; public `focus()`. Project a decorative icon. |
| ButtonGroup | `hw-button-group`; the host is the group (`hw-button-group.hw-button-group[role=group]`); `variant: default/attached`, `orientation: horizontal/vertical` (no `data-variant` and no `data-orientation` unless given); project native buttons or IconButtons. `label` is written as the `aria-label` of the host and is required unless the host itself carries `aria-label` or `aria-labelledby`; while `label` is given it wins over an application `aria-label`, which returns when `label` is removed: give one source of the name. |
| Chip | `hw-chip`; the host is the chip (`hw-chip.hw-chip`); `tone: neutral/success/warning/danger/info` (default `neutral`), `variant: soft/outline` (no `data-variant` unless given), `size: sm/md/lg` (no `data-size` unless given), `disabled`. Remove: while a `(removed)` listener is bound the chip ends with a plain `button[type=button]` (no `hw-button` class; 24px square from the chip rule) that holds the `cancel-01` icon and is named by `removeLabel`, required then and not otherwise; `disabled` disables it. `(removed)` has no payload and asks the application to remove the chip. A chip removed while its button had focus hands focus to the remove button of the next chip beside it, else of the previous one; when the last chip goes the application places focus, for example on the control that adds chips. |
| DescriptionList | `hw-description-list`; `items: {term,description}[]`, `variant: stacked/horizontal/compact` (stacked is the default and writes no `data-variant`); `dl.hw-description-list > div > dt, dd` inside the host. `[itemTemplate]` (`TemplateRef<{$implicit: HwDescriptionItem; index: number}>`) displays the description of each item in its place; further native `dt` and `dd` can be projected. |
| Stat | `hw-stat`; the host is the stat (`hw-stat.hw-stat`): the icon, `span.hw-stat-label`, `span.hw-stat-label-end`, `strong.hw-stat-value` with `span.hw-stat-unit`, `p.hw-stat-description` (when given), `span.hw-stat-trend`, `div.hw-stat-chart`, default content, `div.hw-stat-actions`. Required `label`; `value: string \| number` (printed as given), `icon`, `unit` with `unitPlacement: end/start`, `description`, `trend` with `trendDirection: up/down/none` for an arrow, `trendLabel` for the same in words (needed with an arrow, for example "Up:") and `trendTone: success/danger` for what is good or bad, `chartLabel`, the result of the chart in words (needed with a chart), `chartPlacement: end/bottom`, `tone: neutral/success/danger`, `variant: plain`. Projected content: `[hwStatLabelEnd]` for help beside the label, `[hwStatChart]` for a chart that the application draws, `[hwStatActions]` for one link or quiet button; `[hwStatValue]`, `[hwStatUnit]` and `[hwStatTrend]` for rich content, rendered after the string input, so pass one of the two. These regions are always rendered and the stylesheet hides an empty one. A currency value carries its hidden currency name: see "Stat with a currency value". |
| Timeline | `hw-timeline`; `items: HwTimelineItem[]` = `{id,title,description?,dateTime?,dateLabel?,status?,icon?,tone?,statusLabel?,byline?}` with `status: complete/current/upcoming`; items are keyed by `id`. `ol.hw-timeline[role=list] > li.hw-timeline-item[data-state={status}] > h3, time, p`; `headingLevel` (3) is the level of the titles, and `[itemTemplate]` (`$implicit` is the item, `index`) adds content after the description; the current item has `aria-current="step"`. `completeLabel` and `upcomingLabel` are required once an item has that status: the state in words, in `span.hw-sr-only[data-hw-timeline-status]` after its title. An entry may have an `icon` in its marker (every marker of the list is then a circle), a `tone` for its colour (`neutral`, `primary`, `info`, `success`, `warning`, `danger`), a `statusLabel` in place of the general word, and a `byline`, the person or the office, before its date. With a `tone` the word is a visible badge after the title, and without one it is hidden; a tone other than `neutral` and `primary` needs it. `size="sm"` is for a side column. `[bylineTemplate]` (`$implicit` is the item, `index`) prints more than a text there, for every item. The timeline announces nothing by itself: say a new entry in a status text of the page. `dateLabel` is the visible date and `dateTime` its machine-readable value (`<time datetime>`); a `dateTime` without `dateLabel` renders no date. `label` names the list and is required unless `aria-label` or `aria-labelledby` is written on `hw-timeline` (see Names). |
| Meter | `hw-meter`; `value` (0), `min` (0), `max` (100); `low`, `high` and `optimum` have no default and are attributes only when given, so without them the bar has the optimum colour at every value. One `meter.hw-meter` inside the host, without fallback text and without a visible label: `label` is the accessible name, required unless `aria-label` or `aria-labelledby` is written on `hw-meter` (see Names). There is no size option. |
| SummaryList | `hw-summary-list`; required `items: HwSummaryListItem[]` = `{id,term,value?,actions?: {value,label,href?}[]}`; a `value` is a string, isolated in `bdi`, or rendered by `itemTemplate` (`TemplateRef<{$implicit: HwSummaryListItem; index: number}>`). Required `missingMessage`, the text of an item without a value. `getActionLabel(action, item)` returns the full accessible name of each link and button and is required once an item has actions. An action without `href` is a button, rendered only while `(action)` is bound, which emits `{item, action}`; when the application then removes the row, focus moves to the same action of the next row, else of the previous one, else to the list. |
| ResultList | `hw-result-list`; results of a search, news or documents: `items: HwResultListItem[]` = `{id,title,href?,description?,category?,metadata?: {label?,value,dateTime?}[],image?: {src,alt},icon?}`, or `sections: HwResultListSection[]` = `{id,title,items}`, each a region with its own heading and list; an empty section is left out. `headingLevel` (3) is the level of the titles, or of the sections with the entries one level below. The title is the only link of an entry; without `href` it is text. `category` is a badge, each `metadata` item a detail with an optional `label` and an ISO `dateTime`, `image` a picture at the end (decoration with an empty `alt`) and `icon` the kind of a document. `query` marks the words of a search in titles and descriptions. `variant="compact"` prints titles and details only. `[itemTemplate]` (`$implicit` is the item, `index`) adds content after the description, `[actionsTemplate]` with the same context buttons and links below the details, each with a name that says which entry it is for. The application searches, sorts and prints the dates; say the number of results with ResultsView or a status text. `label` names the list and is required unless `aria-label` or `aria-labelledby` is written on `hw-result-list` (see Names); with `sections` it is optional. |
| SummaryCard | `hw-summary-card`; `section.hw-summary-card` inside the host, named by its required `title`; `headingLevel` (3). Project the actions beside the heading with `[hwSummaryCardActions]`; other content follows. |
| ConfirmationPanel | `hw-confirmation-panel`; `section.hw-confirmation` inside the host, named by its required `title`; `headingLevel` (1), `description`, `tone: success/info/warning`, `referenceLabel` with `reference`, `copyLabel` with `copiedMessage` and `failedMessage` (a CopyButton for the reference). The projected content says what happens next, and `[hwConfirmationActions]` follows it. It never takes focus by itself: call its method `focus()`, which focuses the heading, once the panel has replaced the form. A printed page leaves out the copy button and the actions. |
| StepProgress | `hw-step-progress`; the host is the root (`hw-step-progress.hw-stepper-responsive`). The Stepper list from 60rem and below it a ring with the current and the next step, or one of the two at every width: `display: responsive/radial/list`, `tone: primary/neutral`. `items`, `current`, `activeIndex`, `completeLabel`, `upcomingLabel` and the name as in Stepper; required `getProgressLabel(position, total)`, optional `getNextLabel(item)` and `formatValue(value)` for the two numbers in the ring. Static progress, not navigation. |
| AvatarGroup | `hw-avatar-group`; the host is the group (`hw-avatar-group.hw-avatar-group[role=group]`) and each member an `hw-avatar`. `items: HwAvatarItem[]` = `{name,src?,initials?,size?,variant?}` (the inputs of Avatar), `max` (5); required `getOverflowLabel(count)`, the name of the `+N` marker (count is the number of hidden avatars). `label` is written as the `aria-label` of the host and is required unless the host itself carries `aria-label` or `aria-labelledby`. |
| FilterPanel | `hw-filter-panel`; `form.hw-filter-panel` inside the host, around the filters of a list, named by `label` (see Names); it must not stand inside another form. Below 48rem its button with the required `filterLabel` opens and closes it (`[(open)]`); from 48rem the content always shows. `activeCount` with `getActiveMessage(count)` states the number of filters in use in that button, and the required `applyLabel` is the text of the submit button. `(applied)` emits the `FormData` of the submitted form; below 48rem the panel has closed by then and focus is on its button. While no listener is bound, the browser submits the form to `action` with `method` (`get`). The button with `clearLabel` is rendered while `(cleared)` is bound and clears nothing by itself. An invalid control opens the panel and its group. A `(submit)` listener on the host runs after `(applied)`: to refuse a submission, listen in the capture phase. |
| FilterGroup | `hw-filter-group`; `details.hw-filter-group` inside the host, with the required `label` in its `summary`, which names the group; `[(open)]` (true). |
| AppliedFilters | `hw-applied-filters`; the host is the group (`hw-applied-filters.hw-applied-filters[role=group]`) of the filters in use as chips, and is hidden without items: `items: HwAppliedFilterItem[]` = `{id,label}`. `label` is written as the `aria-label` of the host and is required unless the host itself carries `aria-label` or `aria-labelledby`. While `(removed)` is bound, which emits the `id`, each chip has a button named by `getRemoveLabel(item)`, which is then required. The application removes the item; focus then moves to the next chip, else to the previous one, else to the nearest `hw-filter-panel`. |
| ResultsView | `hw-results-view`; `section.hw-results` inside the host, around a list, named by its required `title`; `headingLevel` (2). `status: ready/loading/empty/error` (`ready`) decides which text is required: `resultsMessage`, `loadingMessage`, `emptyTitle` (with `emptyDescription`; `[hwResultsEmpty]` replaces the whole message) or `errorMessage` (with `(retried)` and `retryLabel`). `sortLabel` with `sortOptions` and `pageSizeLabel` with `pageSizeOptions` render the two selects (`[(sort)]`, `[(pageSize)]`, `formatPageSize(size)`), and `[hwResultsToolbar]` follows them. `[hwResultsPagination]` stands below the other content. After a change of page call its method `focus()`, which focuses the heading; focus on a retry button that disappears moves there by itself. |
| DataTable | Required `caption`, `columns: {key,label,sortable?,rowHeader?,cell?}[]`, `rows: Record<string, unknown>[]`, optional `rowKey(row, index)`, required `locale` (BCP 47 tag for sorting; no default) and `emptyMessage`; `[(sortKey)]` and `[(sortDirection)]` (`ascending` / `descending`; values written once are the initial state), optional `getSortLabel(column,direction)` (the name of a sort button; direction is the order it will apply). Activating a sortable header reports `(sortKeyChange)` when the key changed, then `(sortDirectionChange)` when the direction changed. `cell` is a `TemplateRef<{$implicit: Row; index: number; column}>` rendered inside the `td` or `th[scope=row]`; without it the value is text. `div.hw-table-wrap.hw-data-table[role=region][aria-labelledby={caption id}] > table.hw-table > caption#{id}`; `aria-label`, `aria-labelledby` and `aria-describedby` written on `hw-data-table` reach the table. Stable sorting in the application's locale, native headers and aria-sort. Row types as for Table. |
| ServiceCard | Required `title` (`headingLevel` 3); `description`, `category`, `metadata: {term,description}[]` (service facts, one stacked `dl.hw-description-list`), `variant`, `href`. `article.hw-card.hw-service-card > header.hw-card-header { div.hw-service-card-icon, div { span.hw-badge, h3 } }, div.hw-card-body { p, dl, default content }, footer.hw-card-footer`. The title is text, not a link. One action per card: content projected with `[hwServiceAction]`, or, with `href` and no projected action, a packaged `a.hw-link` whose whole text and accessible name is `actionLabel` (required in that case only; the card appends nothing to it, so include the service name where several cards share a page). Without `href` and without an action the footer is empty and hidden. Project `[hwServiceIcon]` and supplemental body. |
| ServiceDetails | Required `title` (`headingLevel` 2; the heading of the requirements is one level below it); `description`, `metadata: {term,description}[]`, `requirements: string[]`, optional `requirementTemplate` (`TemplateRef<{$implicit: string; index: number}>`) for rich entries; `requirementsLabel` is required with requirements. `article.hw-service-details > header { h2, p }, dl.hw-description-list, section { h3, ul }, default content, footer`. The action is projected with `[hwServiceAction]` into the footer, which is hidden while empty and keeps a button at its own width. For horizontal facts compose `hw-description-list variant="horizontal"` in the default content. |
| PortalHeader | Required `menuLabel` and `navigationLabel`; optional `brand` text, `brandLabel`, `homeHref`, `mainId`, `skipLabel`, `navigationId`, `links: {label,href,current?}[]`; `[(open)]` is the disclosure of the navigation below 48rem (`(openChange)` once per change by the reader, none when the application changes it; `close()` closes it and the open branch); project `[hwBrand]` artwork and header actions. The brand may be artwork alone: no brand text is printed unless `brand` is supplied, and `brandLabel` gives artwork its accessible name (`aria-label` on the brand). An empty `homeHref` renders the brand as `div.hw-portal-brand`, with `role="img"` and the name while `brandLabel` is given. The skip link is rendered only when `mainId` is set, and then needs `skipLabel`. Mobile menu is CSS-responsive; provide unique navigationId if repeated. Optional top-level `groups` contain a label (a heading, `headingLevel` 2) and child links; one press on another group heading opens it and closes the open one. See [grouped navigation](../../docs/nic-portal-navigation.md). |
| PortalFooter | Required `externalLabel` (screen-reader text added to links marked external); `brand`, `brandLabel`, `description`, `copyright`, `links`, `groups`, `legalLinks`, `headingLevel` (2); `navigationLabel` is required with `links`, `legalLinksLabel` with `legalLinks`, and `supportLabel` with projected `[hwFooterSupport]` content, the only case in which the support section is shown (otherwise it stays in the document with the `hidden` attribute, no heading and no name). `brandLabel` is written, as `aria-label` with `role="group"`, on `.hw-portal-footer-brand-marks`, which holds the `[hwFooterBrand]` artwork followed by the `brand` text, and only while that group has either; the description is outside the group, and without `brandLabel` no role and no name are rendered. Project `[hwFooterBrand]`, `[hwFooterSupport]`, `[hwFooterPartners]` and supplementary content. |
| Feedback | `hw-feedback`; one contract in the four adapters. `div.hw-feedback[role=group]` inside the host, named by the visible question `label` (`p#{id}-label`; required unless `aria-label` or `aria-labelledby` is written on `hw-feedback`, which then replace the reference): `div.hw-feedback-actions` with two secondary buttons carrying `aria-pressed`, then, once an answer exists, `div.hw-feedback-comment` with an `hw-textarea` labelled `commentLabel` and a submit button, then `p[role=status]` and the default content. `[(value)]` is `HwFeedbackValue` = `{helpful: boolean \| null, comment: string, reasons?: string[]}` (default `{helpful: null, comment: ''}`); optional `yesReasons` and `noReasons` (`Option[]`) show the reasons of the chosen answer as a `fieldset.hw-feedback-reasons` of checkboxes before the textarea, named by `reasonsLabel` (required then), and while either is given the value carries `reasons`, the checked values in list order, emptied when the answer changes; `(valueChange)` fires once per change of answer or comment and never for the pressed answer again; `(feedback)` emits the value when the reader submits, after which the status shows `successMessage` until the answer or the comment changes. Required texts: `yesLabel`, `noLabel`, `commentLabel`, `submitLabel`, `successMessage`. `disabled` disables both answers, the textarea and submit; `choiceVariant: text/icon/icon-text`. No focus is moved: the new controls follow the answers in the tab order. Nothing is sent anywhere: the component carries no name and takes no part in form submission or reset; the application stores the value. |
| CookieConsent | `hw-cookie-consent`; the host is the consent region (`hw-cookie-consent.hw-cookie-consent[role=region]`, `hidden` while closed), labelled by its `h2` through `aria-labelledby`; an `aria-label` or `aria-labelledby` the application writes on the host replaces that reference. Required `title` (`headingLevel` 2), `description`, `acceptLabel` and `rejectLabel`. Content order: `h2`, `p`, the policy link (`a.hw-link`, rendered with `policyHref`, which then needs `policyLabel`), the default content, `div.hw-button-group` with Accept (primary), Reject (secondary) and Preferences (ghost): this order and emphasis are the packaged presentation in every adapter. The preferences button is rendered while a `(preferencesRequested)` listener is bound and then needs `preferencesLabel`; it only notifies. `[(open)]` (true; a value written once is the initial state): Accept or Reject emits `(consent)` with `'accepted'` or `'rejected'` (`HwConsentChoice`) once, then closes the region and emits `(openChange)` false; a change of `open` by the application emits nothing. `variant="banner"` fixes the region at the block end of the viewport: it must not cover focused controls (WCAG 2.4.11), so give the page matching end padding while it is open. Non-modal, no focus trap; the region moves no focus when it closes, so send focus to the main heading or to the control that reopens the preferences. Nothing is persisted and no script is gated: the application decides both, and this UI does not imply that consent has been stored. |
| NotificationList | `hw-notification-list`; `items: HwNotificationItem[]` = `{id,title,description?,href?,dateTime?,dateLabel?,read?}`; an item is unread until `read` is true and items are keyed by `id`. `section.hw-notification-list` inside the host, labelled by its visible `h2` from `label` (required unless `aria-label` or `aria-labelledby` is written on the host; with either no heading is needed and they name the section); `headingLevel` (2) is its level and the item titles are one level below it. `ul > li[data-state=unread\|read] > h3` (the title, an `a.hw-link` with `href`), on unread items an info badge with the required `unreadLabel` (visible, so the state does not rest on colour), `p` description, `time[datetime={dateTime}]` showing `dateLabel` (no date without `dateLabel`), the optional `[itemTemplate]` (`$implicit` is the item, `index`), then the action buttons. An empty list renders `p` with the required `emptyMessage` in place of the list. Actions, each rendered only while its listener is bound: `(markedRead)` emits the item id from a text button on unread items whose text is `getMarkReadLabel(item)` (required then; no button without the text); `(dismissed)` emits the item id from an icon button named by `getDismissLabel(item)` (required then). The list is application state: update `items` in the handler. After an action focus moves to the same control of the next item, else of the previous one, else to the section itself, which has `tabindex="-1"` while a listener is bound; nothing moves while the item stays. |
| FileUploadList | `files: HwFileUploadItem[]` (`{id, name, size?, href?, status, progress?, message?, removable?}`), `disabled`; `label` (required unless `aria-label` or `aria-labelledby` is written on `hw-file-upload-list`) names the list. `selectedLabel`, `uploadingLabel`, `completeLabel`, `errorLabel`: each while a file has that status and no `message`; `getProgressLabel(name)` while a file is uploading. `(removed)` with `removeLabel` and `getRemoveLabel(name)`, `(retried)` with `retryLabel` and `getRetryLabel(name)`: a button exists only while its output is bound, retry only on a failed file; both emit the id and change nothing. Focus follows a removed row (next remove button, previous one, the list) and a changed status or message is announced once. |
| SiteVerification | `headingLevel` (2) for the headings of the two checks; required `label`, `detailsLabel`, `domainLabel`, `domainDescription`, `httpsLabel` (include the protocol name in it) and `httpsDescription`; `domain`, `[(open)]`; `registrationHref` needs `registrationLabel`, and `externalLabel` while `registrationExternal` is on; `registrationNumber`. Project `[hwVerificationMark]`, and `[hwVerificationActions]` for up to two secondary elements beside the stamp (a share link, a link to accessibility tools) that follow the disclosure and stay visible while it is closed. There is no `locale` input. |
| MobileTopBar | Required `title`; `subtitle`, `variant`, `headingLevel`; `backHref` needs `backLabel`. Project `[hwTopBarLeading]` and `[hwTopBarActions]`. |
| NavigationDrawer | Required `title` (`headingLevel` 2), `navigationLabel` and `closeLabel`; `description`, `titleId`, `items`, `side`, `[(open)]` (as in Dialog), `closeOnBackdrop`; methods `show(trigger?)` and `close()`. Items are `HwNavigationDrawerItem[]` (see Side navigation); a group is open when it holds the current page or has `expanded: true`. |
| `HwSideNavigationComponent / hw-side-navigation, nav[hwSideNavigation]` | Required `items`; `label` (required unless the element itself carries `aria-label` or `aria-labelledby`, see Names); `sticky` (false). The page list of NavigationDrawer outside a drawer. No outputs. See Side navigation. |
| `HwCodeSnippetComponent / hw-code-snippet` | Required `label`, `code` and the three texts of its copy button; `title`, `variant: multi-line/single-line`, `wrap`, `lineNumbers`, `visibleLines` with `expandLabel` and `collapseLabel`, `[(expanded)]`, `codeTemplate`. See Code snippet. |
| `HwCopyButtonComponent / hw-copy-button` | Required `text`, `label`, `copiedMessage` and `failedMessage`; `display: icon/text`, `variant` (ghost), `size` (md), `feedbackDuration` (3000), `disabled`; output `copyResult`. See Copy button. |

The national platform patterns are configurable ordinary application content. They
provide no seals, government endorsement, identity verification or connected
service transactions. Strings are escaped Angular interpolation throughout.

## Responsive composition

Container, Stack, Inline, Grid, Columns, Sidebar, Center, Spacer, AspectRatio,
Section, AppShell and PageHeader are native layout components. Shared props:
`gap`, `padding`, `align`, `justify`, `wrap`; spacing accepts token numbers 0–16
or CSS lengths. `gap`/`padding` and `columns` accept `{base,sm,md,lg,xl}` objects.
Breakpoints live in CSS (40/48/64/80rem), so server/client layout markup matches.
`wrap` is a boolean: the bare attribute (`<hw-inline wrap>`) means true, and an
unset input writes nothing.

The host element is the layout box. `hw-container`, `hw-stack`, `hw-inline`,
`hw-grid`, `hw-columns`, `hw-sidebar`, `hw-center`, `hw-spacer`,
`hw-aspect-ratio`, `hw-section` and `hw-app-shell` carry their `hw-` class and
the layout custom properties themselves, and their template is the projected
content alone: there is no inner `div`. `class`, `id`, `style`, `aria-*` and
`data-*` (`data-variant` on Container, `data-fit` on AspectRatio, `data-tone`
on Section) written on the element therefore sit on the element the stylesheet
styles, and the projected elements are the direct children of the flex or grid
box. PageHeader is the exception: its host wraps `<header class="hw-page-header">`,
because a host cannot be a `header` element.

Each primitive whose attribute name is free also matches a native element, which
then is the box and keeps its tag: `hwContainer`, `hwStack`, `hwInline`,
`hwGrid`, `hwColumns`, `hwCenter`, `hwAspectRatio` and `hwSection`. Sidebar,
Spacer, AppShell and PageHeader have the element selector only.

```html
<ul hwStack [gap]="2"><li>الأول</li><li>الثاني</li></ul>
<section hwSection label="ملخص الطلب" [padding]="4">…</section>
```

- Container: `maxWidth`.
- Grid/Columns: `columns`, `minItemWidth` (adaptive auto-fit).
- Sidebar: `sidebarWidth`, `side: start/end`, `collapseAt: sm/md/lg`; project
  one element marked `[hwSidebar]` and one content element. They are the two
  children of the host grid, the sidebar first whatever the source order; no
  `aside` and no `div` is added, so use the element that fits (`nav`, `aside`).
- AspectRatio: numeric `ratio`, default 16/9. Spacer is decorative.
- Section: optional accessible `label`, written as `aria-label`. `hw-section`
  with a label also gets `role="region"`; `<section hwSection label="…">` is a
  native landmark and gets no role. An `aria-label` or `role` that the
  application writes or binds on the element (`[attr.aria-label]`) is kept;
  `label` takes its place only while it is set.
- ResultsView (`hw-results-view`) always renders `div.hw-results-controls` and
  `div.hw-results-pagination`, and the stylesheet hides a region while it is empty.
- AppShell accepts `mainId`, the required `skipLabel`, `sidebarWidth` and `side`. Project
  `[hwShellHeader]`, `[hwShellSidebar]`, default main content and `[hwShellFooter]`.
  The skip link focuses the main landmark, whose default ID is `main-content`.
  The children of the host are the skip link, `div.hw-app-shell-header`,
  `aside.hw-app-shell-sidebar`, `main.hw-app-shell-main` and
  `div.hw-app-shell-footer`, the same region elements React and Vue render. The
  shell renders no `header` and no `footer` element: the banner and contentinfo
  landmarks come from what the application projects (`hw-portal-header`,
  `hw-portal-footer`, or its own `header` and `footer`). The three projected
  regions are always rendered, because Angular cannot tell whether content was
  projected; the stylesheet hides an empty one, so omitted regions leave the
  main area at full width.
- ConfirmationPanel (`hw-confirmation-panel`) always renders
  `div.hw-confirmation-content` and `div.hw-confirmation-actions`, and the
  stylesheet hides a region while it is empty.
- PageHeader: `title`, `description`, `headingLevel` (1 to 6, default 1: the heading
  element of the title; values are truncated and clamped, so a page header inside
  a page that already has its `h1` takes `[headingLevel]="2"`); `[hwBreadcrumb]` before
  the title, `[hwPageHeaderActions]` for the actions beside it, and default content,
  which follows the row of the title and the actions.

```html
<hw-app-shell mainId="services" skipLabel="انتقل إلى المحتوى" sidebarWidth="18rem">
  <hw-portal-header hwShellHeader brand="بوابة الخدمات"
    menuLabel="القائمة" navigationLabel="التنقل الرئيسي" [links]="navigation" />
  <nav hwShellSidebar aria-label="خدماتي"><!-- native links --></nav>
  <hw-container maxWidth="80rem" [padding]="{base: 4, lg: 8}">
    <hw-stack [gap]="6">
      <hw-page-header title="الخدمات" description="ابحث وابدأ طلبك" />
      <hw-grid [columns]="{base: 1, md: 2, xl: 3}" [gap]="4">
        @for (service of services; track service.href) {
          <hw-service-card [title]="service.title" [href]="service.href"
            [description]="service.description" [actionLabel]="service.actionLabel" />
        }
      </hw-grid>
      <hw-date-picker name="date" label="التاريخ" [(ngModel)]="date"
        [(calendar)]="calendar" locale="ar-SA" dir="rtl"
        calendarLabel="اختر التاريخ" calendarSystemLabel="التقويم" gregorianLabel="ميلادي" hijriLabel="هجري (أم القرى)"
        rangeLabel="النطاق المدعوم" openLabel="فتح التقويم" closeLabel="إغلاق التقويم"
        previousLabel="الشهر السابق" nextLabel="الشهر التالي"
        invalidMessage="أدخل تاريخًا صحيحًا" [unsupportedMessage]="unsupportedDate" />
    </hw-stack>
  </hw-container>
  <hw-portal-footer hwShellFooter brand="بوابة الخدمات" externalLabel="يفتح في نافذة جديدة" />
</hw-app-shell>
```

Migration to 0.3.0. The layout markup changed, so review CSS and tests that
depended on the wrappers:

- `hw-stack > .hw-stack` (and the same for Container, Inline, Grid, Columns,
  Sidebar, Center, AspectRatio, Section and AppShell) no longer exists: select
  `.hw-stack`, which is now the host. A rule that styled the host as a plain
  inline wrapper now styles the box.
- `hw-section` no longer renders a `section` element. With `label` the host is a
  region; use `<section hwSection>` where a `section` element is wanted.
- `hw-sidebar` no longer wraps the two panes in `aside` and `div`.
- `hw-app-shell` renders `div.hw-app-shell-header` and `div.hw-app-shell-footer`
  where it rendered `header` and `footer`, so a projected `header` is the
  banner instead of sitting inside one. Its skip link is a child of the host.
- `@hawiyah/styles` makes `hw-container`, `hw-section`, `hw-aspect-ratio` and
  `hw-page-header` blocks and `hw-card` and `hw-service-card` grids, with zero
  specificity, so a card fills its grid row. `hw-alert` is the alert itself and
  takes its layout from the class `hw-alert`.
- NavigationDrawer groups no longer all start closed: the group that holds the
  current page is open.
- The public method `HwNavigationDrawerComponent.groupEntries(item)` is removed;
  core `getNavigationGroupEntries(item)` returns the same entries.
- `hw-section` no longer owns `aria-label` and `role` through host bindings: a
  value the application writes or binds there is kept, and `label` takes its
  place only while it is set.

TextField additionally supports text/email/password/tel/url/search, native
number/range/color, and date/datetime-local/month/week/time. Its value remains a
string; date-related inputs return browser-defined ISO-like values, color returns
an HTML color, and number/range use numeric strings. `min`, `max`, `step`,
`minLength`, `maxLength`, and `pattern` forward native constraints where that input
type supports them. File, checkbox/radio, and form-action inputs have their own
purpose-built controls/native buttons. Use NumberField for `number | null` forms,
and DatePicker for switchable Gregorian/Umm al-Qura display with ISO storage.

Calendar navigation names, picker control labels and validation messages are inputs; there are no defaults in any language. `locale` selects how `Intl` writes month names, weekday names, the era and day names, and nothing else. `unsupportedDate` above is an application string, which may be built from `UMALQURA_MIN_DATE` and `UMALQURA_MAX_DATE` exported by `@hawiyah/core`; ISO dates inside a message are isolated left-to-right.

Calendar arithmetic comes from the shared core, `@internationalized/date`, and
the table-backed Saudi Umm al-Qura provider. Numeric Hijri dates, including
accessible day labels, come from that table rather than browser ICU conversion;
a day is named by `Intl`'s full date for `locale` through core `formatCalendarDate`.
Umm al-Qura supports AH 1343–1500 (1924-08-01 through 2077-11-16); outside this
interval DatePicker retains the ISO value and presents `unsupportedMessage`,
while Gregorian entry remains available. Calendar edge navigation stays bounded. Locale and calendar do not determine
text direction. Calendar bounds and the verified Umm al-Qura supported interval
follow the shared core's documented contract.

Maps, rich-text editors, charts, code editors, PDF viewers, CAPTCHA and payments
remain integration boundaries. Compose their provider SDKs in Card/Section/Grid,
provide accessible fallbacks, and keep credentials and payment/identity actions
in the application. DataTable has no editing or virtualization; TreeView has no
drag/drop; these APIs make no claim to supply those larger engines.

## Portal shell

[`HwPortalLayoutComponent` and `HwSecondaryNavComponent`](PORTAL.md) provide a
complete portal shell with responsive navigation and footer. Its text, language
and direction are supplied by the application. `hw-portal-layout` requires
`skipLabel`, `menuLabel`, `navigationLabel` and `footerProps.externalLabel` in every use,
`secondaryLabel` with `secondaryNavigation`, `breadcrumbLabel` with `breadcrumbs`
and `footerLabel` with `footerProps.links`. The data of the header and the footer is in
`headerProps` and `footerProps`. `hw-portal-header` and `hw-portal-layout`
project an optional `[hwPortalNotice]` above the brand row; the actions container
is `div.hw-portal-header-actions` (it replaces `hw-portal-actions`).
Run the Angular example with `?preview=portal` to use the native composed shell.

## NIC card composition

See [cards](../../docs/nic-cards.md) for source-mapped spacing, variants, whole-card links, disabled semantics and content classes. Native framework consumers include `?preview=nic`; vanilla uses the documented semantic HTML recipe.

See [NIC button variants](../../docs/nic-buttons.md) for all ten appearances,
interaction states, dark-surface use and density adaptations.

[Ready component examples](../../docs/ready-component-examples.md) cover all five
alert/notification tones, header/footer composition and guide-only navigation containment.

InputGroup tracks value presence for projected native `.hw-input` / `.hw-select`
controls after Angular renders; no vanilla enhancer is required. Keep labels
and hints outside the joined row. See [NIC input composition](../../docs/nic-inputs.md).
# Native choice read-only state

`HwCheckboxComponent`, `HwCheckboxGroupComponent`, `HwRadioGroupComponent` and
`HwSwitchComponent` accept `readOnly`.
The control remains keyboard-focusable and submits its value, while pointer and
keyboard activation leave its value and radio peers unchanged. Disabled remains
a separate native state. The checkboxes of a read-only `hw-multi-select` and the
file input of a read-only `hw-file-dropzone` behave the same way: enabled,
focusable and submitted, with `aria-disabled="true"`. See [NIC states](../../docs/nic-choices.md).


[Site verification](../../docs/site-verification.md) composes a native disclosure above the header with deployment-owned domain and certificate information. [Grouped portal footers](../../docs/nic-footer.md) add navigation groups, support actions, legal links and identity slots.

[Link and breadcrumb states](../../docs/nic-links.md) document neutral/standalone variants, disabled destinations, source contrast substitutions and native adapter APIs.


### Table presentation and empty results

`Table` and `DataTable` expose `variant="default|striped|bordered"`,
`size="sm|md|lg"` and `emptyMessage`. DGA cells have a 48px default minimum;
40px/56px alternate sizes and striped/bordered variants are Hawiyah extensions.
A caption names the keyboard-focusable horizontal scroll container through
`aria-labelledby`; row-header columns render native `th scope="row"`. Empty data spans the column count and
shows the required `emptyMessage`. Sorting does not mutate caller records.
DataTable sorts with the required `locale` input through core `sortRows`; there is
no default sort locale, and without one the rows keep their source order. Both component hosts shrink inside grid/flex
layouts so overflow stays inside the table wrapper; the shared stylesheet gives
the hosts their block box.
See [table evidence and adaptations](../../docs/nic-tables.md).

Rating inputs select whole numbers; finite prefilled values are clamped to the normalized maximum and floored. Fractional averages belong in `RatingDisplay`. Nonfinite maxima fall back to 5 and nonfinite values to 0. The option names come from `getRatingLabel(value,max)`.


### Search suggestions

SearchField accepts local string suggestions and remains a free-text input.
With suggestions supplied it exposes an editable combobox/listbox, highlighted
matches and a polite result count. Arrow keys wrap through matches; Enter on an
active suggestion selects it and prevents form submission. Ordinary Enter with
no active suggestion emits `searched` with a trimmed, nonempty query and keeps
native form submission available. Choose either the search callback or the
form's submit handler for the application request; wiring both duplicates it.
The optional icon search action is a non-submit button and uses the callback.
The clear and search buttons are named by `clearLabel` and `searchLabel`, and
the result count is announced with `getResultsMessage(count)`.

Escape dismisses an open list before reaching an enclosing dialog; another
Escape can dismiss the dialog. Composition/modifier keys do not commit matches.
Readonly inputs remain searchable but cannot edit/clear/select suggestions;
disabled inputs cannot search. Blur, outside press, reset and changed suggestion
configuration clear active-option state. No remote search service is called.

### Copy button

`HwCopyButtonComponent` (`hw-copy-button`) copies a value the page already shows.
Place the button beside the visible value, so the reader sees what was copied.

```html
<!-- Add HwCopyButtonComponent to the host component's imports. -->
<code class="hw-code">pnpm add @hawiyah/angular</code>
<hw-copy-button text="pnpm add @hawiyah/angular" label="نسخ الأمر"
  copiedMessage="تم النسخ" failedMessage="تعذّر النسخ. حدّد النص وانسخه يدويًا."
  (copyResult)="onCopy($event)" />
```

| Input | Type and default | Notes |
| --- | --- | --- |
| `text` | `string \| (() => string)`, required | The value to copy, written as given (no trimming). A function is called when the reader activates the button and never before. |
| `label` | `string`, required text | The accessible name (`aria-label`) in the icon display and the visible text in the text display. It is the same in every state. |
| `copiedMessage` | `string`, required text | Status text after a successful copy. |
| `failedMessage` | `string`, required text | Status text after any failure. |
| `display` | `'icon' \| 'text'`, `'icon'` | The text display shows the icon followed by `label`. |
| `variant` | the Button variants, `'ghost'` | Written to `data-variant`. |
| `size` | `'sm' \| 'md' \| 'lg'`, `'md'` | Written to `data-size`. |
| `feedbackDuration` | `number`, `3000` | Milliseconds the copied state lasts. A value that is not a finite number above zero means 3000. |
| `disabled` | `boolean`, `false` | The native `disabled` attribute. |

The application supplies three texts: `label`, `copiedMessage` and
`failedMessage`. All three are checked on every render, so a missing failure
message is reported in development before a copy ever fails. A missing one
renders nothing in its place (no `aria-label`, no label text, an empty status)
and the control keeps working.

The host `hw-copy-button` is the root: it carries `class="hw-copy"` and
`data-state` (`idle`, `copied`, `failed`), and holds a native
`<button type="button">` and a `<span class="hw-copy-message" role="status"
aria-live="polite" aria-atomic="true">`. Activation is the native click (pointer,
Enter or Space) and focus stays on the button. The icon follows the state
(`copy-01`, `tick-02`, `alert-02`). After a success the status holds
`copiedMessage` for `feedbackDuration`, visually hidden; after a failure it holds
`failedMessage` as visible text until the next activation. An activation first
empties the status, so a repeated message is announced again. A result that
settles at once (an empty text, no Clipboard API) empties and fills the status
inside one task; that an identical message is then repeated has not been verified
with a screen reader. `focus()` focuses
the button. No attribute is forwarded to the button; `class` and `style` on
`hw-copy-button` apply to the root.

`(copyResult)` emits `CopyResult`, `{ status, text }`, once per activation whose
result still counts (a later activation overtakes an earlier one; nothing is
emitted after the component is destroyed). `status` is a `CopyStatus`:
`copied`; `denied` (the browser refused permission); `unavailable` (no
asynchronous Clipboard API: an insecure context or an old browser); `failed`
(any other rejection); `empty` (the text was not a string or only white space,
and nothing was written). When the status is not `copied`, the application may
offer manual copying, for example by selecting the visible value. The clipboard
is never read, nothing is written on render or hydration, and there is no
`document.execCommand` fallback.

### Code snippet

`HwCodeSnippetComponent` (`hw-code-snippet`) shows a piece of code with a button
that copies it, as a listing or as one line in the height of a control.

```html
<!-- Add HwCodeSnippetComponent to the host component's imports. -->
<hw-code-snippet label="Request body" title="request.json" [code]="body"
  copyLabel="Copy the request body" copiedMessage="Copied" failedMessage="Not copied. Select the code and copy it."
  lineNumbers [visibleLines]="12" expandLabel="Show all lines" collapseLabel="Show fewer lines" />
<hw-code-snippet variant="single-line" label="Installation command" code="npm install @hawiyah/angular"
  copyLabel="Copy the command" copiedMessage="Copied" failedMessage="Not copied" />
```

| Input | Type and default | Notes |
| --- | --- | --- |
| `label` | `string`, required text | The name of the listing for a screen reader. |
| `code` | `string`, required | What is shown and copied. |
| `title` | `string` | A file name or a caption above the code, with the copy button beside it. Without it the button stands beside the first line. |
| `copyLabel`, `copiedMessage`, `failedMessage` | `string`, required texts | The texts of the copy button. Without one of them there is no button. |
| `variant` | `'multi-line' \| 'single-line'`, multi-line | The single line has no title, wrapping, numbers or folding and warns about them in development. |
| `wrap` | `boolean`, `false` | Breaks long lines instead of scrolling them. |
| `lineNumbers` | `boolean`, `false` | Numbers that are neither read nor copied. |
| `visibleLines` | `number` | Folds a longer block to this many lines, with a button below it. `expandLabel` and `collapseLabel` are then required texts; without them the block stays whole. |
| `expanded` | `boolean`, `false` | Whether a folded block shows all its lines; `[(expanded)]` binds it both ways. |
| `codeTemplate` | `TemplateRef` | Coloured code of the application, with the classes `hw-code-token-*`: `<ng-template #coloured let-code>`. |
| `id` | `string`, generated | The listing has this id with `-code` at its end. |

A long line scrolls inside the listing, which is a stop for Tab only while it
scrolls. The button always copies `code`, whatever
the template shows. [Code snippet](../../docs/code-and-prose.md#codesnippet) says
what the four adapters share: the markup, the numbers, folding and the two forms.

### Side navigation

`HwSideNavigationComponent` (`hw-side-navigation`, or `nav[hwSideNavigation]`)
renders the page list of NavigationDrawer in the page: native links and native
`details` groups, with no script behaviour of its own.

```html
<!-- Add HwSideNavigationComponent and HwNavigationDrawerComponent to the imports. -->
<hw-side-navigation label="صفحات الدليل" sticky [items]="pages" />
<hw-navigation-drawer title="القائمة" navigationLabel="صفحات الدليل" closeLabel="إغلاق القائمة"
  [items]="pages" [(open)]="menuOpen" />
```

```ts
pages: HwNavigationDrawerItem[] = [
  { id: 'start', label: 'البدء', href: '/start', icon: 'home-01' },
  { id: 'components', label: 'المكوّنات', expanded: true, children: [
    { id: 'button', label: 'الزر', href: '/components/button', current: true },
  ] },
];
```

- `items` (required): `HwNavigationDrawerItem[]`, `{ id, label, href?, icon?,
  current?, disabled?, expanded?, children? }`. `HwSideNavigationItem` is the same
  type, so one array feeds the side navigation on wide screens and
  NavigationDrawer on phones. A disabled entry is text with
  `aria-disabled="true"` and its children are not rendered; an entry with
  children is a group; an entry with `href` is a link; anything else is text. A
  group with its own `href` repeats itself as the first link inside, because a
  `summary` cannot also be a link.
- `label` (required text): the accessible name of the navigation landmark. A
  missing one leaves the landmark without `aria-label`.
- `sticky` (false): writes `data-sticky="true"`. From 64rem the navigation
  stays in view and scrolls inside its own box. Place it with
  `--hw-side-navigation-top` (the distance from the top, for example the height
  of a header above it) and `--hw-side-navigation-bottom-reserve`.

The application marks the current page through `items` (`current: true`) on
each route change; the link then carries `aria-current="page"`. A group is open
when `expanded` is true or when a link inside it is the current page, on the
server as well. The `open` attribute is written again only when that computed
value changes, so a group the reader opened or closed stays as it is. In the
browser, after the first render and whenever the current page changes, the
current link is brought into view inside the navigation's own scroll box; the
page does not scroll and focus does not move.

The host element is the landmark and carries
`class="hw-side-navigation hw-navigation-drawer-nav"`, because a sticky box must
be the child of the application's column. `hw-side-navigation` gets
`role="navigation"`; `<nav hwSideNavigation>` needs no role. There are no
outputs: entries are links. For client-side routing see the next section.

### Client-side routing

Packaged links are plain `<a href>` elements, so pages work without script and
"open in a new tab" keeps working. An application with a router binds one
delegated listener with `bindLinkNavigation` from `@hawiyah/core` in its root
component:

```ts
import { afterNextRender, Component, DestroyRef, inject } from '@angular/core';
import { Router } from '@angular/router';
import { bindLinkNavigation } from '@hawiyah/core';

@Component({ /* ... */ })
export class App {
  constructor() {
    const router = inject(Router), destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const links = bindLinkNavigation(document, { navigate: ({ path }) => { void router.navigateByUrl(path); } });
      destroyRef.onDestroy(() => links.destroy());
    });
  }
}
```

With `<base href="/hawiyah/">` the `path` is already relative to it; without a
`base` element pass `base` when the router is mounted below the root. The
helper is called by the application, not by components, and is imported from
`@hawiyah/core`: the Angular package does not re-export it.

Left to the browser: a click with a modifier key or another button, a click
whose default something already prevented, links to another origin or outside
the base path, links with `download`, a `target` other than `_self` or
`rel="external"`, disabled, inert or editable links, in-page fragment links,
and any click for which `navigate` returns `false`. No packaged component
prevents a plain navigation of its own links, and NavigationDrawer closes after
a click the router took. Focus after navigation, route announcements, scroll
restoration and `aria-current` (through `items`, `links` and `current`) remain
the application's.

### Content navigation

`HwContentNavigationComponent` (`hw-content-navigation`) follows application-owned section IDs using nested
`items: {id, label, disabled?, children?}[]`. Options are `label` (the name of
the landmark and the text of its heading; required unless `aria-label` or
`aria-labelledby` is written on the element, and the heading is printed only
while `label` has text), `showHeading` (true),
`sticky` (false), `scrollRoot` (null/window), `offset` (80px) and `updateHash`
(false). `(currentChange)="onCurrentChange($event)"` reports the current section ID. Each
link is rendered as `#id` and keeps resolving to the current document under a
`<base href>`. Ordinary activation scrolls without changing the URL, unless
`updateHash` asks for `history.replaceState`; keyboard activation also focuses
the target. An activation reports one change: the marker does not step through
the sections a smooth scroll passes. Modified anchor clicks retain browser behavior, and a link whose
target is not in the document is left to the browser. Disabled entries
remain noninteractive text links; no section content is created or hidden.

```html
<!-- Add HwContentNavigationComponent to the host component's imports. -->
<hw-content-navigation label="في هذه الصفحة" [items]="[{id: 'requirements', label: 'المتطلبات'}]" />
<section id="requirements"><h2>المتطلبات</h2></section>
```
