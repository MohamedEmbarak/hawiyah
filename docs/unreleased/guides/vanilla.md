# JavaScript without a framework

`@hawiyah/styles` and `@hawiyah/vanilla` are used on plain HTML: the application writes the markup, and `enhance()` attaches the controllers. This guide states what each package supplies, how a page loads them with and without a build step, who owns the markup and how an enhancement is undone.

## What the two packages supply

`@hawiyah/styles` holds the stylesheet, in which every component is a set of classes that start with hw- and of data attributes on native elements. `@hawiyah/vanilla` holds the controllers of the components that need script and the function `enhance()` that finds them. The stylesheet does not assign roles, manage focus, trap dialogs or implement keyboard navigation. Each component page documents its markup and, where the component has one, its controller.

The application writes the markup, the text, the language and the direction. The packages contain no built-in strings and never read the document language to choose text, as [Getting started](../guides/getting-started.md) states for every way of use.

## Loading the stylesheet

With a bundler, the stylesheet is imported once at the entry point of the application, together with `enhance()`. The reset is a separate opt-in file, and a separate fonts file loads the fonts that the tokens name; neither is part of the stylesheet.

```js title="src/main.js"
import '@hawiyah/styles/styles.css';
import { enhance } from '@hawiyah/vanilla';

const release = enhance(document.querySelector('#application'));
```

The attribute `data-hw-density` on the root element of the page chooses the sizes of the controls. A new page writes the value auto, which has the sizes for phones on a phone, as the guide [Themes and typography](../guides/theming.md#sizes-for-phones) states.

```html title="index.html"
<html lang="en" dir="ltr" data-hw-density="auto">
```

The published stylesheet is one flat file with no import rule, so a page can also link it as it is. Fonts and icons are referenced relative to the file, so the dist directory of `@hawiyah/styles` is served as it is, with its assets directory beside the file. A linked stylesheet is enough for every component that is markup and classes only, and for the native elements that work without script.

## Without a build step

A page that no bundler builds loads two files, one stylesheet and one classic script. The stylesheet has the rules of the published stylesheet without its comments and spaces. The script holds what `@hawiyah/vanilla` exports, the public functions of `@hawiyah/core` and everything that they depend on, so it loads nothing else.

```html title="index.html"
<link rel="stylesheet" href="/vendor/hawiyah/styles.min.css">
<script src="/vendor/hawiyah/hawiyah.min.js" data-hw-auto defer></script>
```

With the attribute `data-hw-auto` on its own tag, the script enhances the whole document when it is read, and afterwards it starts the components in content that another script adds and releases those in content that is removed. The page needs no inline script, so it works under a strict [Content policy](../guides/content-policy.md). A page that contains the tag twice starts each component once.

Without the attribute nothing happens until the page calls the script through its one global object, which has the name Hawiyah. The object holds the exports of both packages and the version of the library. A page that passes options, such as the texts that its components share, starts in this way as well.

```html title="index.html"
<script src="/vendor/hawiyah/hawiyah.min.js" defer></script>
<script src="/scripts/requests.js" defer></script>
```

```js title="scripts/requests.js"
const release = Hawiyah.enhance(document.querySelector('#application'));

document.querySelector('#updated').textContent = Hawiyah.formatCalendarDate('2026-03-12', { locale: 'en' });
```

Table: The files of a page without a build step

| File | Use |
| --- | --- |
| `@hawiyah/styles/styles.min.css` | Every component and the tokens. It stands in the directory dist of its package, beside the directory assets, which holds the icons and the fonts. |
| `@hawiyah/vanilla/browser/hawiyah.min.js` | The controllers and the global object. It stands in the directory dist/browser of its package. |
| `@hawiyah/styles/reset.css` | Optional: a reset for a new page whose base styling the application owns. |
| `@hawiyah/styles/fonts.css` | Optional: the fonts that the tokens name. |

Each release on GitHub contains a zip archive with these files, the licences and one example page, for a team that does not use npm. Serve the files from the site of the page itself. A public content delivery network learns the address of every visitor and which page the visitor opens, and the content policy of the page has to allow it.

## Markup written by the application

A component page writes the markup of its component in the first block of each live example, and the stylesheet defines the classes and attributes of that markup. The markup is semantic HTML: a [Button](../components/button.md) is a native `button` with the class `hw-button`, a field is a `label` associated with its control, and a native `dialog` supplies modality, its top layer and Escape handling when it is shown with the showModal method.

Several components work without any script: native buttons, fields, select, file input and progress, and the accordion built on `details` and `summary`. Tabs, the single-select combobox, tooltip and pagination enhance an explicit `data-hw` hook, and the other controllers of the table below do the same. Markup that a controller needs carries the hook `data-hw` with the name of the component. When a required element of its structure is missing, `enhance()` leaves the component as it was written, reports the error and starts all others; a factory that the application calls itself throws the error.

## Components with a controller

`enhance()` starts 46 hooks. Each row names the hook, the factory that `@hawiyah/vanilla` exports and the page of the component.

Table: Hooks and factories of @hawiyah/vanilla

| Hook | Factory | Page |
| --- | --- | --- |
| `data-hw="accordion"` | `createAccordion` | [Accordion](../components/accordion.md) |
| `data-hw="applied-filters"` | `createAppliedFilters` | [Filter panel](../components/filter-panel.md) |
| `data-hw="calendar"` | `createCalendar` | [Calendar](../components/calendar.md) |
| `data-hw="carousel"` | `createCarousel` | [Carousel](../components/carousel.md) |
| `data-hw="checkbox-group"` | `createCheckboxGroup` | [Checkbox group](../components/checkbox-group.md) |
| `data-hw="combobox"` | `createCombobox` | [Combobox](../components/combobox.md) |
| `data-hw="content-navigation"` | `createContentNavigation` | [Content navigation](../components/content-navigation.md) |
| `data-hw="cookie-consent"` | `createCookieConsent` | [Cookie consent](../components/cookie-consent.md) |
| `data-hw="copy-button"` | `createCopyButton` | [Copy button](../components/copy-button.md) |
| `data-hw="data-table"` | `createDataTable` | [Data table](../components/data-table.md) |
| `data-hw="date-fields"` | `createDateFields` | [Date fields](../components/date-fields.md) |
| `data-hw="date-picker"` | `createDatePicker` | [Date picker](../components/date-picker.md) |
| `data-hw="dialog"` | `createDialog` | [Dialog](../components/dialog.md) |
| `data-hw="drawer"` | `createDrawer` | [Drawer](../components/drawer.md) |
| `data-hw="error-summary"` | `createErrorSummary` | [Error summary](../components/error-summary.md) |
| `data-hw="feedback"` | `createFeedback` | [Feedback](../components/feedback.md) |
| `data-hw="file-dropzone"` | `createFileDropzone` | [File dropzone](../components/file-dropzone.md) |
| `data-hw="file-upload"` | `createFileUpload` | [File upload](../components/file-upload.md) |
| `data-hw="file-upload-list"` | `createFileUploadList` | [File upload](../components/file-upload.md) |
| `data-hw="filter-panel"` | `createFilterPanel` | [Filter panel](../components/filter-panel.md) |
| `data-hw="identifier-field"` | `createIdentifierField` | [Identifier field](../components/identifier-field.md) |
| `data-hw="menu"` | `createMenu` | [Menu](../components/menu.md) |
| `data-hw="multi-select"` | `createMultiSelect` | [Multi-select](../components/multi-select.md) |
| `data-hw="navigation-drawer"` | `createNavigationDrawer` | [Navigation drawer](../components/navigation-drawer.md) |
| `data-hw="number-field"` | `createNumberField` | [Number field](../components/number-field.md) |
| `data-hw="pagination"` | `createPagination` | [Pagination](../components/pagination.md) |
| `data-hw="password-field"` | `createPasswordField` | [Password field](../components/password-field.md) |
| `data-hw="pin-input"` | `createPinInput` | [PIN input](../components/pin-input.md) |
| `data-hw="popover"` | `createPopover` | [Popover](../components/popover.md) |
| `data-hw="portal-header"` | `createPortalHeader` | [Portal header](../components/portal-header.md) |
| `data-hw="radio-group"` | `createRadioGroup` | [Radio group](../components/radio-group.md) |
| `data-hw="range-slider"` | `createRangeSlider` | [Range slider](../components/range-slider.md) |
| `data-hw="rating"` | `createRating` | [Rating](../components/rating.md) |
| `data-hw="results-view"` | `createResultsView` | [Results view](../components/results-view.md) |
| `data-hw="search-field"` | `createSearchField` | [Search field](../components/search-field.md) |
| `data-hw="side-navigation"` | `createSideNavigation` | [Side navigation](../components/side-navigation.md) |
| `data-hw="skip-link"` | `createSkipLink` | [App shell](../components/app-shell.md) |
| `data-hw="step-progress"` | `createStepProgress` | [Step progress](../components/step-progress.md) |
| `data-hw="stepper"` | `createStepper` | [Stepper](../components/stepper.md) |
| `data-hw="summary-list"` | `createSummaryList` | [Summary list](../components/summary-list.md) |
| `data-hw="tabs"` | `createTabs` | [Tabs](../components/tabs.md) |
| `data-hw="tag-input"` | `createTagInput` | [Tag input](../components/tag-input.md) |
| `data-hw="toast-region"` | `createToastRegion` | [Toast region](../components/toast-region.md) |
| `data-hw="toggle-group"` | `createToggleGroup` | [Toggle group](../components/toggle-group.md) |
| `data-hw="tooltip"` | `createTooltip` | [Tooltip](../components/tooltip.md) |
| `data-hw="tree-view"` | `createTreeView` | [Tree view](../components/tree-view.md) |

The other components have no controller. They are markup and classes only, and the application owns their state and removes what it dismisses: the [Alert](../components/alert.md), the [Chip](../components/chip.md), the [Skeleton](../components/skeleton.md), the [Notification list](../components/notification-list.md), the [Stat](../components/stat.md), the [Timeline](../components/timeline.md), and the [Service card](../components/service-card.md) are examples. The package README of `@hawiyah/vanilla` documents the markup of these components, and the README of `@hawiyah/styles` lists the classes of the layout primitives.

## Enhancing and undoing

`enhance()` finds the elements with a registered `data-hw` hook inside the element it receives, and the element itself when it matches, creates the controller of each and returns a function. Without an argument it enhances the whole document. The returned function undoes the enhancement, and an application calls it before it removes the subtree.

```js title="src/page.js"
import { enhance } from '@hawiyah/vanilla';

const root = document.querySelector('#application');
const release = enhance(root);

// Before the subtree is removed or replaced:
release();
root.remove();
```

An element whose controller cannot start, for example because a required part of its markup is missing, stays as it was written, and all others start. The error and the element are written to the console. The second argument of `enhance()` changes this. It also holds the texts that the components share, and it lets the function follow a page that changes.

Table: The options of enhance()

| Option | Use |
| --- | --- |
| texts, locale and calendar | The texts that mean the same in every component, the locale and the calendar, for each controller inside the root. The section on text below names the order of the sources. |
| onError | A function that receives the error of an element that cannot start, and an object with the element and the name of its hook. It also receives the error of a running component that cannot take the texts, the locale or the calendar of a later call. It replaces the message on the console. A function that throws ends the start: everything is released and `enhance()` throws the same error, which suits a test. |
| observe | With the value true, hooks in content that a script adds to the root later start as well, and those in content that is removed are released. An element that only moves keeps its controller. |

The option observe is for a page whose parts are loaded by script, for example by htmx, by Turbo or by a content management system. It follows elements that are added and removed. It does not start a component again whose inner parts are replaced: replace the element that carries the hook. It is never used on a tree that React, Vue or Angular renders.

```js title="src/requests.js"
import { enhance } from '@hawiyah/vanilla';

enhance(document, {
  observe: true,
  onError: (error, { element, name }) => reportProblem(`${name}: ${error}`, element),
});
```

A component starts from the markup as the server wrote it. A copy of a page on which components run also holds what their controllers added. A component that starts from the copy adds it a second time, so a calendar shows its month twice. Turbo and htmx keep such copies for the back button. A page that uses one of them lets the browser ask the server instead:

```html title="index.html"
<!-- Turbo, in the head of the page -->
<meta name="turbo-cache-control" content="no-cache">

<!-- htmx, on an element of the page -->
<main hx-history="false">…</main>
```

Where a copy is needed, the application calls the function that `enhance()` returned before the copy is made, and `enhance()` again afterwards.

`getController()` returns the controller that `enhance()` started on an element, or undefined. The name of the hook gives the result its type. `enhance()` ends this controller, so the application does not destroy it.

```ts title="src/tabs.ts"
import { getController } from '@hawiyah/vanilla';

const tabs = document.querySelector('#request');
if (tabs) getController(tabs, 'tabs')?.select('documents');
```

Repeated calls of `enhance()` on the same elements share one controller, and each returned function releases only its own registration. The last release destroys the controller. The destroy restores the attributes and the original input values that the controller changed, removes the nodes and listeners it created and closes the dialogs that it opened. Besides the controllers, `enhance()` records on each `hw-input`, `hw-textarea` and `hw-select` whether it holds a value, in the attribute `data-hw-filled`, and it blocks the activation of each `hw-checkbox`, `hw-radio` and `hw-switch` that is read-only or marked disabled with `aria-disabled`. The release of these observations restores the authored value of the attribute, or removes it, and lifts the block.

Each controller can also be created directly with its factory, which takes the root element and, except `createSkipLink`, an options object, and returns a controller. Every controller has a destroy method, which is idempotent, and the owner of a direct controller calls it. A direct controller is not released by the function that `enhance()` returns.

```ts title="src/dialog.ts"
import { createDialog } from '@hawiyah/vanilla';

const dialog = document.querySelector<HTMLDialogElement>('#review');
if (dialog) {
  const controller = createDialog(dialog, {
    onOpenChange: open => console.info(open ? 'opened' : 'closed'),
  });
  controller.show();
  controller.close();
  controller.destroy();
}
```

The members of each controller, its options and its events are on the page of its component, in the JavaScript part of the API section. A controller that reports a change does so with a bubbling `hw:change` event on its root, and the detail of the event depends on the component. Some controllers, such as the [Side navigation](../components/side-navigation.md), dispatch no event.

The import of the package gives the event its type, on an element and on the document. One listener on the document can serve every component: the target of the event is the root of the component that reports.

```ts title="src/events.ts"
import '@hawiyah/vanilla';

document.addEventListener('hw:change', event => {
  const component = event.target as HTMLElement;
  if (component.dataset.hw === 'pagination' && event.detail.page) {
    console.info(`Page ${event.detail.page}`);
  }
});
```

The detail holds each key of each controller, and all of them are optional, because the listener receives the event of every component. A listener that knows its component names the type of the detail, which carries the name of the component:

```ts title="src/tabs.ts"
import type { TabsChangeDetail } from '@hawiyah/vanilla';

document.querySelector('#request')?.addEventListener('hw:change', event => {
  const { value } = event.detail as TabsChangeDetail;
  console.info(`Tab ${value}`);
});
```

`HwChangeEvent` is the type of the event with a detail, for a function of the application that takes the event.

The [Accordion](../components/accordion.md) below is one component of the table. Its markup is native `details` elements, so every section opens and closes without script, and `enhance()` adds the controller that animates the change and reports it. The same example is written in the four ways of use.

```html live example=sections static
<div class="hw-accordion" data-hw="accordion">
  <details class="hw-accordion-item" data-hw-value="who">
    <summary class="hw-accordion-trigger">Who can submit a request</summary>
    <div class="hw-accordion-content">An applicant, or a representative who holds a signed authorisation, can submit a request.</div>
  </details>
  <details class="hw-accordion-item" data-hw-value="documents">
    <summary class="hw-accordion-trigger">Which documents are needed</summary>
    <div class="hw-accordion-content">Attach a copy of the identity document and one proof of address.</div>
  </details>
  <details class="hw-accordion-item" data-hw-value="duration">
    <summary class="hw-accordion-trigger">How long a review takes</summary>
    <div class="hw-accordion-content">A review usually takes five working days from the date of submission.</div>
  </details>
</div>
```

```tsx live example=sections
<Accordion
  items={[
    { value: 'who', title: 'Who can submit a request', content: 'An applicant, or a representative who holds a signed authorisation, can submit a request.' },
    { value: 'documents', title: 'Which documents are needed', content: 'Attach a copy of the identity document and one proof of address.' },
    { value: 'duration', title: 'How long a review takes', content: 'A review usually takes five working days from the date of submission.' },
  ]}
/>
```

```vue live example=sections
<Accordion
  :items="[
    { value: 'who', title: 'Who can submit a request', content: 'An applicant, or a representative who holds a signed authorisation, can submit a request.' },
    { value: 'documents', title: 'Which documents are needed', content: 'Attach a copy of the identity document and one proof of address.' },
    { value: 'duration', title: 'How long a review takes', content: 'A review usually takes five working days from the date of submission.' },
  ]"
/>
```

```ts live example=sections framework=angular
template: `<hw-accordion
  [items]="[
    { value: 'who', title: 'Who can submit a request', content: 'An applicant, or a representative who holds a signed authorisation, can submit a request.' },
    { value: 'documents', title: 'Which documents are needed', content: 'Attach a copy of the identity document and one proof of address.' },
    { value: 'duration', title: 'How long a review takes', content: 'A review usually takes five working days from the date of submission.' },
  ]"
/>`
```

## One owner for each subtree

A controller of `@hawiyah/vanilla` changes the elements it enhances: it writes attributes, creates nodes and attaches listeners. The subtree therefore has one owner at a time. Three rules follow from the packages.

- Never enhance markup that React, Vue or Angular renders. Those frameworks own their trees and render the component themselves, so no vanilla controller is mounted into them. Use the adapter of the framework for that subtree.
- Do not mix direct and automatic enhancement on one element. An element is either enhanced by `enhance()` through its hook or has a controller that the application created and destroys.
- The structure and the options of a controller are fixed while it is active. To replace them, destroy the controller first, change the markup and enhance it again. The disabled attributes of options may change while a controller is active.

An application that removes or re-renders a subtree calls the release function of `enhance()`, or the destroy method of a direct controller, before it does so.

## Text, locale and warnings

Every text that a controller places on an element it creates comes from the application. A controller uses the first source that has text: the authored markup, then the controller option of the same name, then an attribute of the form `data-hw-` followed by the kebab-case name on the controller root, then the texts that `enhance()` received. An authored name of a root or landmark is never replaced. Three options replace the authored name of an inner control when they are passed explicitly: `clearLabel` of the [Search field](../components/search-field.md), `showLabel` of the [Password field](../components/password-field.md) and `brandLabel` of the [Portal header](../components/portal-header.md). A function input, such as the label of a page, is a template attribute named without the word get, whose placeholders are filled from the data. The four attributes of the listing below are read when the root holds an items container, whose markup the [Pagination](../components/pagination.md) page shows.

```html title="index.html"
<nav data-hw="pagination" aria-label="Search results pages" data-hw-page-label="Page {page}"
  data-hw-gap-label="Pages {start} to {end}" data-hw-jump-label="Go to page" data-hw-go-label="Go">…</nav>
```

The texts of `enhance()` are those that mean the same in every component, such as the message of a required field, so each is written once. A text for one component stands under components, with the name of its factory without the word create. These texts fill a place that has no text and add no part to a component.

```js title="src/main.js"
import { enhance } from '@hawiyah/vanilla';

enhance(document, {
  locale: 'en-GB',
  texts: {
    getPageLabel: 'Page {page}',
    requiredMessage: 'Enter a value.',
    components: { Combobox: { requiredMessage: 'Choose an item from the list.' } },
  },
});
```

To change them while the page is shown, call `enhance()` on the same root with the new values, and release the first call afterwards. The controllers stay, so an open dialog stays open.

A controller that formats a number or a date, or sorts text, takes a locale as an option, from the attribute `data-hw-locale` on its root or from `enhance()`. The [Calendar](../components/calendar.md) and the [Date picker](../components/date-picker.md) require it always, and the [Data table](../components/data-table.md) requires it when a column sorts. When a required text is missing, the controller renders nothing in its place and does not throw. When a required locale is missing, it does not throw either, and the feature renders unformatted or unsorted: the Calendar renders no grid, and the Data table keeps its rows in source order. A warning is written once for each component and input in development. A page without a build step counts as development unless a script that stands before the one of the library sets the global flag __HAWIYAH_DEV__ to false.

The README of `@hawiyah/vanilla` lists the text inputs of every controller in one table.

## Sources

The statements of this guide are read from the READMEs of `@hawiyah/styles`, `@hawiyah/vanilla` and `@hawiyah/core`, from the declarations and the published JavaScript of `@hawiyah/vanilla` and from the entry of the changelog for 0.3.0 that describes the supply of text and locale by the application. The component pages named above state the markup and the options of each component.
