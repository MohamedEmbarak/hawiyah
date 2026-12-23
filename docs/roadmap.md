# Roadmap and release gates

Version 0.4.0 is published: twelve new components and one consistent API in the
four adapters. 1.0.0 follows with the enriched components, which are the existing
ones with more options and parts, with the components that are still missing, and
with the evidence to keep the API stable. This page states what belongs to 1.0.0,
what has been checked and what has not.

## Status vocabulary

- **Planned:** the work is in scope; no source may exist yet.
- **Built:** the implementation exists for the named package. This does not say
  that every promised behaviour has been checked.
- **Verified:** named checks passed for a stated configuration. The record names
  the evidence and the limits that remain.

[components.json](../components.json) tracks the three per component and adapter
for the published version. The [validation record](validation.md) holds dates,
commands, environments and results.

## What 1.0 contains

| Part | In 0.4.0 | To come |
|---|---|---|
| New form components | RadioGroup and CheckboxGroup, ErrorSummary, DateFields, IdentifierField, FilterPanel | AttachmentsField, selectable cards |
| New content and status components | SummaryList and SummaryCard, ConfirmationPanel, StepProgress, ResultsView, Icon, FeaturedIcon | TaskList, CodeSnippet, Quote, List, UtilityBar, FloatingButton |
| Compound parts | None | Card and Dialog as parts that an application arranges itself, menu groups and checkable items, row selection in DataTable |
| One API | One name for the same prop, event, region and size in every component and adapter | The same names in the new options and parts, and an upgrade guide |
| Policy | [Versions, support and deprecation](versioning.md), as a text | The policy takes effect |

Out of scope: chart, map, editor, PDF, payment and CAPTCHA engines, uploading,
routing and data fetching, which stay in the application
([integrations](integrations.md)); seasonal artwork; and any claim of official
recognition.

## Release gates

A gate that has not run stays listed as open.

| Gate | How it is checked | State |
|---|---|---|
| Behaviour in each adapter | Unit tests, form reset and submission, server rendering and hydration | CI, every push |
| The same result in four adapters | The shared browser checks of `tests/host/quality.ts`: markup, size, axe, 320 px, focus, forced colours, reduced motion, Arabic and English, light and dark | CI, for the components that have a case |
| Example applications | Portal, component and calendar suites in React, Vue and Angular | CI, every push |
| Packages | Clean consumer of the packed tarballs, on the current framework versions and on the oldest supported ones | CI, every push |
| Angular ahead-of-time build and prerendering | The Guide preview build with the packages of the branch | CI, on a pull request |
| Publication | A version tag publishes only what passed the whole CI on that commit | Enforced by the publish workflow |
| Firefox and WebKit | The host suite in both browsers | CI, every push, for the components that have a case |
| Screen readers, in Arabic and English | NVDA on Windows, VoiceOver on macOS and iOS, by a person | Open |
| Real phones | An iPhone and an Android phone: keyboards, autofill, dialogs, filters | Open |
| Arabic terminology | Review of component names and pages by a native reader | Open |
| Official artwork | Confirmation of the terms for the bundled marks | Open |

DGA alignment has its own evidence: the [reference record](dga-reference.md), the
[checklist review](dga-checklist-review.md) and the [coverage](coverage.md).
Passing tests do not certify compliance.

## After 1.0

Candidates that add without changing a name: a date range picker, time and phone
fields, repeatable form sections, remote options in Combobox and MultiSelect, a
cookie preferences panel, a rating section and further page templates. Real
product needs decide the order.
