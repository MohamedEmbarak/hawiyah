# DateFields

DateFields asks for a date that the reader knows, such as a date of birth, in three labelled text inputs for the day, the month and the year. Its value is one Gregorian ISO date, also when the reader types a Hijri date.

## Example

Use DateFields for a date that the reader remembers or copies from a document. For a date that the reader finds in a calendar, such as an appointment, use [DatePicker](./date-picker.md).

The group has a visible label, and so does each input. The hint shows a date as it is typed; a day above 12 makes clear which number is the day. What the reader types stays visible while it is not a valid date, and the value is then empty. An unfinished or impossible date stops the submission of the form, also where the date is optional.

`name` submits the ISO date. The autocomplete token bday marks the inputs for the date of birth that a browser has stored. The component checks that the date exists and lies within its limits. Every other rule, such as a minimum age, belongs to the application, and the server checks the submitted date again.

```html live example=basic static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="basic-birth" data-hw="date-fields" data-hw-name="birth-date" data-hw-autocomplete="bday" data-hw-incomplete-message="Enter the day, the month and the four digits of the year." data-hw-invalid-message="Enter a real date, for example 27 3 1990." aria-describedby="basic-birth-hint">
  <legend class="hw-label">Date of birth</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">Day</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">Month</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">Year</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-hint" id="basic-birth-hint">For example, 27 3 1990.</p>
</fieldset>
```

```tsx live example=basic
<DateFields
  label="Date of birth"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="birth-date"
  autoComplete="bday"
  hint="For example, 27 3 1990."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date, for example 27 3 1990."
/>
```

```vue live example=basic
<DateFields
  label="Date of birth"
  day-label="Day"
  month-label="Month"
  year-label="Year"
  name="birth-date"
  autocomplete="bday"
  hint="For example, 27 3 1990."
  incomplete-message="Enter the day, the month and the four digits of the year."
  invalid-message="Enter a real date, for example 27 3 1990."
/>
```

```ts live example=basic framework=angular
template: `<hw-date-fields
  label="Date of birth"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="birth-date"
  autocomplete="bday"
  hint="For example, 27 3 1990."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date, for example 27 3 1990."
/>`
```

## Variants and states

### Required date within limits

A required group stops an empty submission with the text of `requiredMessage`. `min` and `max` are inclusive Gregorian ISO dates, and a date outside them is reported with `invalidMessage`, so that text names the limits. The application computes a limit that depends on the current day.

```html live example=limits static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="limits-expiry" data-hw="date-fields" data-hw-name="passport-expiry" data-hw-required="true" data-hw-min="2027-01-01" data-hw-max="2036-12-31" data-hw-required-message="Enter the expiry date of the passport." data-hw-incomplete-message="Enter the day, the month and the four digits of the year." data-hw-invalid-message="Enter a real date from 1 January 2027 to 31 December 2036." aria-describedby="limits-expiry-hint">
  <legend class="hw-label">Passport expiry date<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">Day</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">Month</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">Year</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-hint" id="limits-expiry-hint">For example, 27 3 2030.</p>
</fieldset>
```

```tsx live example=limits
<DateFields
  label="Passport expiry date"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="passport-expiry"
  required
  min="2027-01-01"
  max="2036-12-31"
  hint="For example, 27 3 2030."
  requiredMessage="Enter the expiry date of the passport."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date from 1 January 2027 to 31 December 2036."
/>
```

```vue live example=limits
<DateFields
  label="Passport expiry date"
  day-label="Day"
  month-label="Month"
  year-label="Year"
  name="passport-expiry"
  required
  min="2027-01-01"
  max="2036-12-31"
  hint="For example, 27 3 2030."
  required-message="Enter the expiry date of the passport."
  incomplete-message="Enter the day, the month and the four digits of the year."
  invalid-message="Enter a real date from 1 January 2027 to 31 December 2036."
/>
```

```ts live example=limits framework=angular
template: `<hw-date-fields
  label="Passport expiry date"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="passport-expiry"
  [required]="true"
  min="2027-01-01"
  max="2036-12-31"
  hint="For example, 27 3 2030."
  requiredMessage="Enter the expiry date of the passport."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date from 1 January 2027 to 31 December 2036."
/>`
```

### Hijri date

With `calendar` set to `islamic-umalqura` the reader types an Umm al-Qura date, and the value is the Gregorian ISO date of the same day. The calendar covers the years 1343 to 1500, and `unsupportedMessage`, which it requires, answers a year outside them. An application that offers both calendars changes `calendar`: a valid date is rewritten in the other calendar, and the value stays the same.

The token bday has no effect in this calendar, because a browser stores a date of birth in the Gregorian one.

```html live example=hijri static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="hijri-issue" data-hw="date-fields" data-hw-name="issue-date" data-hw-calendar="islamic-umalqura" data-hw-value="2024-03-25" data-hw-incomplete-message="Enter the day, the month and the four digits of the year." data-hw-invalid-message="Enter a real Hijri date, for example 27 9 1446." data-hw-unsupported-message="Enter a Hijri year from 1343 to 1500." aria-describedby="hijri-issue-hint">
  <legend class="hw-label">Date of issue</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">Day</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">Month</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">Year</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-hint" id="hijri-issue-hint">Hijri date, for example 27 9 1446.</p>
</fieldset>
```

```tsx live example=hijri
<DateFields
  label="Date of issue"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="issue-date"
  calendar="islamic-umalqura"
  defaultValue="2024-03-25"
  hint="Hijri date, for example 27 9 1446."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real Hijri date, for example 27 9 1446."
  unsupportedMessage="Enter a Hijri year from 1343 to 1500."
/>
```

```vue live example=hijri
<DateFields
  label="Date of issue"
  day-label="Day"
  month-label="Month"
  year-label="Year"
  name="issue-date"
  calendar="islamic-umalqura"
  default-value="2024-03-25"
  hint="Hijri date, for example 27 9 1446."
  incomplete-message="Enter the day, the month and the four digits of the year."
  invalid-message="Enter a real Hijri date, for example 27 9 1446."
  unsupported-message="Enter a Hijri year from 1343 to 1500."
/>
```

```ts live example=hijri framework=angular
template: `<hw-date-fields
  label="Date of issue"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="issue-date"
  calendar="islamic-umalqura"
  value="2024-03-25"
  hint="Hijri date, for example 27 9 1446."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real Hijri date, for example 27 9 1446."
  unsupportedMessage="Enter a Hijri year from 1343 to 1500."
/>`
```

### Error from the application

`error` shows the result of a rule that only the application can check. It replaces the message of the component and marks the whole group, because the component cannot know which input it concerns. It stays until the application removes it.

```html live example=error static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="error-expiry" data-hw="date-fields" data-hw-name="passport-expiry" data-hw-value="2026-03-10" data-hw-incomplete-message="Enter the day, the month and the four digits of the year." data-hw-invalid-message="Enter a real date, for example 27 3 2030." aria-invalid="true" aria-describedby="error-expiry-error">
  <legend class="hw-label">Passport expiry date</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">Day</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">Month</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">Year</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-error" id="error-expiry-error">The passport must be valid until the end of the visit.</p>
</fieldset>
```

```tsx live example=error
<DateFields
  label="Passport expiry date"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="passport-expiry"
  defaultValue="2026-03-10"
  error="The passport must be valid until the end of the visit."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date, for example 27 3 2030."
/>
```

```vue live example=error
<DateFields
  label="Passport expiry date"
  day-label="Day"
  month-label="Month"
  year-label="Year"
  name="passport-expiry"
  default-value="2026-03-10"
  error="The passport must be valid until the end of the visit."
  incomplete-message="Enter the day, the month and the four digits of the year."
  invalid-message="Enter a real date, for example 27 3 2030."
/>
```

```ts live example=error framework=angular
template: `<hw-date-fields
  label="Passport expiry date"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="passport-expiry"
  value="2026-03-10"
  error="The passport must be valid until the end of the visit."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date, for example 27 3 2030."
/>`
```

### Read-only

A read-only group stays in the tab order and submits its date, so that a reader can read and copy it. `min` and `max` apply to a date that the reader types, not to the date of a read-only group.

```html live example=readonly static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="readonly-approval" data-hw="date-fields" data-hw-name="approval-date" data-hw-value="2026-01-15" data-hw-incomplete-message="Enter the day, the month and the four digits of the year." data-hw-invalid-message="Enter a real date, for example 27 3 2026.">
  <legend class="hw-label">Date of approval</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">Day</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day" readonly></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">Month</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month" readonly></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">Year</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year" readonly></label>
  </div>
</fieldset>
```

```tsx live example=readonly
<DateFields
  label="Date of approval"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="approval-date"
  defaultValue="2026-01-15"
  readOnly
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date, for example 27 3 2026."
/>
```

```vue live example=readonly
<DateFields
  label="Date of approval"
  day-label="Day"
  month-label="Month"
  year-label="Year"
  name="approval-date"
  default-value="2026-01-15"
  readonly
  incomplete-message="Enter the day, the month and the four digits of the year."
  invalid-message="Enter a real date, for example 27 3 2026."
/>
```

```ts live example=readonly framework=angular
template: `<hw-date-fields
  label="Date of approval"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="approval-date"
  value="2026-01-15"
  [readOnly]="true"
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date, for example 27 3 2026."
/>`
```

### Disabled

`disabled` disables the native `fieldset`: the inputs leave the tab order and no date is submitted. The hint states when the date can be entered.

```html live example=disabled static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="disabled-entry" data-hw="date-fields" data-hw-name="entry-date" data-hw-incomplete-message="Enter the day, the month and the four digits of the year." data-hw-invalid-message="Enter a real date, for example 27 3 2026." aria-describedby="disabled-entry-hint" disabled>
  <legend class="hw-label">Date of entry</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">Day</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">Month</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">Year</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-hint" id="disabled-entry-hint">Available after the visa is issued.</p>
</fieldset>
```

```tsx live example=disabled
<DateFields
  label="Date of entry"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="entry-date"
  disabled
  hint="Available after the visa is issued."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date, for example 27 3 2026."
/>
```

```vue live example=disabled
<DateFields
  label="Date of entry"
  day-label="Day"
  month-label="Month"
  year-label="Year"
  name="entry-date"
  disabled
  hint="Available after the visa is issued."
  incomplete-message="Enter the day, the month and the four digits of the year."
  invalid-message="Enter a real date, for example 27 3 2026."
/>
```

```ts live example=disabled framework=angular
template: `<hw-date-fields
  label="Date of entry"
  dayLabel="Day"
  monthLabel="Month"
  yearLabel="Year"
  name="entry-date"
  [disabled]="true"
  hint="Available after the visa is issued."
  incompleteMessage="Enter the day, the month and the four digits of the year."
  invalidMessage="Enter a real date, for example 27 3 2026."
/>`
```

### Hidden label

`labelHidden` hides the label visually where a heading already asks for the date. The label stays the accessible name of the group.

```html live example=label-hidden static differences=date-fields-adapter-attributes
<div class="hw-stack">
  <h3>When does the applicant travel?</h3>
  <fieldset class="hw-field hw-date-fields" id="label-hidden-travel" data-hw="date-fields" data-hw-name="travel-date" data-hw-incomplete-message="Enter the day, the month and the four digits of the year." data-hw-invalid-message="Enter a real date, for example 27 3 2026." aria-describedby="label-hidden-travel-hint">
    <legend class="hw-label hw-sr-only">Date of travel</legend>
    <div class="hw-date-fields-inputs">
      <label class="hw-date-fields-part" data-part="day"><span class="hw-label">Day</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
      <label class="hw-date-fields-part" data-part="month"><span class="hw-label">Month</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
      <label class="hw-date-fields-part" data-part="year"><span class="hw-label">Year</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
    </div>
    <p class="hw-hint" id="label-hidden-travel-hint">For example, 27 3 2026.</p>
  </fieldset>
</div>
```

```tsx live example=label-hidden
<div className="hw-stack">
  <h3>When does the applicant travel?</h3>
  <DateFields
    label="Date of travel"
    dayLabel="Day"
    monthLabel="Month"
    yearLabel="Year"
    labelHidden
    name="travel-date"
    hint="For example, 27 3 2026."
    incompleteMessage="Enter the day, the month and the four digits of the year."
    invalidMessage="Enter a real date, for example 27 3 2026."
  />
</div>
```

```vue live example=label-hidden
<div class="hw-stack">
  <h3>When does the applicant travel?</h3>
  <DateFields
    label="Date of travel"
    day-label="Day"
    month-label="Month"
    year-label="Year"
    label-hidden
    name="travel-date"
    hint="For example, 27 3 2026."
    incomplete-message="Enter the day, the month and the four digits of the year."
    invalid-message="Enter a real date, for example 27 3 2026."
  />
</div>
```

```ts live example=label-hidden framework=angular
template: `<div class="hw-stack">
  <h3>When does the applicant travel?</h3>
  <hw-date-fields
    label="Date of travel"
    dayLabel="Day"
    monthLabel="Month"
    yearLabel="Year"
    [labelHidden]="true"
    name="travel-date"
    hint="For example, 27 3 2026."
    incompleteMessage="Enter the day, the month and the four digits of the year."
    invalidMessage="Enter a real date, for example 27 3 2026."
  />
</div>`
```

## API

### JavaScript

Table: Options of createDateFields

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `value` | `string` | `false` | — |
| `calendar` | `'gregory' \| 'islamic-umalqura'` | `false` | — |
| `min` | `string` | `false` | — |
| `max` | `string` | `false` | — |
| `name` | `string` | `false` | — |
| `required` | `boolean` | `false` | — |
| `autocomplete` | `string` | `false` | — |
| `label` | `string` | `false` | — |
| `dayLabel` | `string` | `false` | — |
| `monthLabel` | `string` | `false` | — |
| `yearLabel` | `string` | `false` | — |
| `requiredMessage` | `string` | `false` | — |
| `incompleteMessage` | `string` | `false` | — |
| `invalidMessage` | `string` | `false` | — |
| `unsupportedMessage` | `string` | `false` | — |
| `onValueChange` | `(value: string) => void` | `false` | — |

`createDateFields(root, options)` takes a `fieldset` with three inputs marked `data-hw-part`, whose value is day, month or year; `enhance()` creates the same controller for `data-hw="date-fields"`. The markup supplies the `legend`, the label of each input, the marker of a required group and the hint, whose id stands in `aria-describedby` of the `fieldset`. Each label carries the name of its input in `data-part`, by which the stylesheet makes the year wider.

Every option except `onValueChange` can also be written on the `fieldset` as `data-hw-<name>` in kebab case, as the examples do; an option that is passed to the factory wins. `calendar` is `gregory` unless it is set. `value` falls back to `data-hw-value` and then to the texts in the inputs, and `required` also to the native attribute of an input. `label`, `dayLabel`, `monthLabel` and `yearLabel` name the group or an input only where the markup gives it no name. A read-only group has `readonly` on its three inputs, and a disabled one has `disabled` on the `fieldset`. `data-size` and `data-variant` on the `fieldset` set the size (`sm`, `md` or `lg`) and the appearance (`outline` or `filled`) of the three inputs; without them the group is medium and outline.

`name` adds a hidden input with the ISO date after the row of inputs; the three inputs need no name of their own. A message is written into an element of the group marked `data-hw-error`, or into a new paragraph after the hint. While the group holds an `hw-error` paragraph with text of the application, the controller writes no message. It removes a `maxlength` from the inputs, because the browser would cut a pasted text before its spaces are removed.

The root dispatches `hw:change` with the ISO date in `detail.value`, and `onValueChange` receives the same date. The controller returns `value`, `calendar`, `setValue(value)`, `setCalendar(calendar)` and `destroy()`. `setValue` does not report the value it was given. `setCalendar` rewrites a valid date in the new calendar and reports only a value that changes with it. The controller follows a later change of `disabled`, `data-hw-calendar`, `data-hw-min` and `data-hw-max` on the root and of `disabled`, `form` and `readonly` on the day. `destroy()` restores the markup.

### React

Table: Props of DateFields

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `value` | `string` | `false` | — |
| `defaultValue` | `string` | `false` | `''` |
| `onValueChange` | `(value: string) => void` | `false` | — |
| `labelHidden` | `boolean` | `false` | `false` |
| `dayLabel` | `string` | `true` | — |
| `monthLabel` | `string` | `true` | — |
| `yearLabel` | `string` | `true` | — |
| `min` | `string` | `false` | — |
| `max` | `string` | `false` | — |
| `name` | `string` | `false` | — |
| `form` | `string` | `false` | — |
| `readOnly` | `boolean` | `false` | — |
| `autoComplete` | `string` | `false` | — |
| `incompleteMessage` | `string` | `true` | — |
| `invalidMessage` | `string` | `true` | — |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `hint` | `ReactNode` | `false` | — |
| `error` | `ReactNode` | `false` | — |
| `label` | `ReactNode` | `false` | — |
| `required` | `boolean` | `false` | — |
| `requiredMessage` | `string` | `false` | — |
| `calendar` | `'gregory' \| 'islamic-umalqura'` | `false` | `'gregory'` |
| `unsupportedMessage` | `string` | `false` | — |
| `size` | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | `'outline' \| 'filled'` | `false` | `'outline'` |

DateFields holds an ISO string. Use `value` with `onValueChange` for a controlled group, or `defaultValue` for an uncontrolled one. `onValueChange` receives the empty string as soon as the texts are no valid date, and it is not called for a value that the application sets.

`label` is the legend. It is required unless `aria-label` or `aria-labelledby` names the group. A surrounding [Field](./field.md) names the group as well; the type still asks for the prop, so write `label={undefined}` there. The type also asks for `requiredMessage` with `required` and for `unsupportedMessage` with the Umm al-Qura calendar. `label`, `hint` and `error` are renderable content.

The other attributes of a native `fieldset`, such as `id`, `className` and `disabled`, and `ref` reach the `fieldset`. Each input takes the id of the group, followed by -day, -month or -year.

### Vue

Table: Props, events and slots of DateFields

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `modelValue` | prop | `string` | `false` | — |
| `defaultValue` | prop | `string` | `false` | `''` |
| `labelHidden` | prop | `boolean` | `false` | `false` |
| `dayLabel` | prop | `string` | `true` | — |
| `monthLabel` | prop | `string` | `true` | — |
| `yearLabel` | prop | `string` | `true` | — |
| `calendar` | prop | `'gregory' \| 'islamic-umalqura'` | `false` | `'gregory'` |
| `min` | prop | `string` | `false` | — |
| `max` | prop | `string` | `false` | — |
| `name` | prop | `string` | `false` | — |
| `form` | prop | `string` | `false` | — |
| `disabled` | prop | `boolean` | `false` | `false` |
| `readonly` | prop | `boolean` | `false` | `false` |
| `autocomplete` | prop | `string` | `false` | — |
| `requiredMessage` | prop | `string` | `false` | — |
| `incompleteMessage` | prop | `string` | `true` | — |
| `invalidMessage` | prop | `string` | `true` | — |
| `unsupportedMessage` | prop | `string` | `false` | — |
| `label` | prop | `string` | `false` | — |
| `hint` | prop | `string` | `false` | — |
| `error` | prop | `string` | `false` | — |
| `required` | prop | `boolean` | `false` | — |
| `update:modelValue` | event | `(value: string) => void` | `false` | — |
| `size` | prop | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | prop | `'outline' \| 'filled'` | `false` | `'outline'` |

`v-model` binds the ISO string, and `defaultValue` sets the initial value of an uncontrolled group. `label` is required unless `aria-label`, `aria-labelledby` or a surrounding [Field](./field.md) names the group. `requiredMessage` is required with `required`, and `unsupportedMessage` with the Umm al-Qura calendar.

Attributes such as `id` and `class` reach the `fieldset`. The component renders no slot. A template ref gives `element`, the `fieldset`, and `focus()`, which moves focus to the day.

### Angular

Table: Inputs, outputs and content of hw-date-fields

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `controlId` | input | `string \| null \| undefined` | `false` | — |
| `label` | input | `string` | `false` | `''` |
| `name` | input | `string` | `false` | `''` |
| `hint` | input | `string` | `false` | `''` |
| `error` | input | `string` | `false` | `''` |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `aria-invalid` | input | `boolean` | `false` | `false` |
| `form` | input | `string \| null` | `false` | `null` |
| `required` | input | `boolean` | `false` | — |
| `disabled` | input | `boolean` | `false` | `false` |
| `value` | input | `string` | `false` | `''` |
| `readOnly` | input | `boolean` | `false` | `false` |
| `labelHidden` | input | `boolean` | `false` | `false` |
| `dayLabel` | input | `string` | `true` | — |
| `monthLabel` | input | `string` | `true` | — |
| `yearLabel` | input | `string` | `true` | — |
| `calendar` | input | `'gregory' \| 'islamic-umalqura'` | `false` | `'gregory'` |
| `min` | input | `string` | `false` | `''` |
| `max` | input | `string` | `false` | `''` |
| `autocomplete` | input | `string` | `false` | `''` |
| `requiredMessage` | input | `string` | `false` | `''` |
| `incompleteMessage` | input | `string` | `true` | — |
| `invalidMessage` | input | `string` | `true` | — |
| `unsupportedMessage` | input | `string` | `false` | `''` |
| `valueChange` | output | `string` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |
| `size` | input | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | input | `'outline' \| 'filled'` | `false` | `'outline'` |

`HwDateFieldsComponent` (`hw-date-fields`) holds the ISO string. Bind `[(value)]`, or use the component as a form control with `ngModel` or `formControl`. `label` is required unless `aria-label`, `aria-labelledby` or a surrounding `hw-field` names the group. `requiredMessage` is required with `required`, and `unsupportedMessage` with the Umm al-Qura calendar. `controlId` sets the id of the `fieldset`.

`focused` and `blurred` are emitted when focus enters and leaves the group, not when it moves between its inputs. `focus()` moves focus to the day.

The component is also the validator of its form control. It gives one of four errors, and none while the control is disabled or read-only. These are the errors, in the order of the listing below:

1. A required group is empty.
2. A text is missing, or the year has fewer than four digits.
3. The date does not exist, or it lies outside `min` and `max`.
4. The date lies outside the Umm al-Qura calendar, whose first and last day the error holds.

The second and the third error name the input to correct. All but the first hold the texts of the three inputs, or the value of the application when the inputs cannot show it.

```ts title="control.errors"
{ required: true }

{ dateIncomplete: { part: 'year', actual: { day: '27', month: '3', year: '19' } } }

{ calendarDate: { part: 'day', actual: { day: '30', month: '2', year: '1990' },
    min: '', max: '' } }

{ calendarUnsupported: { calendar: 'islamic-umalqura', min: '1924-08-01', max: '2077-11-16',
    actual: { day: '1', month: '1', year: '1342' } } }
```

## Accessibility

The group is a native `fieldset` named by its `legend`, and each input is named by its own visible label. The hint and the error describe the group through `aria-describedby`. The component writes no placeholder, so an example of a date stands in the hint.

Table: Keyboard interaction of DateFields

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus to the day, then to the month, to the year and out of the group. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves focus through the group in the opposite order. |

- Focus never moves to the next input by itself, so a reader can correct a digit in any input. The other keys are those of a native text input.
- A message appears when focus leaves the group, or after a failed submission; an empty required group is reported after a failed submission only. A value of the application that the inputs cannot show, such as a date outside the Umm al-Qura calendar, is reported at once, because three empty inputs would hide it. When a click takes the focus away, the message waits for the end of the click, so that it does not move the control under the pointer.
- The message is a paragraph with `role="alert"` and also the native validation message of the input to correct. Only that input is marked `aria-invalid="true"`. After a failed submission the browser moves focus to it when it is the first invalid control of the form.
- An error from the application marks the `fieldset` with `aria-invalid="true"` and has no role. When the server refuses a date, the application moves focus to the day or to a summary of the errors.
- A required group shows one marker after its label and writes `aria-required` on the inputs. The native attribute is left out, because the browser would ask for each input separately.
- A click on the label of a surrounding [Field](./field.md) moves focus to the day. Give the hint to DateFields and not to the Field, so that it stands above the message of the component.
- The three inputs stand in one row on a page of 320 px and in a narrow card. With enlarged text they wrap, so that every text stays readable.

## RTL and localisation

DateFields has no built-in text: the application writes every label, hint and message in the language of the page. The order is day, month and year in both languages. The row follows the direction of the page, so the day stands at the right in Arabic, while the digits inside each input run from left to right.

- Arabic-Indic and Persian digits are accepted and become Latin digits as they are typed. Spaces and direction marks of a pasted text are removed; every other character stays visible so that the reader can correct it.
- The calendar does not depend on the language: an Arabic page can ask for a Gregorian date, and an English page for a Hijri one. The hint names the calendar where a reader could expect the other one.
- `value`, `min` and `max` are Gregorian ISO dates in both calendars, without a time or a time zone.
- The pinned Umm al-Qura table covers `1924-08-01` to `2077-11-16` (AH 1343 to 1500). A date outside it can be entered in the Gregorian calendar only.
- An ISO date inside a message of the component is isolated from left to right, so that Arabic text does not reorder it. The text of `error` is shown as the application gives it.
- The application stores the ISO date. Where a document states a Hijri date, it stores that date as issued as well, and does not replace it by a computed one.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of DateFields; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The three inputs, their labels, the hint and the error use the form controls that the [input notes](../nic-inputs.md) map to the supplied Platforms Code style sheet, with the confidence of each mapping. Asking for a known date in three inputs is a decision of Hawiyah.
- The line of an input shows success only when the whole date is valid, and an error only together with the message: an adaptation that the [notes on validation colours](../input-validation-colors.md) describe.
- The pinned Umm al-Qura reference, its supported range and the limits of its sources are described in the [calendar reliability note](../date-calendars.md), which also asks to keep the date of an identity record as it was issued.
