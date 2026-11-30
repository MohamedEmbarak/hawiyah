# JavaScript without a framework

`@hawiyah/styles` and `@hawiyah/vanilla` are used on plain HTML: the application writes the semantic markup of a component, and `enhance()` attaches the controllers of the components that have one. This guide states what each package supplies, who owns the markup and how an enhancement is undone.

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

Without a bundler, the built stylesheet can be linked directly. The published stylesheet is one flat file with no import rule, so a page links it as it is. Fonts and icons are referenced relative to the file, so the dist directory of `@hawiyah/styles` is served as it is, with its assets directory beside the file.

```html title="index.html"
<link rel="stylesheet" href="/vendor/hawiyah/styles.css">
<!-- Optional, only for a new application whose base styling you own: -->
<link rel="stylesheet" href="/vendor/hawiyah/reset.css">
```

A linked stylesheet is enough for every component that is markup and classes only, and for the native elements that work without script. The package `@hawiyah/vanilla` is an ES module that imports `@hawiyah/core` by its package name, which a browser does not resolve by itself, and `@hawiyah/core` in turn imports @internationalized/date by its package name, so running `enhance()` on a page without a bundler needs both imports resolved in some other way.

## Markup written by the application

A component page writes the markup of its component in the first block of each live example, and the stylesheet defines the classes and attributes of that markup. The markup is semantic HTML: a [Button](../components/button.md) is a native `button` with the class `hw-button`, a field is a `label` associated with its control, and a native `dialog` supplies modality, its top layer and Escape handling when it is shown with the showModal method.

Several components work without any script: native buttons, fields, select, file input and progress, and the accordion built on `details` and `summary`. Tabs, the single-select combobox, tooltip and pagination enhance an explicit `data-hw` hook, and the other controllers of the table below do the same. Markup that a controller needs carries the hook `data-hw` with the name of the component, and a controller throws when a required element of its structure is missing.

## Components with a controller

`enhance()` registers 33 hooks, and `@hawiyah/vanilla` exports one more controller, `createFileUploadList`, which is not registered under a hook. Together these are the 34 components with a controller. Each row names the hook, the factory and the page that documents its markup, its options and its keyboard behaviour.

Table: Hooks and factories of @hawiyah/vanilla

| Hook | Factory | Page |
| --- | --- | --- |
| `data-hw="accordion"` | `createAccordion` | [Accordion](../components/accordion.md) |
| `data-hw="calendar"` | `createCalendar` | [Calendar](../components/calendar.md) |
| `data-hw="carousel"` | `createCarousel` | [Carousel](../components/carousel.md) |
| `data-hw="combobox"` | `createCombobox` | [Combobox](../components/combobox.md) |
| `data-hw="content-navigation"` | `createContentNavigation` | [Content navigation](../components/content-navigation.md) |
| `data-hw="cookie-consent"` | `createCookieConsent` | [Cookie consent](../components/cookie-consent.md) |
| `data-hw="copy-button"` | `createCopyButton` | [Copy button](../components/copy-button.md) |
| `data-hw="data-table"` | `createDataTable` | [Data table](../components/data-table.md) |
| `data-hw="date-picker"` | `createDatePicker` | [Date picker](../components/date-picker.md) |
| `data-hw="dialog"` | `createDialog` | [Dialog](../components/dialog.md) |
| `data-hw="drawer"` | `createDrawer` | [Drawer](../components/drawer.md) |
| `data-hw="feedback"` | `createFeedback` | [Feedback](../components/feedback.md) |
| `data-hw="file-dropzone"` | `createFileDropzone` | [File dropzone](../components/file-dropzone.md) |
| `data-hw="menu"` | `createMenu` | [Menu](../components/menu.md) |
| `data-hw="multi-select"` | `createMultiSelect` | [Multi-select](../components/multi-select.md) |
| `data-hw="navigation-drawer"` | `createNavigationDrawer` | [Navigation drawer](../components/navigation-drawer.md) |
| `data-hw="pagination"` | `createPagination` | [Pagination](../components/pagination.md) |
| `data-hw="password-field"` | `createPasswordField` | [Password field](../components/password-field.md) |
| `data-hw="pin-input"` | `createPinInput` | [PIN input](../components/pin-input.md) |
| `data-hw="popover"` | `createPopover` | [Popover](../components/popover.md) |
| `data-hw="portal-header"` | `createPortalHeader` | [Portal header](../components/portal-header.md) |
| `data-hw="range-slider"` | `createRangeSlider` | [Range slider](../components/range-slider.md) |
| `data-hw="rating"` | `createRating` | [Rating](../components/rating.md) |
| `data-hw="search-field"` | `createSearchField` | [Search field](../components/search-field.md) |
| `data-hw="side-navigation"` | `createSideNavigation` | [Side navigation](../components/side-navigation.md) |
| `data-hw="skip-link"` | `createSkipLink` | [App shell](../components/app-shell.md) |
| `data-hw="stepper"` | `createStepper` | [Stepper](../components/stepper.md) |
| `data-hw="tabs"` | `createTabs` | [Tabs](../components/tabs.md) |
| `data-hw="tag-input"` | `createTagInput` | [Tag input](../components/tag-input.md) |
| `data-hw="toast-region"` | `createToastRegion` | [Toast region](../components/toast-region.md) |
| `data-hw="toggle-group"` | `createToggleGroup` | [Toggle group](../components/toggle-group.md) |
| `data-hw="tooltip"` | `createTooltip` | [Tooltip](../components/tooltip.md) |
| `data-hw="tree-view"` | `createTreeView` | [Tree view](../components/tree-view.md) |
| None | `createFileUploadList` | [File upload](../components/file-upload.md) |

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

```ts title="src/events.ts"
const root = document.querySelector('[data-hw="accordion"]');

root?.addEventListener('hw:change', event => {
  console.info((event as CustomEvent).detail);
});
```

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

Every text that a controller places on an element it creates comes from the application. A controller uses the first source that has text: the authored markup, then the controller option of the same name, then an attribute of the form `data-hw-` followed by the kebab-case name on the controller root. An authored name of a root or landmark is never replaced. Three options replace the authored name of an inner control when they are passed explicitly: `clearLabel` of the [Search field](../components/search-field.md), `showLabel` of the [Password field](../components/password-field.md) and `brandLabel` of the [Portal header](../components/portal-header.md). A function input, such as the label of a page, is a template attribute named without the word get, whose placeholders are filled from the data. The four attributes of the listing below are read when the root holds an items container, whose markup the [Pagination](../components/pagination.md) page shows.

```html title="index.html"
<nav data-hw="pagination" aria-label="Search results pages" data-hw-page-label="Page {page}"
  data-hw-gap-label="Pages {start} to {end}" data-hw-jump-label="Go to page" data-hw-go-label="Go">…</nav>
```

A controller that formats a number or a date, or sorts text, takes a locale as an option or as the attribute `data-hw-locale` on its root. The [Calendar](../components/calendar.md) and the [Date picker](../components/date-picker.md) require it always, and the [Data table](../components/data-table.md) requires it when a column sorts. When a required text is missing, the controller renders nothing in its place and does not throw. When a required locale is missing, it does not throw either, and the feature renders unformatted or unsorted: the Calendar renders no grid, and the Data table keeps its rows in source order. A warning is written once for each component and input in development. A page without a bundler counts as development unless it sets the global flag __HAWIYAH_DEV__ to false.

The README of `@hawiyah/vanilla` lists the text inputs of every controller in one table.

## Sources

The statements of this guide are read from the READMEs of `@hawiyah/styles`, `@hawiyah/vanilla` and `@hawiyah/core`, from the declarations and the published JavaScript of `@hawiyah/vanilla` and from the entry of the changelog for 0.3.0 that describes the supply of text and locale by the application. The component pages named above state the markup and the options of each component.
