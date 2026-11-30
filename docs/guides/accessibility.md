# Accessibility

Hawiyah supplies the behaviour of its components, such as keyboard operation, focus return, roles and states, and the application supplies every name, label, message, language and direction. The project works to WCAG 2.2 AA as its target, and this page states what the packages provide, what the application writes, and what the checks of this guide do and do not prove.

## Target and scope

The target of the project is WCAG 2.2 AA. A target is not a statement of what the packages meet: no package, component or example of Hawiyah is stated to meet it, and the guide records evidence and open items on each component page instead. The [design principles](../design-principles.md) list contrast, focus visibility, keyboard operation, accessible names, reflow, reduced motion and zoom as design inputs, and state that a passing automated check is not an accessibility audit.

The packages cover the behaviour of their components. The accessibility of a page also depends on its content, its reading order, its headings and its own styles, which only the application controls. The stylesheet does not assign roles, manage focus, trap dialogs, announce errors or implement keyboard navigation. The native elements and the adapters supply roles, focus return and keyboard behaviour; containment in a modal comes from the native `dialog`, and the announcement of the application's own errors is the application's.

## What the packages provide

The components start from native elements: a button is a `button`, a modal is a native `dialog`, a disclosure is `details` with `summary`, and a form control is a native control with a native `label`. The browser therefore supplies the role, the place in the tab order and the activation keys, and the adapters add behaviour only where a pattern needs more than the native element gives.

### Keyboard behaviour

Components that follow a WAI-ARIA Authoring Practices pattern document their keys in a keyboard table in their Accessibility section. [Tabs](../components/tabs.md#accessibility) moves focus with the arrow keys, <kbd>Home</kbd> and <kbd>End</kbd> and keeps one tab in the tab order, and [Menu](../components/menu.md#accessibility) opens from its trigger with <kbd>Enter</kbd>, <kbd>Space</kbd> or an arrow key and moves between its items with type-ahead. [Popover](../components/popover.md#accessibility) is a disclosure whose content is reached with the ordinary tab order, so it does not trap focus.

The horizontal arrow keys of a tab list follow the computed direction of the element, and the Angular [Tabs](../components/tabs.md#accessibility) component also takes an explicit direction input, so Right Arrow moves to the next tab in a left-to-right page and Left Arrow in a right-to-left page, while the vertical keys stay vertical in both.

### Focus return

Several components return focus to the element that opened them, and each page states the rule for its own component.

- [Dialog](../components/dialog.md#accessibility) closes with focus on the element that opened it, when that element is still connected to the page. The browser keeps focus inside the open modal and makes the page behind it inert, and the package adds no focus trap of its own.
- [Popover](../components/popover.md#accessibility) and [Menu](../components/menu.md#accessibility) return focus to the trigger on <kbd>Escape</kbd>. A press outside them, or focus moving outside them, closes them and leaves focus where the reader put it.
- [ToastRegion](../components/toast-region.md#accessibility) moves focus to a neighbouring dismiss button, or to the region itself, when the message that held focus is dismissed.
- [CookieConsent](../components/cookie-consent.md) is not modal and moves no focus when it closes, so the application sends focus to a suitable place.

After a route change, focus, announcements and scroll restoration remain the application's. The packaged skip links move focus to their target on every activation, and the links of [ContentNavigation](../components/content-navigation.md) move it on keyboard activation only, so a pointer activation scrolls to the section and leaves focus on the link. Neither writes the address fragment, except that [ContentNavigation](../components/content-navigation.md) writes it, without adding a history entry, when the application enables the address option of the component. [AppShell](../components/app-shell.md#accessibility) places the skip link first in the source order.

### Roles and states

Where a pattern needs them, the components write the roles and states themselves, and the application does not repeat them, except where a component page names a state that the application writes. [Tabs](../components/tabs.md#accessibility) writes the tab list, tab and tab panel roles with `aria-selected`, `aria-controls` and `aria-labelledby`. [Menu](../components/menu.md#accessibility) and [Popover](../components/popover.md#accessibility) write `aria-expanded` and `aria-controls` on the trigger. [Spinner](../components/spinner.md#accessibility) is a status element. [ToastRegion](../components/toast-region.md#accessibility) separates polite messages from urgent ones in two live regions. A toggle button uses `aria-pressed`, which [IconButton](../components/icon-button.md#accessibility) writes from its `pressed` input in Angular only; in the other adapters the application writes the native attribute.

A control that must stay reachable at a bound is not disabled with the native attribute: the controllers write `aria-disabled="true"` on the previous and next arrows of Carousel and Pagination, which keeps them in the tab order so that focus is not lost, and the stylesheet keeps their focus ring at full opacity. The attribute does not suppress click behaviour by itself.

## What the application supplies

The seven packages contain no built-in string, no translation and no default locale. Every word that a component places on its own elements, such as accessible names, labels of internal controls, headings and status or validation messages, comes from the application, as a prop in React and Vue, an input in Angular, and an option or an attribute in vanilla. The names differ by adapter, and each component page lists them. [Getting started](getting-started.md#text-from-the-application) describes the rule for the text inputs.

### Accessible names

A control that shows no text, such as an icon button, a dismiss button or a toggle, needs a name that states its action, and the application writes it. The example names an [IconButton](../components/icon-button.md) with its `label` and hides the icon from assistive technology, so the name comes from the text and never from the picture.

```html live example=name differences=icon-button-adapter-markup
<button class="hw-button hw-icon-button" type="button" data-variant="ghost" data-size="md" aria-label="Download the receipt"><span class="hw-icon" data-icon="download-01" aria-hidden="true"></span></button>
```

```tsx live example=name
<IconButton label="Download the receipt"><span className="hw-icon" data-icon="download-01" /></IconButton>
```

```vue live example=name
<IconButton label="Download the receipt"><span class="hw-icon" data-icon="download-01"></span></IconButton>
```

```ts live example=name framework=angular
template: `<hw-icon-button label="Download the receipt"><span class="hw-icon" data-icon="download-01"></span></hw-icon-button>`
```

The same rule applies to the names of landmarks and widgets. The [Dialog](../components/dialog.md#accessibility) close button takes its name from `closeLabel` in React, Vue and Angular and from an `aria-label` in the vanilla markup, and the [ToastRegion](../components/toast-region.md#accessibility) dismiss button takes it from `getDismissLabel`, which should include the title of the message so that several buttons differ. Where several controls repeat in a list, the name includes the subject.

A text that a component needs is a required input of the component, although the declarations of an adapter can mark it optional and check it at render time instead. When a required text is missing or empty, the component renders nothing in its place and warns once in development with a message that starts with the word Hawiyah and a colon; a production build stays silent. The warning is a prompt to the developer and not a substitute for review, because a missing name is an accessibility defect in the page.

### Labels, hints and errors

A field is a native control with a native `label` whose `for` names the control, and the hint and the error are associated with the control through `aria-describedby`. [Field](../components/field.md#accessibility) hands the identifier, the label and the description to a Hawiyah value control inside it, and the application associates a native control itself. Related controls are grouped with a native `fieldset` and `legend`.

The required marker is hidden from assistive technology, so the native `required` attribute of the control carries the requirement: text-like controls keep `required`, radio groups keep it on each radio, and MultiSelect and TagInput explain the requirement in their hint. A non-empty error of [Field](../components/field.md#accessibility) marks a Hawiyah value control inside it with `aria-invalid="true"`, and the application writes `aria-invalid` on a native control. In React, the error paragraph of [Field](../components/field.md#accessibility) has no role unless the application sets `errorRole` to the alert role, so an error that appears after a submission is announced only when the application asks for it.

### Messages

Status, result and validation messages are texts of the application. [Combobox](../components/combobox.md) takes `getResultsMessage`, which returns the whole string for the number of results, and `requiredMessage`, the validation message of a required value. A constraint whose message is missing still blocks submission. A function input returns the complete string, and the component adds no words or punctuation to it, so the application controls grammar and plurals in each language.

Some feedback depends on the text alone. [ToastRegion](../components/toast-region.md#accessibility) states that colour is not the only signal and that the meaning of a message belongs in its title or text, and [Spinner](../components/spinner.md#accessibility) holds a visually hidden name that tells the reader what is loading. A loading indicator needs a matching announcement from the application.

### Language and direction

The application sets `lang` and `dir` on the document or on a subtree, and the two are independent: an English page can contain an Arabic region, and the reverse. No component reads `lang`, the document language or the language of the browser, and no component writes `lang` or a default `dir` for the page. A component writes `dir` only on an element of its own, such as `dir="ltr"` around the ISO dates of Calendar and DatePicker, `dir="auto"` on each suggestion of SearchField, and `dir="ltr"` on the input of PinInput in Vue, which is a recorded defect of 0.3.0. [Getting started](getting-started.md#language-and-direction) shows both attributes. A region in another language carries its own `lang` so that assistive technology can choose the voice.

A component that formats a date or a number, or sorts text, such as [DatePicker](../components/date-picker.md) with its `locale`, takes the locale from the application and does not fall back to the locale of the browser. The packaged styles use logical properties, and focus rings stay visible in both directions.

### Tooltips, targets and custom styles

A tooltip supplements the accessible name of a control and does not replace it. [Tooltip](../components/tooltip.md#accessibility) contains no control and holds no information that a reader needs to complete a task. The packages do not decide target size for a product: the source small button is not a blanket 44 px target, the compact density uses smaller buttons, and the mobile density sets small, default and large buttons of 32, 40 and 44 px at a 16 px root size, so the application evaluates target spacing and interaction needs for its own screens.

Customisation keeps the rules above. The guide on [extending Hawiyah](../extension.md#preserve-accessibility-during-customization) asks that labels stay connected to controls, that focus stays visible, that the keyboard order stays logical, that a custom trigger keeps its interaction semantics and that a visual rearrangement does not make the reading order misleading.

## Reduced motion and forced colours

The reduced-motion preference of the reader removes animation and transitions from the stylesheet. Button, switch and field transitions and the loading animations stop while state and focus behaviour stay as they are, the opening animation of [Dialog](../components/dialog.md#accessibility) is removed, and the rotation of [Spinner](../components/spinner.md#accessibility) is turned off. A progress bar without a value shows static stripes instead of a moving segment.

Forced-colours mode preserves visible controls and selection boundaries and draws the value of a native progress element in the system highlight colour. These rules cover the packaged components only. The animation, transitions and colours that an application adds are its own to adapt.

For the animated wordmark loader, the styles README directs the application to use the static SVG as the source of a `picture` element for the reduced-motion media query, to give the decorative image empty alternative text, and to write the loading text as a separate localised status element.

## Colour contrast of the tokens

The token tests of the repository check selected foreground and background pairs in its Hawiyah and its DGA reference themes, in light and dark modes. The [token contrast checks](../validation.md#token-contrast-scope) assert a ratio of 4.5:1 for the named text and status pairs and 3:1 for the named control and focus boundaries, and they composite semi-transparent status backgrounds over both the canvas and the surface. The checks cover those named pairings. They do not cover arbitrary custom overrides or every composition that an application can draw.

Two adaptations serve contrast. The shared subtle-text role in the light mode uses the Neutral 600 value so that text stays readable on muted surfaces, and rendered field borders use the stronger control-border value instead of the original field-border value. The [DGA reference notes](../dga-reference.md) state that the source values are not a claim that every pairing of foreground and background meets the target, and that source correspondence and contrast results are kept separate. The roles of the code block are measured against its surface in the notes on [code and prose](../code-and-prose.md).

A semantic token is a relationship: a surface colour is judged together with its text, border, focus, hover, disabled and error colours. A theme change or a custom palette needs the contrast of those pairs measured again, in the light and dark modes and in both directions that the product uses, as the guide on [extending Hawiyah](../extension.md) states.

## How this guide checks its examples

Each live example of the guide is written four times, in vanilla HTML, React, Vue and Angular, and the build checks the four results against each other.

- The structure, the accessibility tree and the rendering of the four results must be equal, so an adapter that exposes a different name, role or state fails the build unless a known difference is recorded.
- The build runs axe, with the WCAG 2.2 AA tags, in each of the four frame documents of every group at rest. A violation fails the build, so an example without an accessible name does not reach a page. A framed example with a width of 390 px is checked there too.
- Each component with a controller has a keyboard table in its Accessibility section, and the build requires the table in both languages. The Tabs table is written from the keyboard check report, and the tables of the components listed below as keyboard exceptions are written from the READMEs of the installed packages.

### Keyboard checks and their exceptions

For [Tabs](../components/tabs.md), the guide presses the keys of the table in all four adapters, in left-to-right and right-to-left frames, and asserts the outcome of each step against the WAI-ARIA Authoring Practices pattern and the contract of the packages. The expected outcome is fixed before the check is written, and each check has a negative control, a deliberately wrong oracle under which every step that presses a key must fail.

The other components with a controller are known keyboard exceptions. Their keyboard tables follow the READMEs of the installed packages and are not yet verified by the keyboard checks of the guide, and the evidence panel of each page lists that as an open item. The components are [FileUpload](../components/file-upload.md), [AppShell](../components/app-shell.md), [Accordion](../components/accordion.md), [Tooltip](../components/tooltip.md), [Popover](../components/popover.md), [Menu](../components/menu.md), [Dialog](../components/dialog.md), [Drawer](../components/drawer.md), [ToastRegion](../components/toast-region.md), [CookieConsent](../components/cookie-consent.md), [PasswordField](../components/password-field.md), [SearchField](../components/search-field.md), [PinInput](../components/pin-input.md), [Rating](../components/rating.md), [Combobox](../components/combobox.md), [MultiSelect](../components/multi-select.md), [TagInput](../components/tag-input.md), [RangeSlider](../components/range-slider.md), [Calendar](../components/calendar.md), [DatePicker](../components/date-picker.md), [FileDropzone](../components/file-dropzone.md), [ToggleGroup](../components/toggle-group.md), [Pagination](../components/pagination.md), [Stepper](../components/stepper.md), [ContentNavigation](../components/content-navigation.md), [CopyButton](../components/copy-button.md), [TreeView](../components/tree-view.md), [SideNavigation](../components/side-navigation.md), [NavigationDrawer](../components/navigation-drawer.md), [PortalHeader](../components/portal-header.md), [Carousel](../components/carousel.md), [DataTable](../components/data-table.md) and [Feedback](../components/feedback.md).

### What the checks do not prove

The checks prove structure, names, types, defaults, the keys of the keyboard table, the outcome of each Tabs step and the equality of the four results. They do not prove the following.

- That a sentence of a page is true. A reviewer reads each page against the installed packages.
- That an accessible name is apt. axe finds a missing name, not a misleading one, and the text of an example is not checked for meaning.
- That an example works with a screen reader. The guide does not run assistive technology, and the packages state that the repeated announcement of an identical message of [CopyButton](../components/copy-button.md) has not been verified with a screen reader.
- That an interaction leaves the page free of violations. axe runs at rest, and the keyboard outcomes are asserted for Tabs only.
- That an application is free of defects. The examples are small, and the reading order, the headings, the zoom and reflow behaviour, the touch targets and the content of a product are outside what a component check sees.
- That the tokens meet the target in every combination, as the section on contrast states.

An automated tool finds a part of the possible defects, and the validation record of the repository says of its own axe scans that they are not a complete WCAG audit and do not assess every interactive state. A product needs its own evaluation with the keyboard, with assistive technology, with its own content in each language and direction, and with its own theme.
