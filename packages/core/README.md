# @hawiyah/core

`normalizeRatingMax(max)` provides a finite integer capacity from 1 to 20
(default/fallback 5). `normalizeRatingValue(value, max)` bounds a finite score
without discarding fractions; invalid numbers become 0. Rating inputs floor
that value to an integer, while `RatingDisplay` preserves aggregate fractions.

Framework-independent behavior utilities for Hawiyah. No browser globals
are accessed at import, so pure helpers and package imports work in SSR.

See [API.md](./API.md) for the complete API and behavior contract. Locale, text
direction, numbering system and calendar are independent settings.

The package has two entries. `@hawiyah/core` is public: what it exports stays for a
whole major version. `@hawiyah/core/internal` holds what only the framework adapters
and the vanilla controllers of the same version use. It has no promise between
versions, so an application does not import from it.

Core chooses no locale and holds no strings. Every helper that calls Intl
(`formatNumber`, `formatRiyal`, `formatRiyalToParts`, `formatDate`, `sortRows`,
`getCalendarMonth`, `formatCalendarDate`) takes a required `locale`, a BCP 47 tag or a priority list
of tags from the application. There is no default and no fallback to a built-in
locale or to the locale of the host: a missing locale is a type error and throws
a `TypeError` at run time.

```ts
formatNumber(1250, { locale: 'ar-SA' });
formatRiyal(1250, { locale: 'ar-SA', maximumFractionDigits: 0 }); // "1,250 ⃁" with Intl's direction marks
formatDate('2026-10-28T09:00:00+03:00', { locale: 'ar-SA', dateStyle: 'medium' });
sortRows(rows, 'name', 'ascending', 'ar-SA');
```

General `formatDate` uses runtime Intl for instants. Its Gregorian calendar and
Asia/Riyadh time zone are defaults of the helper, not locale choices; pass
`calendar` or `timeZone` to change them. It is not the canonical Hijri
conversion API: an operating system's ICU data can differ from the date picker.

Calendar, date picker, site verification and file upload text is supplied by the
application; core has no label registry.

For date-only values, use `getCalendarDateParts`, `convertCalendarDate`,
`formatCalendarDate`, `getCalendarMonth`, and `moveCalendarDate`. Their Saudi
Umm al-Qura provider uses the pinned published HijriDate 2.3.0 reference table
with @internationalized/date calendar math. The supported range is AH 1343–1500
(Gregorian 1924-08-01 through 2077-11-16). Conversions and movement reject dates
outside that range; month grids clamp their display anchor and disable unsupported
spillover cells. There is no fallback to the civil Islamic calendar.
Without `month`, `getCalendarMonth` shows the month of a `value` inside `min` and
`max`, else today held inside `min` and `max`. Its `hasPrevious` and `hasNext` are
false when the calendar has no such month or the whole month lies before `min` or
after `max`; the four adapters disable their month buttons by them.

The picker and canonical formatter obtain numeric year/month/day from that same
reference. Intl supplies localized names and ordering. Formatted dates use Latin digits in both languages. A display
calendar switch retains the selected Gregorian ISO date. See
[provenance](./third-party/provenance.json) and the bundled third-party license;
the published reference is not a certification of exact parity with every current
official service or a determination of religious moon-sighting dates.

Other helpers normalize Arabic digits and sort records immutably with stable
localized comparison. `layoutStyles` emits CSS variables without reading the
viewport; responsive behavior stays in CSS.

`copyText(text)` writes to the clipboard when it is called, never before, and
resolves to `copied`, `denied`, `unavailable`, `failed` or `empty`; it does not
read the clipboard and does not throw.

```ts
import { bindLinkNavigation } from '@hawiyah/core';

// Once, in the browser: packaged links are handed to the application's router.
const links = bindLinkNavigation(document, { navigate: ({ path }) => { router.navigate(path); } });
// links.destroy() removes the listener.
```

`bindLinkNavigation` adds one delegated click listener and renders nothing.
Links keep their `href`; modified clicks, `target`, `download`,
`rel="external"`, other origins, links outside the base path and in-page
fragments stay with the browser. Focus, announcements and scroll restoration
after a route change remain the application's.

`getNavigationGroupEntries(item)` returns the entries that NavigationDrawer and
SideNavigation show for a group: the page of the group first, when the group has an
`href`, then its children.

More helpers for lists, forms, files and focus, each documented in [API.md](./API.md):

| Helper | Purpose |
| --- | --- |
| `groupOptions(options)` | The options of a list, gathered under the names of their groups in the order in which the list shows them. |
| `getOptionSegments(label, query)`, `getMatchSegments(text, query)` | A text in pieces, with what a search found marked. The pieces are text, never markup. |
| `toneIcons` | The packaged icon for each tone of a message. |
| `observeFormReset(control, onReset)`, `sameValue(a, b)` | One listener for a native form reset, reported after the browser has reset the controls; the comparison behind "notify only when the value changed". |
| `observeFieldValue(element)` | Marks a native field the application writes as filled or empty, for its border. |
| `evaluateFileSelection(files, rules?)`, `matchesFileAccept(file, accept)` | One rule for a batch of chosen or dropped files: accepted whole or not at all, with a reason per rejected file. |
| `prepareRemovalFocus(container, control, options)` | Focus goes to the neighbouring item when a control removes its own item. |
| `focusErrorTarget(element)` | Focus goes to the field that an error belongs to, as from a link of ErrorSummary. |
| `getDateViolation(draft, options)` | The constraint a typed date violates, in one order for every adapter. |
| `normalizePinInput(raw, length, previous?, inputType?)` | Digits of a one-time code, normalized before the length is applied. |
| `parseDateFields(parts, options?)`, `getDateFieldParts(value, calendar?)` | A date from the texts of its three parts, with the part to correct, and the way back. |
| `identifierFormats`, `normalizeIdentifier(text, format)`, `formatIdentifier(value, format)`, `getIdentifierViolation(value, format)` | The form of an IBAN and of three Saudi numbers. A value of the right form is not a verified one. |
| `FeedbackValue`, `ConsentChoice` | Value types shared by Feedback and CookieConsent. |
| `announce(message, options?)` | Says a text to screen readers that nobody can see. |
| `observeOverflow(element, options?)` | The edges of a scrolling area that hide something. |
| `reserveBottomSpace(element)` | The height of a bar at the bottom of the window, as `--hw-floating-offset`. |
| `createToastQueue(options?)` | The messages of one ToastRegion, for an application that adds them from many places: in turn, at most three at a time, and one message that follows an operation. |
| `CloseRequest`, `FocusTarget` | Types shared by the dialogs: a request to close that can be refused, and where the focus goes. |

```ts
import { observeFormReset, sameValue } from '@hawiyah/core';

// In the browser, after the control is mounted.
const resets = observeFormReset(input, () => {
  if (!sameValue(value, target)) setValue(target);
});
// resets.destroy() removes the listener.
```

None of these helpers holds text or chooses a locale, and none reads a browser
global when the module is evaluated.

Project code is licensed under Apache-2.0. Bundled third-party data retains its
documented MIT license. The package is published on npm as a pre-1.0 release, so
a minor version may still change its API. The framework adapters depend on it;
install it directly only when application code imports these helpers.
