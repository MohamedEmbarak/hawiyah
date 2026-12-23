# @hawiyah/styles

Framework-neutral presentation for Hawiyah. The same styles serve semantic vanilla
HTML and the React, Angular, and Vue adapters. Every component is opt-in; no global
application reset or external font fetch occurs in the component stylesheet.

```ts
import '@hawiyah/styles/styles.css';
// Optional, for a new application whose base styling you own:
import '@hawiyah/styles/reset.css';
```

The published `styles.css` is one flat stylesheet: the build inlines the tokens
from `@hawiyah/tokens/tokens.css` and every component file in source order, so it
contains no `@import` and a page can link it directly, without a bundler. Fonts
and icons are referenced relative to the file, so serve the package's `dist`
directory as it is (for example, copy `dist/styles.min.css` together with
`dist/assets/`). `styles.min.css` has the rules of `styles.css` without its comments
and spaces, for a page that no build step makes smaller:

```html
<link rel="stylesheet" href="/vendor/hawiyah/styles.min.css">
<!-- Optional, only for a new application whose base styling you own: -->
<link rel="stylesheet" href="/vendor/hawiyah/reset.css">
```

`reset.css` and `fonts.css` remain separate, opt-in files. Six more files hold parts
of `styles.css`, for a page that loads `@hawiyah/tokens/tokens.css` itself or uses
one part alone:

| File | What it holds |
| --- | --- |
| `components.css` | Every component: `styles.css` without the tokens |
| `layout.css` | The layout components (Container, Stack, Grid and the others), AppShell and PageHeader |
| `icons.css` | The packaged icons |
| `riyal.css` | The riyal sign and its font |
| `code.css` | Inline code, keys and code blocks |
| `prose.css` | Authored text in `hw-prose` |

Each needs the tokens first. Do not combine them with `styles.css`, which already
contains them. In the repository, `src/components` holds one sheet for each
component and `src/components.css` joins them; these sheets are not published on
their own.
CSS custom properties provide theming without a framework, utility-class
compiler, or CSS-in-JS runtime.

```html
<main lang="ar" dir="rtl" data-hw-theme="dga" data-hw-mode="light">
  <div class="hw-field">
    <label class="hw-label" for="request-name">اسم الطلب</label>
    <input class="hw-input" id="request-name" aria-describedby="name-hint">
    <p class="hw-hint" id="name-hint">اسم واضح يساعدك على متابعة الطلب.</p>
  </div>
  <button class="hw-button" type="submit">متابعة الطلب</button>
</main>
```

## Stable class and state API

| Family | Classes and attributes |
| --- | --- |
| Actions | `hw-button`; `data-variant="primary|default|secondary|outline|outline-white|light|danger|ghost|soft|link"`; `data-size="sm|md|lg"`; `data-icon-only` |
| Icons | `hw-icon` with `data-icon` and `data-size="sm|md|lg|xl|2xl"`; `hw-icon-button`; `data-shape="square|circle"`; `hw-icon-background` with `data-size="xs|md|xl"`; `hw-icon-background` with `data-variant="featured"`, `data-size="sm|md|lg|xl"`, `data-tone`, `data-style="light|outline|dark"`, `data-shape="square"` ([Featured icon](../../docs/dga-featured-icons.md)) |
| Forms | `hw-field`, `hw-label`, `hw-input`, `hw-textarea`, `hw-select`, `hw-hint`, `hw-error`; `aria-invalid="true"` |
| Date fields | `hw-date-fields` on the `fieldset`, `hw-date-fields-inputs` around the three labels; `data-size` and `data-variant` on the `fieldset` and on each `hw-input` |
| Date field parts | `hw-date-fields-part` on each label; `data-part="day|month|year"`; `--hw-date-fields-part-size` (5rem) and `--hw-date-fields-year-size` (7rem) set the widths |
| Identifier field | `hw-identifier-field` on the `hw-input` |
| Search | `hw-search-field`, `hw-search-control`, `hw-search-clear`, `hw-search-suggestions`, `hw-search-option`, `hw-search-submit`; composition: `hw-search-form`, `hw-search-terms`, `hw-search-term`, `hw-search-advanced`; active option uses `aria-selected="true"` |
| Choices | `hw-choice` on a label; `hw-checkbox`, `hw-radio`, `hw-switch` on native inputs |
| Choice groups | `hw-radio-group` and `hw-checkbox-group` on a `fieldset` with `hw-field`; `data-orientation="vertical|horizontal"` |
| Choice group parts | `hw-choice-list` around the options; `hw-choice-description` on the text under the label of an option |
| Tabs | `hw-tabs`, `hw-tab-list`, `hw-tab`, `hw-tab-panel`; `aria-selected`; optional vertical `aria-orientation` |
| Tab overflow | `hw-tab-bar`, `hw-tabs-overflow` (`details`), `hw-tab-overflow-trigger` (`summary`), `hw-tab-overflow-menu`, `hw-tab-overflow-item`; controller-owned `data-hw-overflow-hidden`; [source and keyboard notes](../../docs/nic-tabs.md) |
| Content navigation | `hw-content-nav`, `hw-content-nav-heading`, `hw-content-nav-list`, `hw-content-nav-sublist`, `hw-content-nav-link`, `hw-content-nav-marker`, `hw-content-nav-label`; `aria-current="location"`; optional `data-sticky="true"`, `--hw-content-nav-top`, `--hw-content-nav-bottom-reserve`, `--hw-content-nav-indent` |
| Dialog | `hw-dialog` on native `dialog`; `hw-dialog-header`, `hw-dialog-body`, `hw-dialog-footer` |
| Combobox | `hw-combobox`, `hw-input`, `hw-listbox`, `hw-option`; `data-active` for keyboard focus, `aria-selected` for committed selection; `--hw-listbox-max-block-size` sets the height of the open list (default `18rem`), and an option row is `--hw-control-height` tall, padding included, unless its label wraps |
| Surfaces | `hw-card`, `hw-card-header`, `hw-card-body`, `hw-card-footer` |
| Feedback | `hw-badge` and `hw-alert`; `data-tone="neutral|success|warning|danger|info"` (neutral is badge default); badges support `data-variant="soft|outline|dot"` and `hw-badges` wrapping groups; [source notes](../../docs/nic-badges.md) |
| Error summary | `hw-error-summary`, with `hw-error-summary-title` on its heading and `hw-error-summary-list` on its list of links |
| Data | `hw-table-wrap`, `hw-table`, `hw-pagination`, `hw-breadcrumb`; native table semantics, `aria-current="page"`; `data-numeric` on numeric cells; `data-selected` on the `tr` of a selected row |
| Pagination | `hw-pagination-item`, `hw-pagination-arrow`, `hw-pagination-gap` (`details`), `hw-pagination-gap-trigger` (`summary`), `hw-pagination-menu`, `hw-pagination-jump`; [source and keyboard notes](../../docs/nic-pagination.md) |
| Rating | `hw-rating` for native integer radios; `hw-rating-display`, `hw-rating-stars`, `hw-rating-star`, `hw-rating-fill`, `hw-rating-score` for non-interactive fractional scores; [source and accessibility notes](../../docs/nic-rating.md) |
| Disclosure | `hw-accordion`; `hw-accordion-item` on `details`; `hw-accordion-trigger` on `summary`; optional `hw-accordion-content` |
| Popover and menu | `hw-popover`, `hw-popover-panel`, `hw-menu`, `hw-menu-content`, `hw-menu-item`; `data-align="start|end"` on the root; an open panel is moved by the controller-owned `--hw-panel-shift` to stay inside the viewport |
| Status | `hw-progress`, `hw-skeleton`, `hw-spinner`, `hw-avatar`, `hw-divider` |
| Mark on a corner | `hw-indicator-mark`; `data-dot`; `data-tone="danger|primary|neutral|info|success|warning"`; [shared rules](#rules-that-components-share) |
| Colored surface | `data-on-color="true|false"` on the surface; what stands on it reads `--hw-on-color`, `--hw-on-color-hover` and `--hw-on-color-pressed`; [shared rules](#rules-that-components-share) |
| Avatar options | `hw-avatar`; `data-size="40|64|80|120|sm|md|lg|xl"`, `data-variant="circle|square"`; [geometry and theme notes](../../docs/nic-avatars.md) |
| Filter panel | `hw-filter-panel` on the `form`, with `data-open="true|false"`, the state of the content below 48rem |
| Filter panel parts | `hw-filter-panel-toggle`, `hw-filter-panel-count`, `hw-filter-panel-content`, `hw-filter-panel-actions`; `hw-filter-group` on `details`, `hw-filter-group-summary`, `hw-filter-group-content`; `hw-applied-filters` around the list of chips |
| Results view | `hw-results` on the `section`, with `data-status="ready|loading|empty|error"` |
| Results view parts | `hw-results-header`, `hw-results-title`, `hw-results-status`, `hw-results-controls`, `hw-results-control`, `hw-results-content`, `hw-results-pagination` |
| Workflow | `hw-toolbar`, `hw-chip`, `hw-empty`, `hw-stepper`, `hw-step`, `hw-timeline`, `hw-upload`, `hw-tooltip` |
| Step progress | `hw-stepper-responsive` with `data-display="responsive|radial|list"` and `data-tone="primary|neutral"` |
| Step progress parts | `hw-stepper-mobile`, `hw-stepper-ring` (`--hw-step-progress` sets its fill), `hw-stepper-summary` |
| Layout | `hw-stack`, `hw-cluster`, `hw-container`, `hw-sr-only` |
| Code | `hw-code-block` (`figure`; `data-wrap="true"` wraps lines), `hw-code-block-header`, `hw-code-block-title`, `hw-code-block-actions`, `hw-code-block-content` (`pre`), `hw-code`, `hw-kbd`; syntax roles `hw-code-token-comment`, `-punctuation`, `-keyword`, `-property`, `-string`, `-constant`, `-attribute`, `-tag`, `-type`, `-function`; [contract and accessibility notes](../../docs/code-and-prose.md) |
| Prose | `hw-prose` on a container styles class-less content inside it and leaves classed elements and their contents alone; [mapping and limits](../../docs/code-and-prose.md#prose) |
| Text tone | `hw-type` with `data-tone="muted|subtle"` |
| Sliders | `hw-slider`, `hw-range-slider`; optional value text in `output.hw-slider-value` and `output.hw-range-slider-value` |
| Tree view | `hw-tree-view`, `hw-tree-item`, `hw-tree-toggle` (a `button`, 1.75rem target). The tree is one flat list in every adapter: each `li[role=treeitem]` holds its toggle and its label only, carries `aria-level` and `--hw-tree-depth` (the level minus one) and is indented by `--hw-tree-indent` per level; a tree item never contains its child items, and there is no `[role=group]` rule |
| File dropzone | `hw-file-dropzone`; `data-state="dragging|error"`; `data-hw-readonly="true"` on the root of a read-only zone, whose file input stays enabled with `aria-disabled="true"` |
| Notifications | `hw-notification-list`; items carry `data-state="read|unread"` |
| Alert dismiss | `hw-alert-dismiss` on the optional dismiss button, a direct child of `hw-alert` |
| Portal header actions | `hw-portal-header-actions` in every adapter; shrinks and wraps its controls. The earlier `hw-portal-actions` is still styled for one release |

Defaults are primary/medium buttons, comfortable density, light mode, and the
DGA reference theme. Select `data-hw-theme="hawiyah"` for the original palette. Use
`data-hw-density="compact"` to reduce control and table spacing, and `data-hw-density="auto"`
to have the [sizes for phones](#sizes-for-phones) on a phone. Compact and small controls may
require additional hit-area spacing for touch-heavy applications. Step states (`data-state`) are `complete`, `current`,
`upcoming` and `error`; the current step should also use `aria-current="step"`. Steps include a
CSS counter circle, so their content should contain the label without another
visible number. Timelines style direct list items. Upload supports
`data-state="dragging|error"`; drop behavior belongs to application code.
The heading of a component has one look at all six levels, so choose `h1` to `h6` from
the outline of the page.

`hw-stack` and `hw-cluster` accept the scoped `--hw-gap` property. This is a
layout customization hook, not a global design token. Components otherwise use
the semantic `--hw-*` variables documented by `@hawiyah/tokens`.

## Semantics and behavior

Use genuine disabled controls where possible. An `aria-disabled` attribute changes
presentation and communicates state but does not suppress click behavior by itself.
A button with `aria-disabled="true"` stays in the tab order and keeps a focus
indicator; the previous and next arrows of Carousel and Pagination use it at a
bound, so that focus is not lost, and show their focus ring at full opacity.
Regions that an adapter always renders (`hw-dialog-footer`, `hw-stat-trend`,
`hw-empty-icon`, the footer of `hw-service-details`) take no space while empty.
Angular wrapper elements (`hw-text-field`, `hw-table`, `hw-popover` and the
others) get their box from zero-specificity rules in `layout.css`, which a
class or a rule of the application overrides and which leave `hidden` alone.
Keep inactive panels and closed tooltips/listboxes `hidden`; component display
rules preserve that attribute. The stylesheet does not assign roles, manage focus,
trap dialogs, announce errors, or implement keyboard navigation. Use native HTML
and Hawiyah adapters for those responsibilities.

Native `select`, `checkbox`, and `radio` preserve platform behavior. Labels and
messages must be associated in markup. Native progress needs a label; a
`progress` without a value shows a segment moving along the inline axis (static
stripes under reduced motion), and forced colours draw the value in `Highlight`.
In dark mode, progress and meter tracks and skeletons use a step lighter than the
surface, because the DGA dark palette gives surface and surface-muted one value. Loading
spinners and skeletons need suitable surrounding loading announcements. A tooltip
must supplement an accessible control name. Its wrapper uses `data-hw="tooltip"`
and must have room for the positioned tooltip; adapters do not promise collision
avoidance. Make horizontally overflowing table wrappers keyboard focusable with an
accessible label when scrolling is needed.

All layout uses logical inline/block properties. Focus rings remain visible in
both directions. Reduced-motion preferences remove animation and transitions;
forced-colors mode preserves visible controls and selection boundaries. The
package styles target WCAG-oriented use, but CSS alone cannot certify an application.

New visual recipes should use existing semantic tokens, retain native semantics,
respect hidden/disabled/invalid states, and be checked in Arabic/English,
RTL/LTR, light/dark, both densities, keyboard and forced-colors modes. The reset
stays a separate opt-in entry point.

### States of the controls

A state looks the same in every control, in both modes and in the three themes:

| State | Look | Set by |
| --- | --- | --- |
| Under the pointer | A row, a day or a button without a fill gets `--hw-color-surface-hover`, and a soft or selected one `--hw-color-primary-subtle-hover`. A filled button takes the next step of its color, a text field changes its edge, and a checkbox or a radio button shows a round halo. | `:hover` |
| Focused | A ring of `--hw-focus-width` (2px) that stands `--hw-focus-offset` (2px) away from the control. Where controls are joined, as in a toggle group, it lies inside the edge. A text field that can be edited shows a line at its bottom edge instead in the DGA theme. | `:focus-visible` |
| Unavailable | Text in `--hw-color-on-disabled`, the label of a choice too, and an edge in `--hw-color-border`. No opacity, and no box around a variant that has none, such as `ghost`. | `disabled`; `aria-disabled="true"` on a button |
| Read-only | Text at full strength, the edge of an active field and a fill in `--hw-color-surface-hover`. Nothing answers the pointer. | `readonly` on a field or a choice, `aria-disabled="true"` on a file input, `aria-readonly="true"` on a slider or a calendar grid, `data-hw-readonly="true"` on a toggle group, a rating, a multi-select or a drop zone |
| Invalid | An edge in `--hw-color-danger`, which is dashed in forced colors. | `aria-invalid="true"` on the control, or on the `fieldset` of a group |
| Busy | The colors of the button at rest and a turning ring, which stands still and fades under reduced motion. The ring takes the place of the first icon, so nothing moves; without an icon it follows the text. | `aria-busy="true"` on a button |

A control in a `fieldset` has no frame of the browser, and its `legend` stands above
the controls as the label of a field does. An autofilled field keeps the fill, the text
color and the line of the library. An attached button group without `data-orientation`
stands as one column below 36rem when a button in it has text;
`data-orientation="horizontal"` keeps the row.

### Rules that components share

**A mark on a corner.** `.hw-indicator-mark` puts a count, or with `data-dot` a dot, on the
upper end corner of its parent, which keeps its size. It is red; `data-tone` takes `neutral`,
`primary`, `info`, `success` or `warning`. In a browser without `:has()`, such as Firefox 120, it
stands on the corner of a button, and beside the icon in every other parent. The words belong to
the name of the control:

```html
<button class="hw-button hw-icon-button" type="button" aria-label="Messages, 3 unread">
  <span class="hw-icon" data-icon="message-01" aria-hidden="true"></span>
  <span class="hw-indicator-mark" aria-hidden="true">3</span>
</button>
```

**A colored surface.** `data-on-color="true"` on a hero or a bar in the brand color gives what
stands on it three values: `--hw-on-color` for text, icons and focus rings,
`--hw-on-color-hover` and `--hw-on-color-pressed` for the fill under the pointer. They are not
set anywhere else, so a rule names its usual color as the fallback:

```css
.site-bar { background: var(--hw-color-primary); color: var(--hw-color-on-primary); }
.site-bar-action { color: var(--hw-on-color, var(--hw-color-link)); }
.site-bar-action:hover { background: var(--hw-on-color-hover, var(--hw-color-surface-hover)); }
```

The tints are black, because white text on the brand green falls below 4.5:1 under a white
one. A dark neutral surface has the opposite need and sets the three from its own text color:

```css
.site-notice {
  background: var(--hw-color-inverse);
  color: var(--hw-color-on-inverse);
  --hw-on-color: var(--hw-color-on-inverse);
  --hw-on-color-hover: color-mix(in srgb, var(--hw-on-color) 20%, transparent);
  --hw-on-color-pressed: color-mix(in srgb, var(--hw-on-color) 30%, transparent);
}
```

The portal footer does this by itself. A light card on a colored surface takes the values
back with `data-on-color="false"`; dialogs, menus, lists and tooltips that open there do so
without it.

**What stays at the edges of the window.** A sticky header, a bar at the bottom, the question
about cookies and a floating button write their sizes to `html`: `--hw-sticky-offset`,
`--hw-floating-offset`, `--hw-cookie-consent-size` and `--hw-floating-block-size`. The heading
that a link leads to and the control that receives the focus then stop beside them, not under
them (`scroll-padding`). Each is 0 until something writes it. A field and a group stop
`--hw-space-2` further, and a control with room for the label above it (`scroll-margin`).

**A page on paper.** `styles.css` ends with the rules for print. They leave out navigation, site
verification, notices, open menus and buttons, print closed questions, slides and scrolling
tables in full, take the light colors in dark mode and put no fill behind text. An open dialog
prints alone. `data-hw-print` on any element decides otherwise: `hide` leaves it out, `only` is
for paper alone, and `show` prints a part that is left out:

```html
<p data-hw-print="only">The current version is on www.example.gov.sa.</p>
```

A color that the application sets itself stays as it is on paper, so the dark value of a brand
belongs in `light-dark()`, which is light there, or in `@media screen`.

**Light, dark, or as the device says.** `data-hw-mode` on `html`, or on a part of the page, is
`light` (the default), `dark` or `system`, which has the colors that the device asks for and
follows it while the page is open. Write a color of your own once for all three, as
`light-dark(<light>, <dark>)`. What is no color, such as the filter of a logo, needs two rules:

```css
@media screen {
  [data-hw-mode='dark'] .agency-logo { filter: brightness(0) invert(1); }
}
@media screen and (prefers-color-scheme: dark) {
  [data-hw-mode='system'] .agency-logo { filter: brightness(0) invert(1); }
}
```

**The page behind a modal dialog.** `data-hw-scroll-locked` on `html` keeps it still on the
screen and leaves it whole on paper; the value `gutter` keeps the place of a scroll bar that
takes space.

## Opt-in fonts

`fonts.css` loads IBM Plex Sans Arabic (400, 500, 600, 700) and IBM Plex Mono
(400), the families the tokens name. It is never part of `styles.css`:

```ts
import '@hawiyah/styles/fonts.css';
```

```html
<link rel="stylesheet" href="/vendor/hawiyah/fonts.css">
```

The files are IBM's published files, unchanged, under the SIL Open Font License
1.1; the licence text and a provenance record with file hashes ship in
`dist/assets/fonts`. The file also gives Arabic text inside code a joined Arabic
face without making Latin code proportional. Details, sizes and open items:
[docs/fonts.md](../../docs/fonts.md).

## Self-contained branding assets

The package also exports the Arabic-only outlined logo and transparent loaders:

```ts
import wordmark from '@hawiyah/styles/assets/hawiyah-wordmark.svg';
import loader from '@hawiyah/styles/assets/hawiyah-loader.gif';
import whiteLoader from '@hawiyah/styles/assets/hawiyah-loader-white.gif';
```

Asset imports depend on the application's bundler; vanilla projects can copy the
files into their public directory. Use the static SVG in a `<picture>` source
with `media="(prefers-reduced-motion: reduce)"`, give the decorative image empty
alt text, and provide separate localized `role="status"` loading text. 256px GIF
variants use `hawiyah-loader-256.gif` and `hawiyah-loader-white-256.gif`. Font outlines
are embedded in the SVG; Aref Ruqaa is not a runtime dependency or a font request.

## Curated interface icons

The shared stylesheet includes 62 self-hosted Hugeicons Stroke Rounded icons.
React and Vue render one with `Icon`, Angular with `hw-icon`; the type `IconName`
of `@hawiyah/core` lists the names. The markup is the same everywhere, and HTML
writes it by hand:

```html
<button type="button" class="hw-button hw-icon-button" data-variant="ghost" aria-label="بحث">
  <span class="hw-icon" data-icon="search-01" aria-hidden="true"></span>
</button>
<a href="/next">
  التالي
  <span class="hw-icon" data-icon="arrow-right-01"
        data-directional="true" aria-hidden="true"></span>
</a>
```

Available `data-icon` names, each an unchanged file from the pinned upstream
commit recorded with its SHA-256 in `assets/icons/provenance.json`:

| Group | Names |
| --- | --- |
| Navigation and arrows | `arrow-left-01`, `arrow-right-01`, `arrow-left-02`, `arrow-right-02`, `arrow-up-01`, `arrow-up-02`, `arrow-down-01`, `arrow-down-02`, `arrow-up-right-01`, `arrow-data-transfer-vertical`, `home-01`, `menu-01`, `grid-view`, `layers-01` |
| Actions | `search-01`, `filter-horizontal`, `sorting-05`, `add-01`, `minus-sign`, `cancel-01`, `tick-02`, `copy-01`, `download-01`, `upload-01`, `reload`, `play`, `link-04`, `link-square-02` (external link) |
| Status | `checkmark-circle-02`, `information-circle`, `alert-02`, `exclamation-mark`, `cancel-circle`, `minus-sign-circle`, `star`, `thumbs-up`, `thumbs-down` |
| Forms and security | `calendar-03`, `clock-01`, `view`, `view-off-slash`, `lock-password`, `shield-01`, `certificate-01` |
| Content and files | `file-01`, `folder-01`, `book-open-01`, `code`, `source-code`, `message-01`, `paint-board`, `sparkles` |
| Places and organisations | `building-03`, `briefcase-01`, `location-01`, `globe-02` |
| Display preferences | `sun-03`, `moon-02`, `translate`, `left-to-right-list-bullet`, `right-to-left-list-bullet` |
| Brand | `github` |

`saudi-riyal` is the sign of the currency. It comes with `riyal.css`, not from Hugeicons, and
is used in the same way.

An icon mirrors in right-to-left only with `data-directional="true"`. The components
write it for `arrow-left-01`, `arrow-right-01`, `arrow-left-02`, `arrow-right-02` and
`arrow-up-right-01` (their `directionalOptIn` in the provenance file). The two
text-direction icons, `play` and the brand mark keep their physical orientation.

A name without artwork draws nothing; in development React, Vue and Angular say so in the console.

An icon of the application is a CSS rule that sets `--hw-icon-image`. Any single-colour
SVG or PNG with a transparent ground serves; the mask draws it in the colour of the text:

```css
.hw-icon[data-icon='stamp'] { --hw-icon-image: url('/icons/stamp.svg'); }
```

Write the address from the root of the site, as here. The browser looks for a relative one
beside the stylesheet of Hawiyah, where the mask stands; it is right only when a bundler
rewrites it.

An own arrow that means forward or back takes `data-directional="true"` too.

The CSS alpha mask uses `currentColor` and defaults to
`1.5rem` (24px at the usual root size). Set the scoped `--hw-icon-size` variable
to change rendered size; icon size does not establish an accessible touch target.
An icon beside the text of a button is 20px, and 16px in a small button.
Provide a visible label or an accessible name on the containing control; these
decorative spans must remain `aria-hidden="true"`.

Icon buttons center 20px artwork (16px for small) in DGA themes, including SVGs
inside framework wrappers. Target dimensions follow the selected density;
`--hw-icon-size` still overrides the artwork. Use `data-shape="circle"` for a round
action. Background icons are noninteractive decoration: `.hw-icon-background`
uses 48px circles; `data-size="xs"` uses 30px and `xl` remains 48px as in the source.
Set `data-size="sm|md|lg|xl|2xl"` on `.hw-icon` for 14/20/24/30/48px artwork. Above
24px the Platforms Code asks for the Featured icon, so the components offer the first
three sizes.
Keep the wrapper hidden for decoration or give it meaningful image semantics.

Use `data-directional="true"` for semantic forward/back navigation, not for a
physical direction, and never for logos, flags, text alignment or media controls.
Forced-colors mode retains a system-colored mask.

SVG files are unchanged from a pinned commit of the official MIT-licensed
[Hugeicons repository](https://github.com/hugeicons/hugeicons). The original ten names map to
the supplied DGA Figma Stroke components; these are **not direct Figma exports**.
Additional icons do not imply new Figma geometry comparisons; per-icon evidence
is recorded in provenance. Mapping does not assert pixel parity. The package includes the full MIT
notice and per-icon hashes/node IDs in `assets/icons/LICENSE` and
`assets/icons/provenance.json`. The guide also ships these notices. Solid, custom,
and brand assets from the supplied Figma catalog are not part of this subset.

Direct asset imports are available through the existing asset export:

```ts
import searchIcon from '@hawiyah/styles/assets/icons/search-01.svg';
```

## DGA reference compositions

The stylesheet includes the mapped DGA profile, input state transitions and portal
compositions. `hw-service-container` provides the 1280px content region;
`hw-service-layout` composes `hw-service-main` and `hw-service-aside` with a 32px gap.
`hw-form-layout` supports a desktop progress column and a single-column mobile
flow. `hw-stepper-responsive` groups the desktop list with a mobile summary;
`hw-stepper-ring` uses `--hw-step-progress` for its decorative progress ring.
Provide an accessible current/total label alongside that ring:
`hw-stepper-summary` holds the place in the sequence (`hw-stepper-position`), the
current step in a `strong` element and the next step (`hw-stepper-next`).

Keep source order meaningful: progress summary, form, then contextual guidance.
Portal headers/footers retain their public `hw-portal-*` classes. The adapters
provide responsive disclosure behavior; vanilla uses `createPortalHeader` or
`enhance`. Template content, validation and integrations remain application responsibilities.
The Figma-derived examples are available in the guide's template gallery.

### Content policy

A content security policy needs no exception for the stylesheet: it is a file, its icons
and fonts are files beside it, and it holds no address with data in it. What a component
hands to it on the server stands in a `style` attribute, as custom properties only:

| Component | Custom properties |
| --- | --- |
| Layout components, AppShell and PageHeader | `--hw-layout-*` |
| Carousel | `--hw-carousel-index` |
| RatingDisplay | `--hw-rating-fill` |
| StepProgress | `--hw-step-progress` |
| TreeView | `--hw-tree-depth` |

The smallest header is `default-src 'self'; style-src 'self'; style-src-attr
'unsafe-inline'`. A site that refuses attributes as well sets the layout values in its own
stylesheet, on a class of its own: `.request-cards { --hw-layout-columns: 3; }`.

### Sizes for phones

With `data-hw-density="auto"` the browser chooses the sizes: those of `comfortable`, and those
of `mobile` for a finger (`pointer: coarse`) or in a window below 640 px. A new application
puts it on its root element:

```html
<html lang="ar" dir="rtl" data-hw-density="auto">
```

- It needs no script. The page of a server has the right sizes at its first paint, and they
  change when the window does or when a tablet gets a mouse.
- A part of the page with a density of its own keeps that one on every screen, for example a
  table inside `data-hw-density="compact"`.
- On a phone the text of every field also has at least 16 px
  (`--hw-control-field-min-font-size`), because Safari on iOS enlarges the page when the
  reader enters a field with a smaller one. The other densities keep the text of the fields.
- `createThemeVariables` has no `auto` and throws for it: one object cannot hold the sizes of
  two screens.

`data-hw-density="mobile"` sets the sizes for phones on every screen, for an application or a
subtree, and so does `{ density: 'mobile' }` of `createThemeVariables`. At a 16 px root size,
small/default/large buttons are 32/40/44 px. Single-line `.hw-input` and
`.hw-select` controls have a 44 px minimum across size variants, using the
additive `--hw-control-field-min-height` token. Existing control-height overrides
still apply when larger. Textareas remain multiline and grow independently.
Comfortable/compact scopes reset the field minimum, including inside mobile.
All four adapters share these sizes. Hawiyah/custom palettes, corners and dark mode remain
application choices; this does not establish source mobile dark-mode parity.

Source: supplied Mobile Components input set `3149:54894`, body `11167:15771`
(320 × 44, radius 4); button nodes `407:510377`, `407:510548`, `407:510617`
(large/medium/small: 44/40/32). These are decoded dimensions. A single source
input size informs a shared minimum, not a claim that every Hawiyah variant is an
exact source component. The source small button is not a blanket 44 px touch
target; applications must still evaluate target spacing and interaction needs.

### Component motion

DGA/custom switches use `--hw-duration-switch: 200ms` and ease-in-out for both
track (`--hw-ease-switch-track`) and thumb (`--hw-ease-switch`). Spinners use
`--hw-duration-spinner: 1000ms` for a linear full rotation. Hawiyah keeps its original
180 ms switch and 700 ms spinner defaults. Override these roles independently
of generic durations. Reduced-motion preferences stop button/switch/field
transitions while preserving state and focus behavior.
The reference JSON records source nodes and the four-segment spinner mapping;
these values do not establish universal DGA motion or visual parity.

Every ring that says "busy", such as the spinner and the ring of a busy button, moves by one
property, `--hw-animation-busy`. It turns with `--hw-duration-spinner`; under reduced motion
the ring stands still and fades between full and 45% opacity over two seconds, so that it
does not look like a drawing. Skeletons and a progress bar without a value do not move then.
`--hw-animation-busy: none` stops the rings inside the element it is set on. For the whole
page, name the parts with a theme of their own as well:

```css
:root, [data-hw-theme] { --hw-animation-busy: none; }
```

Set `--hw-duration-spinner` on the root or on an element with `data-hw-theme`, where the
motion is put together. A motion of your own belongs into
`@media (prefers-reduced-motion: no-preference)`.

The NIC accordion profile uses 150 ms hover/focus color transitions and the
separate `--hw-duration-accordion-indicator: 200ms` chevron role. Disclosure
height retains `--hw-duration-accordion: 300ms`. Original Hawiyah remains immediate.
`--hw-color-accordion-border` and `--hw-color-accordion-focus` support scoped
color overrides; source geometry and accessibility adaptations are documented
in `docs/nic-accordion.md`.


### Table profile

`.hw-table` inside `.hw-table-wrap` uses NIC-informed 48px minimum cells,
8px/16px padding and an 8px outer radius in the DGA/custom profile.
`data-variant="striped|bordered"` and `data-size="sm|lg"` remain explicit
Hawiyah extensions. Use `.hw-table-heading` only for the optional 12px/18px
medium-weight heading composition. `--hw-color-table-row-hover` and
`--hw-color-table-row-hover-odd` are themeable semantic colors. Native table
markup needs captions, scoped headers and a named focusable overflow wrapper;
CSS does not add these semantics or selection behavior; it styles a row that
carries `data-selected` (present, or `true`), in forced colors too. See
[table evidence](../../docs/nic-tables.md).

For vanilla sorting, place `<span class="hw-table-sort-icon" aria-hidden="true"></span>`
inside the header button. Its decorative indicator follows `aria-sort` on the
native `th`; the controller supplies that semantic state.

The DGA Select indicator follows focus and writing direction. Multiple selects,
visible-row listboxes and forced colors use the native indicator treatment.
Scale field descriptions with `--hw-profile-helper-size` and
`--hw-profile-error-size`. The light and dark palettes expose
`--hw-color-field-helper` and `--hw-color-field-error-text`.

Use `hw-type` and a `data-scale` value to choose the NIC display, heading or body metrics independently of the heading level. Use `hw-line-clamp` with `data-lines` for a visual excerpt. When people need the full text, provide a visible way to expand or open it. `hw-divider` supports neutral, primary, gold and tertiary tones with `data-tone`. Use `aria-orientation="vertical"` in inline layouts. See the [foundations measurements](../../docs/nic-foundations.md).
## HTML reading direction

Set `dir="rtl"` or `dir="ltr"` on the document or on the nearest section that changes direction. The carousel track, directional arrows, calendar controls, select indicator, overflow markers and notification entry follow that boundary. A nested override takes effect even when the language stays the same. Physical arrow icons mirror only when explicitly marked directional.

For `dir="auto"`, Hawiyah uses a CSS `@scope` root with the native `:dir(rtl)` selector. This preserves the browser’s first-strong-character decision when the guide or a consumer minifies CSS. Engines without CSS scope still apply explicit direction boundaries. Decorative geometry at an automatic boundary falls back to LTR in those engines. Set an explicit direction when the host already knows the reading order.

The production direction regression loads the minified package stylesheet used by the guide editor. It checks carousel alignment, directional icon mirroring, select indicator placement and an overflow popup at 320px and desktop width.
