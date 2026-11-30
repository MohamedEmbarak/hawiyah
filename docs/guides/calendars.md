# Gregorian and Hijri dates

Calendar and DatePicker hold a Gregorian ISO date and display it in the Gregorian or the Umm al-Qura calendar. This guide states what the value is, which range the Umm al-Qura table supports, how the locale is supplied and what the civil Umm al-Qura calendar does not decide.

## The value is a Gregorian ISO date

The value of [Calendar](../components/calendar.md) and [DatePicker](../components/date-picker.md) is a date-only string in the form YYYY-MM-DD, whichever calendar the component displays. The bounds `min` and `max` are Gregorian ISO dates in the same form, and the date that a form submits is the same string, except for the React [Calendar](../components/calendar.md) with a date that it does not support (see the section A value outside the range). Switching the display calendar keeps the selected date: it changes how the day is shown, never which day is selected.

A date has no time and no time zone. The packages treat a date-only value as a string and not as a timestamp, so an application that holds an instant chooses the day it belongs to before it passes the date to a component. The helper `formatDate` of `@hawiyah/core` is meant for instants and is not the canonical converter for date-only values: its Hijri conversion comes from the Intl data of the runtime, which can differ from the pinned table that the picker uses. For date-only values `@hawiyah/core` provides `getCalendarDateParts`, `convertCalendarDate`, `formatCalendarDate`, `getCalendarMonth` and `moveCalendarDate`.

## The two calendars

The display calendar is the `calendar` option of [Calendar](../components/calendar.md), and [DatePicker](../components/date-picker.md) takes the same option. It has two values.

- The value gregory is the Gregorian display of [Calendar](../components/calendar.md), and it is the display when no `calendar` is given.
- The value islamic-umalqura is the Umm al-Qura display of [Calendar](../components/calendar.md), from a pinned reference table.

DatePicker shows a switch between the two in its dialog, directly before the calendar; the Vue DatePicker omits it when calendarSwitchable is false. A standalone [Calendar](../components/calendar.md) renders no switch, so the application changes its display with its own control: the React, Vue and Angular components take the new `calendar` value, and the vanilla controller offers `setCalendar`. The texts of the switch, which are the names of the control and of its two options, are written by the application like every other text of the components.

The month names, the numbers of the days and the names of the days that the reader hears are produced from the date in the displayed calendar. The numeric day, month and year of a Hijri date come from the reference table, and Intl supplies only the names and their order. Formatted dates use Latin digits in both languages.

## The supported Umm al-Qura range

The Umm al-Qura calendar of the packages is a reference table with a fixed range. Every adapter uses the same table through `@hawiyah/core`, so the vanilla, React, Vue and Angular adapters convert, bound and move dates alike.

Table: Supported range of the Umm al-Qura table

| Calendar | First day | Last day |
| --- | --- | --- |
| Umm al-Qura | 1343-01-01 AH | 1500-12-30 AH |
| Gregorian ISO | 1924-08-01 | 2077-11-16 |

`@hawiyah/core` exports the two Gregorian dates as `UMALQURA_MIN_DATE` and `UMALQURA_MAX_DATE`. A conversion or a movement outside the range is rejected, and there is no fallback to the civil Islamic calendar or to a conversion of the browser, so a date never takes another meaning silently. In a month grid, the days of the neighbouring months that fall outside the range are disabled, and navigation stops at the boundary. The table records the months as its source gives them, and a historical month can have 28 or 31 days.

### A value outside the range

A Gregorian date outside the range stays the value; the component does not rewrite it. The hidden input of the React [Calendar](../components/calendar.md) submits an empty string while the value is outside the range of the displayed calendar, outside `min` and `max` or rejected by `isDateDisabled`; the Vue, Angular and vanilla components submit the date. When the Umm al-Qura calendar is displayed:

- [Calendar](../components/calendar.md) shows no Hijri selection and holds `unsupportedMessage` in a status element after the grid, and `rangeLabel` names the focusable element that describes the supported range.
- [DatePicker](../components/date-picker.md) keeps the ISO text in its input, marks the input invalid while the Hijri calendar is chosen and explains it with `unsupportedMessage`. Switching back to the Gregorian calendar clears that error, and Gregorian entry remains available throughout.

The component has no built-in message. The `unsupportedMessage` of [Calendar](../components/calendar.md) and [DatePicker](../components/date-picker.md) is a text of the application, written in the language of the page, which may state the range from `UMALQURA_MIN_DATE` and `UMALQURA_MAX_DATE`. An ISO date inside a message is isolated left-to-right so that it stays readable in a right-to-left sentence. [Calendar](../components/calendar.md) requires `unsupportedMessage` while the display is Umm al-Qura, and [DatePicker](../components/date-picker.md) requires it in every use.

## The locale from the application

The `locale` option is required by [Calendar](../components/calendar.md) and [DatePicker](../components/date-picker.md), and it is a BCP 47 tag that the application supplies. It selects only how Intl writes the names of months, weekdays and days. It does not choose the calendar, the text of any label or message, the numerals or the direction: calendar, locale and direction are independent, and `dir` comes from the page or, in Angular, from the `direction` input of [Calendar](../components/calendar.md).

The packages never fall back to the locale of the browser, to the language of the document or to a default locale. Without a locale, the core helpers that call Intl, such as `formatCalendarDate` and `getCalendarMonth`, throw a TypeError. A component warns during development and leaves out what Intl would have produced: Calendar keeps its root element and renders no toolbar, weekday row or grid, and DatePicker keeps the typed ISO text and its validation but shows no formatted date. An Arabic locale, such as ar-SA, does not select the Umm al-Qura calendar either: the calendar comes from the `calendar` option of [Calendar](../components/calendar.md) (`defaultCalendar` of the React [DatePicker](../components/date-picker.md)) or from the reader in the switch of DatePicker, never from the locale.

## Civil calendar and religious sighting

The Umm al-Qura calendar of the packages is a civil reference. Its month starts come from the pinned HijriDate 2.3.0 table, normalised to integer Julian days, with calendar arithmetic from the date library @internationalized/date. The [calendar reliability note](../date-calendars.md) states what this establishes and what it does not:

- Every supported day is converted forward and compared with a SHA-256 oracle generated by the pinned HijriDate converter, and every reverse conversion is checked. This shows agreement with the stated dataset.
- The table is not a statement of exact parity with every current service of the Saudi authority, and it is not a determination of religious moon-sighting dates.
- A date tied to Ramadan, Eid, Hajj or public holidays follows the relevant announcement, which an application reads from its own source. A picker is not a moon-sighting authority.
- A record of an identity document keeps its dates as issued, together with the calendar and its source, and does not overwrite an original Hijri or Gregorian field with a derived value. A far-future deadline is checked against its governing source before it is committed.

The two notes behind these statements are the [calendar reliability note](../date-calendars.md), which covers provenance, range, conversion checks and the limits of the sources, and the section Calendars and date values of the [coverage notes](../coverage.md).

## Example

The example is a [Calendar](../components/calendar.md) in the Umm al-Qura calendar. It opens on a fixed month, and its value is the Gregorian ISO date `2026-03-12`.

```html live example=umalqura static differences=calendar-adapter-markup,calendar-adapter-tree,calendar-vanilla-height
<div class="hw-calendar" data-hw="calendar" data-hw-locale="en" data-hw-calendar="islamic-umalqura" aria-label="Appointment date" data-hw-previous-label="Previous month" data-hw-next-label="Next month" data-hw-range-label="Supported range" data-hw-unsupported-message="This date is outside the supported Umm al-Qura range." data-hw-value="2026-03-12"></div>
```

```tsx live example=umalqura
<Calendar locale="en" calendar="islamic-umalqura" label="Appointment date" previousLabel="Previous month" nextLabel="Next month" rangeLabel="Supported range" unsupportedMessage="This date is outside the supported Umm al-Qura range." defaultValue="2026-03-12" />
```

```vue live example=umalqura
<Calendar locale="en" calendar="islamic-umalqura" label="Appointment date" previous-label="Previous month" next-label="Next month" range-label="Supported range" unsupported-message="This date is outside the supported Umm al-Qura range." default-value="2026-03-12" />
```

```ts live example=umalqura framework=angular
template: `<hw-calendar locale="en" calendar="islamic-umalqura" label="Appointment date" previousLabel="Previous month" nextLabel="Next month" rangeLabel="Supported range" unsupportedMessage="This date is outside the supported Umm al-Qura range." value="2026-03-12" />`
```

The grid shows Umm al-Qura months and days for the date, and the value that the component reports stays the Gregorian ISO string. The [Calendar](../components/calendar.md) and [DatePicker](../components/date-picker.md) pages state the full API, the keyboard interaction and the other variants, such as the bounds and the read-only state.
