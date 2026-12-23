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

Rules of an application may select the classes and attributes of these tables and set
their custom properties. What stands here stays until the next major version; a part that
gets another name carries both until then. A class, an attribute or a property that is not
here is private, also when it begins with `hw-`, and so is every property that begins with
`--_hw-`.

Use a class for a width, a position or a print rule on your pages:

```css
.request-page .hw-content-nav { inline-size: 16rem; }
@media print { .request-page .hw-pagination { display: none; } }
```

Do not use it for other colors, corners or sizes: they come from the tokens of a theme, so
that they fit every component, both modes and each density. A class of your own goes on the
component, as `className` in React and as `class` in Vue and Angular.

`@hawiyah/styles/parts.json` holds the same for tests and editors: for each component its
`parts`, with the element, one sentence and the version that brought each of them, and its
`properties`. The element is the one that a component renders; a class for layout, such as
`hw-stack`, works on other elements too.

The first table holds what the components render. The values of an attribute are all that a
component writes; one marked "your own" is written by the application alone.

<!-- parts: components -->
| Component | Classes and attributes |
| --- | --- |
| Accordion | `hw-accordion`; `hw-accordion-item`; `hw-accordion-trigger` with `aria-expanded="true\|false"`; `hw-accordion-content` |
| Alert | `hw-alert` with `data-tone="neutral\|info\|success\|warning\|danger"`, `data-variant="default\|outline\|minimal"`; `hw-alert-content`; `hw-alert-dismiss` |
| App shell | `hw-app-shell` with `data-side="start\|end"`; `hw-app-shell-header`; `hw-app-shell-sidebar`; `hw-app-shell-main`; `hw-app-shell-footer` |
| Applied filters | `hw-applied-filters` |
| Aspect ratio | `hw-aspect-ratio` with `data-fit="cover\|contain"` |
| Avatar | `hw-avatar` with `data-size="sm\|md\|lg\|xl\|40\|64\|80\|120"`, `data-variant="circle\|square"` |
| Avatar group | `hw-avatar-group` |
| Badge | `hw-badge` with `data-tone="neutral\|info\|success\|warning\|danger"`, `data-variant="soft\|outline\|dot"` |
| Breadcrumb | `hw-breadcrumb`. The last entry carries `aria-current="page"`. |
| Button | `hw-button` with `data-variant="primary\|default\|secondary\|outline\|outline-white\|light\|danger\|ghost\|soft\|link"`, `data-size="sm\|md\|lg"`, `data-icon-only`, `aria-busy="true"`, `aria-disabled="true"`, `aria-pressed="true\|false"`, `aria-expanded="true\|false"`, `aria-current="page"` |
| Button group | `hw-button-group` with `data-orientation="horizontal\|vertical"`, `data-variant="default\|attached"` |
| Calendar | `hw-calendar` with `data-calendar="gregory\|islamic-umalqura"`, `data-months="1\|2"`; `hw-calendar-months`; `hw-calendar-month`; `hw-calendar-header`; `hw-calendar-prev` with `aria-disabled="true"`; `hw-calendar-heading`; `hw-calendar-month-select`; `hw-calendar-year-select`; `hw-calendar-info`; `hw-calendar-info-icon`; `hw-calendar-next` with `aria-disabled="true"`; `hw-calendar-grid` with `aria-busy="true"`; `hw-calendar-day` with `data-date`, `data-outside="true"`, `data-content="true"`, `aria-current="date"`, `aria-disabled="true"`; `hw-calendar-day-number`; `hw-calendar-day-content`; `hw-calendar-message`; `hw-calendar-footer`. The cell of a day carries `aria-selected`. The application may put its own content into `hw-calendar-day-content` and `hw-calendar-footer`. |
| Card | `hw-card` with `data-variant="default\|flat\|elevated\|outlined\|ghost"`, `data-disabled="true"`, `aria-disabled="true"`; `hw-card-header`; `hw-card-body`; `hw-card-footer`; `hw-card-action` with `aria-disabled="true"` |
| Carousel | `hw-carousel`; `hw-carousel-viewport`; `hw-carousel-slides`; `hw-carousel-track`; `hw-carousel-slide`; `hw-carousel-empty`; `hw-carousel-controls`; `hw-carousel-pagination`; `hw-carousel-dot` with `aria-current="true"`; `hw-carousel-arrows`; `hw-carousel-arrow` with `aria-disabled="true"`; `hw-carousel-status` |
| Center | `hw-center` |
| Checkbox | `hw-checkbox` with `aria-invalid="true"`, `aria-disabled="true"` |
| Checkbox group | `hw-checkbox-group` with `data-orientation="vertical\|horizontal"`, `aria-invalid="true"` |
| Chip | `hw-chip` with `data-tone="neutral\|info\|success\|warning\|danger"`, `data-variant="soft\|outline"`, `data-size="sm\|md\|lg"` |
| Choices | `hw-choice`; `hw-choice-list`; `hw-choice-description` |
| Collapsible | `hw-collapsible`; `hw-collapsible-trigger` with `aria-disabled="true"`; `hw-collapsible-content` |
| Columns | `hw-columns` |
| Combobox | `hw-combobox`; `hw-listbox`; `hw-option` with `aria-selected="true\|false"`, `data-active`, `aria-disabled="true"`. An option is `--hw-control-height` tall, unless its label wraps. |
| Confirmation panel | `hw-confirmation` with `data-tone="success\|info\|warning"`; `hw-confirmation-icon`; `hw-confirmation-title`; `hw-confirmation-description`; `hw-confirmation-reference`; `hw-confirmation-reference-value`; `hw-confirmation-content`; `hw-confirmation-actions` |
| Container | `hw-container` with `data-variant="fluid"` |
| Content navigation | `hw-content-nav` with `data-sticky="true"`; `hw-content-nav-heading`; `hw-content-nav-list`; `hw-content-nav-sublist`; `hw-content-nav-link` with `aria-current="location"`, `aria-disabled="true"`; `hw-content-nav-marker`; `hw-content-nav-label` |
| Cookie consent | `hw-cookie-consent` with `data-variant="banner"` |
| Copy button | `hw-copy` with `data-state="idle\|copied\|failed"`; `hw-copy-message` |
| Data table | `hw-data-table` |
| Date fields | `hw-date-fields` with `data-size="sm\|md\|lg"`, `data-variant="outline\|filled"`, `aria-invalid="true"`; `hw-date-fields-inputs`; `hw-date-fields-part` with `data-part="day\|month\|year"`. `data-size` and `data-variant` stand on each `hw-input` too. |
| Date picker | `hw-date-picker` with `data-months="2"`; `hw-date-picker-control`; `hw-date-picker-trigger` with `aria-expanded="true\|false"`; `hw-date-picker-icon`; `hw-date-picker-value`; `hw-calendar-options`; `hw-calendar-system` with `data-calendar="gregory\|islamic-umalqura"`; `hw-calendar-switch` with `data-calendar="gregory\|islamic-umalqura"` |
| Description list | `hw-description-list` with `data-variant="stacked\|horizontal\|compact"` |
| Dialog | `hw-dialog` with your own `data-variant="notification"`, `data-tone="neutral\|info\|success\|warning\|danger"`; `hw-dialog-header`; `hw-dialog-body`; `hw-dialog-footer` |
| Divider | `hw-divider` with `aria-orientation="horizontal\|vertical"`, `data-tone="neutral\|primary\|gold\|tertiary"` |
| Drawer | `hw-drawer` with `data-side="start\|end\|bottom"` |
| Empty state | `hw-empty`; `hw-empty-icon` |
| Error summary | `hw-error-summary`; `hw-error-summary-title`; `hw-error-summary-list` |
| Featured icon | `hw-icon-background` with `data-variant="featured"`, `data-size="xs\|sm\|md\|lg\|xl"`, `data-tone="primary\|neutral\|info\|success\|warning\|danger"`, `data-style="light\|outline\|dark"`, `data-shape="circle\|square"`, your own `data-tone="brand\|error"`. `brand` and `error`, the words of the Platforms Code, mean `primary` and `danger`. |
| Feedback | `hw-feedback` with `data-choice-variant="text\|icon\|icon-text"`; `hw-feedback-actions`; `hw-feedback-icon`; `hw-feedback-label`; `hw-feedback-comment`; `hw-feedback-reasons` |
| Field | `hw-field`; `hw-label`; `hw-required-marker`; `hw-input` with `data-size="sm\|md\|lg"`, `data-variant="outline\|filled"`, `aria-invalid="true"`, `aria-disabled="true"`, `aria-expanded="true\|false"`; `hw-hint`; `hw-error` |
| File dropzone | `hw-file-dropzone` with `data-state="dragging\|error"`, `data-hw-readonly="true"`; `hw-file-dropzone-instruction`. The file input of a read-only area stays enabled and carries `aria-disabled="true"`. |
| File upload | `hw-upload` with your own `data-state="dragging\|error"` |
| File upload list | `hw-file-upload-list`; `hw-upload-list`; `hw-upload-item` with `data-status="selected\|uploading\|complete\|error"`, `data-message="true"`; `hw-upload-name`; `hw-file-size`; `hw-upload-status`; `hw-upload-retry`; `hw-upload-remove` |
| Filter group | `hw-filter-group`; `hw-filter-group-summary`; `hw-filter-group-content` |
| Filter panel | `hw-filter-panel` with `data-open="true\|false"`; `hw-filter-panel-toggle` with `aria-expanded="true\|false"`; `hw-filter-panel-count`; `hw-filter-panel-content`; `hw-filter-panel-actions` |
| Grid | `hw-grid` |
| Icon | `hw-icon` with `data-icon`, `data-size="sm\|md\|lg\|xl\|2xl"`, `data-directional="true"` |
| Icon button | `hw-icon-button` with `data-shape="square\|circle"` |
| Identifier field | `hw-identifier-field` |
| Inline | `hw-inline` |
| Input group | `hw-input-group`; `hw-input-addon` |
| Link | `hw-link` with `data-variant="default\|neutral\|standalone"`, `aria-current="page"`, `aria-disabled="true"` |
| Menu | `hw-menu` with `data-align="start\|end"`; `hw-menu-content`; `hw-menu-item` with `aria-disabled="true"`, your own `data-tone="danger"` |
| Meter | `hw-meter` |
| Mobile top bar | `hw-mobile-top-bar` with `data-variant="main\|internal"`; `hw-mobile-top-bar-leading`; `hw-mobile-top-bar-back`; `hw-mobile-top-bar-copy`; `hw-mobile-top-bar-title`; `hw-mobile-top-bar-subtitle`; `hw-mobile-top-bar-actions` |
| Multi-select | `hw-multi-select` with `aria-invalid="true"`; `hw-multi-select-options`; `hw-multi-select-selected` |
| Navigation drawer | `hw-navigation-drawer`; `hw-navigation-drawer-user`; `hw-navigation-drawer-nav`; `hw-navigation-drawer-group`; `hw-navigation-drawer-row` with `aria-current="page"`, `aria-disabled="true"`; `hw-navigation-drawer-label` |
| Notification list | `hw-notification-list`. Each `li` carries `data-state="read\|unread"`. |
| Number field | `hw-number-field`; `hw-number-field-control`; `hw-number-field-decrement`; `hw-number-field-increment` |
| Page header | `hw-page-header`; `hw-page-header-main`; `hw-page-header-actions` |
| Pagination | `hw-pagination` with `data-disabled="true"`; `hw-pagination-arrow` with `aria-disabled="true"`; `hw-pagination-item` with `aria-current="page"`; `hw-pagination-ellipsis`; `hw-pagination-gap`; `hw-pagination-gap-trigger`; `hw-pagination-menu`; `hw-pagination-jump` |
| Password field | `hw-password-field`; `hw-password-control`; `hw-password-toggle` with `data-toggle-variant="icon\|text"`, `aria-pressed="true\|false"`; `hw-password-icon` |
| Pin input | `hw-pin-input` |
| Popover | `hw-popover` with `data-align="start\|end"`; `hw-popover-panel` |
| Portal footer | `hw-portal-footer`; `hw-portal-footer-main`; `hw-portal-footer-brand`; `hw-portal-footer-brand-marks`; `hw-portal-footer-group`; `hw-portal-footer-links`; `hw-portal-footer-external`; `hw-portal-footer-support`; `hw-portal-footer-support-content`; `hw-portal-footer-extra`; `hw-portal-footer-bottom`; `hw-portal-footer-legal`; `hw-portal-footer-partners` |
| Portal header | `hw-portal-header` with your own `data-variant="sticky"`; `hw-portal-notice`; `hw-portal-brand`; `hw-portal-menu-toggle` with `aria-expanded="true\|false"`; `hw-portal-branch` with `data-current="true"`; `hw-portal-branch-panel`; `hw-portal-branch-overview`; `hw-portal-branch-group`; `hw-portal-header-actions` |
| Portal layout | `hw-portal-layout`; `hw-portal-layout-main` |
| Progress | `hw-progress` with `data-size="sm\|lg"` |
| Radio | `hw-radio` with `aria-invalid="true"` |
| Radio group | `hw-radio-group` with `data-orientation="vertical\|horizontal"`, `aria-invalid="true"` |
| Range calendar | `hw-range-calendar`. It has every part of the calendar. The cell of a day in the range carries `data-range="start\|middle\|end\|single"`, and `data-preview="start\|middle\|end"` while the last day is asked for. |
| Range slider | `hw-range-slider` with `aria-invalid="true"`; `hw-range-slider-value` |
| Rating | `hw-rating` with `data-hw-readonly="true"`, `aria-invalid="true"`; `hw-rating-display`; `hw-rating-stars`; `hw-rating-star`; `hw-rating-fill`; `hw-rating-score` |
| Results view | `hw-results` with `data-status="ready\|loading\|empty\|error"`; `hw-results-header`; `hw-results-title`; `hw-results-status`; `hw-results-controls`; `hw-results-control`; `hw-results-content`; `hw-results-pagination` |
| Search field | `hw-search-field`; `hw-search-control`; `hw-search-clear`; `hw-search-clear-icon`; `hw-search-submit`; `hw-search-submit-icon`; `hw-search-suggestions`; `hw-search-option` with `aria-selected="true\|false"` |
| Secondary navigation | `hw-secondary-nav` with `data-variant="default\|mobile"` |
| Section | `hw-section` with `data-tone="default\|muted\|brand"` |
| Select | `hw-select` with `data-size="sm\|md\|lg"`, `data-variant="outline\|filled"`, `aria-invalid="true"` |
| Service card | `hw-service-card` with `data-variant="featured\|compact"`; `hw-service-card-icon` |
| Service details | `hw-service-details` |
| Shared | `hw-sr-only`. `data-on-color="true\|false"` on a surface sets or takes back the three `--hw-on-color` values. |
| Side navigation | `hw-side-navigation` with `data-sticky="true"` |
| Sidebar | `hw-sidebar` with `data-side="start\|end"`, `data-collapse-at="sm\|md\|lg"` |
| Site verification | `hw-site-verification`; `hw-verification-mark`; `hw-verification-toggle`; `hw-verification-content`; `hw-verification-checks`; `hw-verification-registration`; `hw-verification-actions` |
| Skeleton | `hw-skeleton` with `data-variant="text\|circle"` |
| Skip link | `hw-skip-link` |
| Slider | `hw-slider` with `aria-invalid="true"`; `hw-slider-value` |
| Spacer | `hw-spacer` |
| Spinner | `hw-spinner` with `data-size="sm\|lg"` |
| Stack | `hw-stack` |
| Stat | `hw-stat` with `data-variant="plain"`, `data-tone="neutral\|success\|danger"`; `hw-stat-label`; `hw-stat-value`; `hw-stat-description`; `hw-stat-trend` with `data-tone="neutral\|success\|danger"` |
| Step progress | `hw-stepper-responsive` with `data-display="responsive\|radial\|list"`, `data-tone="primary\|neutral"`; `hw-stepper-mobile`; `hw-stepper-ring`; `hw-stepper-summary`; `hw-stepper-position`; `hw-stepper-next` |
| Stepper | `hw-stepper`; `hw-step` with `data-state="complete\|current\|upcoming\|error"`, `aria-current="step"` |
| Summary card | `hw-summary-card`; `hw-summary-card-header`; `hw-summary-card-title`; `hw-summary-card-actions` |
| Summary list | `hw-summary-list`; `hw-summary-row`; `hw-summary-term`; `hw-summary-value` with `data-missing="true"`; `hw-summary-actions` |
| Switch | `hw-switch` with `aria-invalid="true"`, `aria-disabled="true"` |
| Table | `hw-table-wrap`; `hw-table` with `data-variant="default\|striped\|bordered"`, `data-size="sm\|md\|lg"`. A cell with numbers carries `data-numeric`; the `tr` of a selected row carries `data-selected`. |
| Tabs | `hw-tabs` with your own `data-variant="pills"`; `hw-tab-bar` with `data-orientation="horizontal\|vertical"`; `hw-tab-list` with `aria-orientation="horizontal\|vertical"`; `hw-tab` with `aria-selected="true\|false"`, your own `aria-disabled="true"`; `hw-tab-panel`; `hw-tabs-overflow`; `hw-tab-overflow-trigger` with `data-active="true"`; `hw-tab-overflow-menu`; `hw-tab-overflow-item` with `aria-pressed="true\|false"`. The component writes `data-hw-overflow-hidden` on a tab that stands in the menu. |
| Tag input | `hw-tag-input` |
| Text field | It has the parts of Field; the input is `hw-input`. |
| Text area | `hw-textarea` with `data-size="sm\|md\|lg"`, `data-variant="outline\|filled"`, `aria-invalid="true"` |
| Timeline | `hw-timeline`; `hw-timeline-item` with `data-state="complete\|current\|upcoming"`, `aria-current="step"` |
| Toast region | `hw-toast-region` with `data-position="inline\|top-start\|top-end\|bottom-start\|bottom-end"`, `data-variant="default\|inline\|banner"`; `hw-toast` with `data-tone="neutral\|info\|success\|warning\|danger"`; `hw-toast-icon`; `hw-toast-content`; `hw-toast-dismiss` |
| Toggle group | `hw-toggle-group` with `data-variant="segmented\|outline"`, `data-hw-readonly="true"`, `aria-invalid="true"` |
| Tooltip | `hw-tooltip-anchor`; `hw-tooltip-trigger`; `hw-tooltip` with `data-placement="top\|bottom\|start\|end"`, `data-align="start\|center\|end"` |
| Tree view | `hw-tree-view`; `hw-tree-item` with `aria-expanded="true\|false"`, `aria-selected="true\|false"`, `aria-disabled="true"`; `hw-tree-toggle`. An item carries `aria-level`; the tree is one flat list, and an item never contains its children. |
<!-- /parts: components -->

`hw-sr-only` hides a text from the eye and leaves it to screen readers, on any element. It
needs no component: `<span class="hw-sr-only">Loading requests</span>`.

### Classes for HTML

No component renders these. They are for HTML that an application writes itself, in every
framework.

<!-- parts: recipes -->
| Class | Element | Attributes | What it does |
| --- | --- | --- | --- |
| `hw-app-shell-body` | `div` |  | A box around the side area and the main region that takes no part in the layout. |
| `hw-badges` | `div`, `ul` |  | A row of badges that wraps. |
| `hw-brand-loader` | `div`, `span` |  | The moving wordmark while a page loads, with the status text beside it. |
| `hw-brand-loader-motion` | `img` |  | The moving image; it is hidden under reduced motion. |
| `hw-brand-loader-static` | `img` |  | The still image that stands there under reduced motion. |
| `hw-brand-loader-light` | `picture`, `img`, `span` |  | The artwork for light mode. |
| `hw-brand-loader-dark` | `picture`, `img`, `span` |  | The artwork for dark mode. |
| `hw-card-title` | `h2`, `h3`, `h4`, `h5`, `h6`, `p` |  | The heading of a card outside `hw-card-header`. Markup only, until a component writes it. |
| `hw-card-description` | `p`, `div` |  | The text under the heading. Markup only, until a component writes it. |
| `hw-card-image` | `img` |  | A picture as wide as the card. Markup only, until a component writes it. |
| `hw-code` | `code` |  | Code within a line of text. |
| `hw-kbd` | `kbd` |  | A key of the keyboard. |
| `hw-code-token-comment` | `span` |  | The colour of a comment in highlighted code. |
| `hw-code-token-punctuation` | `span` |  | The colour of punctuation in highlighted code. |
| `hw-code-token-keyword` | `span` |  | The colour of a keyword in highlighted code. |
| `hw-code-token-property` | `span` |  | The colour of a property or a key in highlighted code. |
| `hw-code-token-string` | `span` |  | The colour of a string in highlighted code. |
| `hw-code-token-constant` | `span` |  | The colour of a number or another constant in highlighted code. |
| `hw-code-token-attribute` | `span` |  | The colour of the name of an attribute in highlighted code. |
| `hw-code-token-tag` | `span` |  | The colour of the name of an element in highlighted code. |
| `hw-code-token-type` | `span` |  | The colour of a type in highlighted code. |
| `hw-code-token-function` | `span` |  | The colour of the name of a function in highlighted code. |
| `hw-code-block` | `figure` | `data-wrap="true"` | A longer piece of code with a heading. Markup only, until a component writes it. |
| `hw-code-block-header` | `figcaption`, `div` |  | The row above the code. Markup only, until a component writes it. |
| `hw-code-block-title` | `span`, `p` |  | The name of the file or of the language. Markup only, until a component writes it. |
| `hw-code-block-actions` | `div` |  | The buttons beside the name, such as a copy button. Markup only, until a component writes it. |
| `hw-code-block-content` | `pre` |  | The code itself, which scrolls sideways. Markup only, until a component writes it. |
| `hw-featured-symbol` | `span` |  | A letter or a sign in the place of the icon. |
| `hw-file-dropzone-icon` | `span`, `svg` |  | An icon above the sentence. Markup only, until a component writes it. |
| `hw-form-layout` | `div` |  | A form beside its progress and its help; one column below 60rem. |
| `hw-form-main` | `div`, `form` |  | The form in it. |
| `hw-form-grid` | `div` |  | Fields in two columns; `data-span="full"` on a field takes both. |
| `hw-cluster` | `div`, `ul` |  | Items in a row that wraps, without the options of Inline. |
| `hw-list-ordered` | `ol` |  | A numbered list. Markup only, until a component writes it. |
| `hw-list-icon` | `ul` |  | A list with an icon before each item. Markup only, until a component writes it. |
| `hw-list-custom` | `ul` |  | A list with a mark in the line of the text. Markup only, until a component writes it. |
| `hw-list-marker` | `span` |  | The icon or the mark; an empty one draws a ring. Markup only, until a component writes it. |
| `hw-notification` | `article`, `li` | `data-state="read\|unread"` | One notification outside the list. |
| `hw-page-header-content` | `div` |  | The heading and its text beside the actions, without a way to the page. |
| `hw-pagination-items` | `span`, `div` |  | The place that `createPagination` fills with the pages. |
| `hw-portal-footer-actions` | `div` |  | Buttons in the footer. |
| `hw-portal-footer-wordmark` | `span` |  | The wordmark of Hawiyah in the colour of the footer. |
| `hw-portal-actions` | `div` |  | The earlier name of `hw-portal-header-actions`. |
| `hw-portal-header-inner` | `div` |  | A box around brand, navigation and actions, in the width of the content. |
| `hw-portal-header-main` | `div` |  | The same box over the whole width. |
| `hw-portal-wordmark` | `span` |  | The wordmark of Hawiyah in the colour of the text. |
| `hw-prose` | `article`, `div`, `section` |  | Text without classes, such as Markdown or the output of an editor; what has a class in it keeps its own look. |
| `hw-riyal` | `span` |  | The sign of the riyal in the size and the colour of the text. |
| `hw-search-form` | `form` |  | A search field beside its button. |
| `hw-search-terms` | `div` |  | Frequent searches under the field. |
| `hw-search-term` | `a`, `button` |  | One of them. |
| `hw-search-advanced` | `div` |  | The way to the advanced search. |
| `hw-service-container` | `div` |  | The content of a page in the width of the platform. |
| `hw-service-layout` | `div` |  | The text about a service beside its facts; one column below 60rem. |
| `hw-service-main` | `div` |  | The text. |
| `hw-service-aside` | `aside` |  | The facts and the button that starts the service. |
| `hw-service-metadata` | `dl` |  | The facts as names and values. |
| `hw-indicator-mark` | `span` | `data-dot`, `data-tone="neutral\|primary\|info\|success\|warning\|danger"` | A count, or a dot, on the upper end corner of its parent. |
| `hw-portal-masthead` | `div` | `data-variant="sticky"` | The line and the portal header together, with the same side space. |
| `hw-table-heading` | `span` |  | A smaller heading of a column. |
| `hw-table-sort-icon` | `span` |  | The arrows in the button of a column that sorts; they follow `aria-sort` of the `th`. |
| `hw-toolbar` | `div` |  | A row of controls that wraps; a search in it takes the free width. |
| `hw-type` | any | `data-scale="display-2xl\|display-xl\|display-lg\|display-md\|display-sm\|display-xs\|heading-lg\|heading-md\|heading-sm\|body-xl\|body-lg\|body-md\|body-sm\|body-xs"`, `data-tone="muted\|subtle"` | The size, the weight and the line of a text, whatever its element is. |
| `hw-line-clamp` | any | `data-lines="2\|3\|4\|10"` | The first lines of a longer text; without `data-lines` it is one. |
<!-- /parts: recipes -->

### Custom properties

Set one on the component or around it, unless its line names another place. The default is
the value in the DGA theme.

<!-- parts: properties -->
| Property | Default | What it sets |
| --- | --- | --- |
| `--hw-avatar-size` | `2.5rem` | Width and height. 2.75rem in the theme hawiyah. |
| `--hw-brand-loader-size` | `4rem` | Width and height of the artwork. |
| `--hw-calendar-day-radius` | `var(--hw-radius-full)` | The shape behind a day, set on `hw-calendar`: a circle, or a square with `var(--hw-radius-sm)`. |
| `--hw-carousel-gap` | `1rem` | The space between two slides. |
| `--hw-carousel-index` | `0` | The number of the slide in view, from 0. The component writes it; in HTML without it the first slide stands there. |
| `--hw-listbox-max-block-size` | `18rem` | The height from which the open list scrolls. |
| `--hw-content-nav-top` | `145px` | The distance to the upper edge of the window while it is sticky. |
| `--hw-content-nav-bottom-reserve` | `165px` | The height that stays free under it while it is sticky. |
| `--hw-content-nav-indent` | `16px` | The indent of a section inside a section. |
| `--hw-date-fields-part-size` | `5rem` | The width of day and month. |
| `--hw-date-fields-year-size` | `7rem` | The width of the year. |
| `--hw-profile-helper-size` | `var(--hw-text-xs)` | The text size of the hint. `var(--hw-text-sm)` in the theme hawiyah. |
| `--hw-profile-error-size` | `.75rem` | The text size of the error. `var(--hw-text-sm)` in the theme hawiyah. |
| `--hw-icon-size` | `1.5rem` | Width and height; in a button 1.25rem, in a small one 1rem. |
| `--hw-icon-image` | `linear-gradient(transparent, transparent)` | The picture of an own icon: `url(…)` of a one-colour SVG or PNG. Without one, nothing is drawn. |
| `--hw-gap` | `var(--hw-space-4)` | The space between the items of a layout. `var(--hw-space-3)` in `hw-cluster`. |
| `--hw-layout-gap` | `var(--hw-gap, var(--hw-space-4))` | The same space, written on the element itself; the prop `gap` sets it. |
| `--hw-layout-gap-sm` | `initial` | The same from a window of 40rem. |
| `--hw-layout-gap-md` | `initial` | The same from a window of 48rem. |
| `--hw-layout-gap-lg` | `initial` | The same from a window of 64rem. |
| `--hw-layout-gap-xl` | `initial` | The same from a window of 80rem. |
| `--hw-layout-padding` | `0px` | The space inside the edge. `var(--hw-space-6)` in `hw-section`. |
| `--hw-layout-padding-sm` | `initial` | The same from a window of 40rem. |
| `--hw-layout-padding-md` | `initial` | The same from a window of 48rem. |
| `--hw-layout-padding-lg` | `initial` | The same from a window of 64rem. |
| `--hw-layout-padding-xl` | `initial` | The same from a window of 80rem. |
| `--hw-layout-columns` | `1` | The number of columns of `hw-grid` and `hw-columns`. |
| `--hw-layout-columns-sm` | `initial` | The same from a window of 40rem. |
| `--hw-layout-columns-md` | `initial` | The same from a window of 48rem. |
| `--hw-layout-columns-lg` | `initial` | The same from a window of 64rem. |
| `--hw-layout-columns-xl` | `initial` | The same from a window of 80rem. |
| `--hw-layout-min-item` | `0px` | The least width of an item in a grid. |
| `--hw-layout-align` | `stretch` | The place of the items across the row or the column. `center` in `hw-inline` and `hw-center`. |
| `--hw-layout-justify` | `start` | The place of the items along it. `center` in `hw-center`. |
| `--hw-layout-wrap` | `wrap` | Whether a row wraps: `wrap` or `nowrap`. |
| `--hw-layout-max-width` | `var(--hw-content-max)` | The greatest width of `hw-container`. |
| `--hw-layout-sidebar-width` | `18rem` | The width of the side area of `hw-sidebar` and `hw-app-shell`. |
| `--hw-layout-ratio` | `1.777777778` | The proportion of `hw-aspect-ratio`, width by height. |
| `--hw-list-marker-size` | `16px` | The size of the mark. |
| `--hw-list-marker-line` | `28px` | The height of the line on which an icon stands. |
| `--hw-list-icon-indent` | `30px` | The indent of the text beside an icon. |
| `--hw-list-custom-indent` | `20px` | The indent of a list with marks. |
| `--hw-list-start-margin` | `5px` | The space before a numbered list or a list with icons. |
| `--hw-password-show-icon` | `url('../assets/icons/view.svg')` | The icon while the password is hidden. |
| `--hw-password-hide-icon` | `url('../assets/icons/view-off-slash.svg')` | The icon while it is visible. |
| `--hw-password-icon-size` | `1.25rem` | The size of the icon. |
| `--hw-rating-fill` | `0%` | How much of a star is filled. The component writes it; in HTML it stands in the `style` of the element. |
| `--hw-riyal-input-size` | `1.75rem` | The size of the sign beside an input. |
| `--hw-on-color` | `initial` | Text, icons and focus rings on a coloured surface. |
| `--hw-on-color-hover` | `initial` | The fill under the pointer on such a surface. |
| `--hw-on-color-pressed` | `initial` | The fill while it is pressed. |
| `--hw-sticky-offset` | `0px` | The height of what stays at the top of the window, on `html`. |
| `--hw-floating-offset` | `0px` | The height of what stays at the bottom, on `html`. |
| `--hw-cookie-consent-size` | `0px` | The height of the question about cookies, on `html`. |
| `--hw-floating-block-size` | `0px` | The height of a floating button, on `html`. |
| `--hw-animation-busy` | `hw-spin var(--hw-duration-spinner, 0.7s) linear infinite` | The motion of every ring that says "busy"; `none` stops it. Under reduced motion `hw-pulse 2s ease-in-out infinite`. |
| `--hw-side-navigation-top` | `var(--hw-space-4)` | The distance to the upper edge of the window while it is sticky. |
| `--hw-side-navigation-bottom-reserve` | `var(--hw-space-4)` | The height that stays free under it while it is sticky. |
| `--hw-portal-gutter` | `var(--hw-space-8)` | The space at the sides of `hw-portal-masthead`. `var(--hw-space-4)` below 48rem. |
| `--hw-step-progress` | `25%` | How much of the ring is filled. The component writes it; in HTML it stands in the `style` of the element. |
| `--hw-step-complete-color` | `var(--hw-color-text-muted)` | The text of a step that is done. |
| `--hw-step-complete-weight` | `inherit` | The weight of that text. |
| `--hw-step-complete-background` | `var(--hw-color-primary)` | The fill of its circle. |
| `--hw-step-complete-border` | `var(--hw-color-primary)` | The edge of its circle. |
| `--hw-step-complete-marker-color` | `var(--hw-color-primary-text)` | The mark or the number in its circle. |
| `--hw-step-complete-connector` | `var(--hw-color-border)` | The line to the next step. |
| `--hw-step-current-color` | `var(--hw-color-primary-text)` | The text of the current step. |
| `--hw-step-current-weight` | `var(--hw-weight-semibold)` | The weight of that text. |
| `--hw-step-current-background` | `var(--hw-color-primary)` | The fill of its circle. |
| `--hw-step-current-border` | `var(--hw-color-primary)` | The edge of its circle. |
| `--hw-step-current-marker-color` | `var(--hw-color-on-primary)` | The mark or the number in its circle. |
| `--hw-step-current-connector` | `var(--hw-color-border)` | The line to the next step. |
| `--hw-step-current-ring` | `0 0 0 4px var(--hw-color-primary-subtle)` | The ring around its circle, as a shadow. |
| `--hw-step-upcoming-color` | `var(--hw-color-text-muted)` | The text of a step to come. |
| `--hw-step-upcoming-weight` | `inherit` | The weight of that text. |
| `--hw-step-upcoming-background` | `var(--hw-color-surface)` | The fill of its circle. |
| `--hw-step-upcoming-border` | `var(--hw-color-border-strong)` | The edge of its circle. |
| `--hw-step-upcoming-marker-color` | `var(--hw-color-text-muted)` | The mark or the number in its circle. |
| `--hw-step-upcoming-connector` | `var(--hw-color-border)` | The line to the next step. |
| `--hw-table-cell-padding` | `.5rem 1rem` | The space inside a cell. In the theme hawiyah `var(--hw-density-cell-padding) var(--hw-space-5)`. |
| `--hw-table-cell-height` | `3rem` | The least height of a cell. `auto` in the theme hawiyah. |
| `--hw-toast-header-offset` | `80px` | The distance of a banner to the upper edge of the window. |
| `--hw-tooltip-max-width` | `15rem` | The greatest width. 20rem in the theme hawiyah. |
| `--hw-tooltip-min-width` | `10rem` | The least width. 0px in the theme hawiyah. |
| `--hw-tooltip-padding` | `var(--hw-space-2)` | The space inside the edge. `var(--hw-space-2) var(--hw-space-3)` in the theme hawiyah. |
| `--hw-tooltip-background` | `var(--hw-color-surface)` | The surface. `var(--hw-color-inverse)` in the theme hawiyah. |
| `--hw-tooltip-color` | `var(--hw-color-text-muted)` | The text. `var(--hw-color-on-inverse)` in the theme hawiyah. |
| `--hw-tooltip-shadow` | `0 4px 6px -2px rgb(16 24 40 / .03), 0 12px 16px -4px rgb(16 24 40 / .08)` | The shadow. `var(--hw-shadow-sm)` in the theme hawiyah. |
| `--hw-tree-indent` | `calc(var(--hw-space-2) + 2 * var(--hw-space-3) + 1px)` | The indent of one level, set on `hw-tree-view`. |
| `--hw-tree-depth` | `0` | The level of the item minus one. The component writes it; in HTML it stands in the `style` of the element. |
| `--hw-type-weight` | `var(--hw-weight-regular)` | The weight. Each `data-scale` has its own. |
| `--hw-type-spacing` | `0` | The space under the text. Each `data-scale` has its own. |
<!-- /parts: properties -->

Notes on the sources and the keyboard: [tabs](../../docs/nic-tabs.md),
[pagination](../../docs/nic-pagination.md), [badges](../../docs/nic-badges.md),
[rating](../../docs/nic-rating.md), [avatars](../../docs/nic-avatars.md),
[featured icons](../../docs/dga-featured-icons.md), and
[code and prose](../../docs/code-and-prose.md).

Defaults are primary/medium buttons, comfortable density, light mode, and the
DGA reference theme. Select `data-hw-theme="hawiyah"` for the original palette. Use `data-hw-density="compact"` to reduce control and
table spacing. Compact and small controls may require additional hit-area spacing
for touch-heavy applications. Step states (`data-state`) are `complete`, `current`,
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
others) get their box from zero-specificity rules in `src/components/angular-hosts.css`,
which a class or a rule of the application overrides and which leave `hidden` alone.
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

### Opt-in mobile control sizing

Set `data-hw-density="mobile"` on an application or subtree, or pass
`{ density: 'mobile' }` to `createThemeVariables`. At a 16 px root size,
small/default/large buttons are 32/40/44 px. Single-line `.hw-input` and
`.hw-select` controls have a 44 px minimum across size variants, using the
additive `--hw-control-field-min-height` token. Existing control-height overrides
still apply when larger. Textareas remain multiline and grow independently.
Comfortable/compact scopes reset the field minimum, including inside mobile.
This is an explicit profile shared by all four adapters; viewport width does not
automatically select it. Hawiyah/custom palettes, corners and dark mode remain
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
