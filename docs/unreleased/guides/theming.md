# Themes and typography

The appearance of Hawiyah is chosen with the attributes `data-hw-theme`, `data-hw-mode` and `data-hw-density` on an ancestor, and with semantic custom properties. Fonts are an opt-in file, and the reading direction is a separate choice that does not depend on the language.

## Theme, mode and density

Each attribute applies to the element that carries it and to everything inside it, so an application can set them once on the root or scope them to a region. The three attributes are independent of each other and of `lang` and `dir`.

Table: Attributes that set the appearance

| Attribute | Values | Default when the attribute is absent |
| --- | --- | --- |
| `data-hw-theme` | dga, hawiyah, custom | The DGA reference profile, the same as dga. |
| `data-hw-mode` | light, dark | Light. |
| `data-hw-density` | comfortable, compact, mobile, auto | Comfortable. |

The same values are the types Theme, ColorMode and Density that `@hawiyah/tokens` exports, and the same attributes apply in all four ways of use, because every adapter relies on one stylesheet. A new application writes them on its root element, with the density auto: the controls then have the sizes for phones on a phone, as the section [Density](#density) states.

```html title="index.html"
<html lang="en" dir="ltr" data-hw-theme="dga" data-hw-mode="light" data-hw-density="auto">
  <!-- application -->
</html>
```

The stylesheet does not follow the colour scheme of the system. The application chooses the mode, stores the choice and writes it to the attribute. Nested modes and themes use the CSS function light-dark() and the property color-scheme, which Chrome and Edge 123, Firefox 120, Safari 17.5 and their later versions support. An older browser receives the light palette and explicit dark fallbacks, and does not support every nested combination.

Paper always has the light colours of the theme. [Printing](../guides/printing.md) says what else changes on a printed page.

The default selectors have zero specificity, so a class or an ordinary attribute selector of the application overrides them without !important.

### Example

The example sets the three attributes on an element around a [Card](../components/card.md). The card shows the hawiyah theme (the Signature palette) in dark mode with compact density. The wrapper is the only difference from the same card without attributes.

```html live example=scoped static
<div data-hw-theme="hawiyah" data-hw-mode="dark" data-hw-density="compact">
  <article class="hw-card">
    <header class="hw-card-header"><h3 class="hw-card-title">Service request SR-2041</h3></header>
    <div class="hw-card-body">
      <p class="hw-card-description">Your request for a copy of a document is under review.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-button" href="/requests/sr-2041">View request details</a></footer>
  </article>
</div>
```

```tsx live example=scoped
<div data-hw-theme="hawiyah" data-hw-mode="dark" data-hw-density="compact">
  <Card
    header={<h3 className="hw-card-title">Service request SR-2041</h3>}
    footer={<a className="hw-button" href="/requests/sr-2041">View request details</a>}
  >
    <p className="hw-card-description">Your request for a copy of a document is under review.</p>
  </Card>
</div>
```

```vue live example=scoped
<div data-hw-theme="hawiyah" data-hw-mode="dark" data-hw-density="compact">
  <Card>
    <template #header><h3 class="hw-card-title">Service request SR-2041</h3></template>
    <p class="hw-card-description">Your request for a copy of a document is under review.</p>
    <template #footer><a class="hw-button" href="/requests/sr-2041">View request details</a></template>
  </Card>
</div>
```

```ts live example=scoped framework=angular
template: `<div data-hw-theme="hawiyah" data-hw-mode="dark" data-hw-density="compact">
  <hw-card>
    <h3 hwCardHeader class="hw-card-title">Service request SR-2041</h3>
    <p class="hw-card-description">Your request for a copy of a document is under review.</p>
    <a hwCardFooter class="hw-button" href="/requests/sr-2041">View request details</a>
  </hw-card>
</div>`
```

## Themes

The theme dga is the default profile, mapped from the Platforms Code foundations snapshot that `@hawiyah/tokens` records in reference/dga-foundations.json; the export date in that file is the date of the export and not a release number. Its primary colour is #1B8354. A root without a theme attribute and a root with data-hw-theme="dga" use it.

hawiyah keeps the original Signature palette and the original foundation metrics. custom starts from the same values as dga and exists for an application that supplies its own overrides. An application that wants the earlier palette selects hawiyah explicitly.

Table: Some values that differ between the dga and hawiyah themes

| Property | dga | hawiyah |
| --- | --- | --- |
| `--hw-color-primary`, light mode | #1B8354 | #006a64 |
| `--hw-color-primary`, dark mode | #1B8354 | #7bd4c6 |
| `--hw-color-canvas`, light mode | #F9FAFB | #f7f5ee |
| `--hw-color-canvas`, dark mode | #111927 | #111d1e |
| `--hw-color-focus`, light mode | #161616 | #156bcd |
| `--hw-radius-md` | 0.5rem | 0.625rem |
| `--hw-leading-normal` | 1.5 | 1.65 |
| `--hw-text-4xl` | 2.25rem | 3rem |
| `--hw-content-max` | 80rem | 78rem |
| `--hw-duration-switch` | 200ms | 180ms |
| `--hw-duration-spinner` | 1000ms | 700ms |

The values are those of the published tokens.css of `@hawiyah/tokens`. Control heights are shared by both themes and follow the density, as the next section states. Selecting hawiyah does not restore every detail of an earlier release, so an application that changes theme reviews its overrides, spacing, focus and validation states in both directions of text.

## Density

Density sets the height and the inline padding of controls, the gap of layouts and the padding of table cells. It changes no palette.

Table: Control sizes of each density in rem

| Property | comfortable | compact | mobile |
| --- | --- | --- | --- |
| `--hw-control-height` | 2.5 | 2 | 2.5 |
| `--hw-control-height-sm` | 2 | 1.5 | 2 |
| `--hw-control-height-lg` | 2.75 | 2.5 | 2.75 |
| `--hw-control-field-min-height` | 0 | 0 | 2.75 |
| `--hw-density-gap` | 1 | 0.75 | 1 |

At a root size of 16 px the default button is 40 px high and the large one 44 px in the comfortable and in the mobile density, and 32 px and 40 px in the compact one. In the mobile density, single-line text fields and selects have a minimum height of 44 px, and a [Switch](../components/switch.md) measures 52 by 32 px instead of 44 by 26 px. Textareas are not given the 44 px minimum; they keep a minimum height of their own and can be resized vertically. Compact and small controls may need extra spacing around them where touch is the main input.

### Sizes for phones

With the density auto the browser chooses. The controls have the sizes of the comfortable density, and those of the mobile density where the main pointer is a finger or the window is narrower than 640 px. The choice needs no script: a page from a server has the right sizes at its first paint, and the sizes change when the window does or when a tablet gets a mouse.

On a phone, the density auto also gives the text of every field at least 16 px, because Safari on iOS enlarges the page when the reader enters a field with smaller text. The other densities keep the text size of the fields.

A part of the page that has a density of its own keeps it on every screen. In the listing, the controls in the table stay compact on a phone as well.

```html title="index.html"
<html lang="en" dir="ltr" data-hw-density="auto">
  <body>
    <form class="hw-stack">…</form>
    <section data-hw-density="compact">
      <table class="hw-table">…</table>
    </section>
  </body>
</html>
```

## Semantic tokens

Components read the semantic custom properties whose names start with --hw- for their colours, type and spacing. To change the appearance, override a semantic property on the element that bounds the change instead of rewriting the rules of a component.

Table: Groups of the tokens of @hawiyah/tokens

| Group | Purpose |
| --- | --- |
| color | Surfaces, text, boundaries, brand, semantic feedback, focus, disabled and inverse roles. |
| font, text, weight, leading | The font stacks, the type scale, the font weights and the line heights. |
| space, radius, shadow | The spacing scale, the corners and the elevation. |
| control, density | Control heights, inline padding, the gap of layouts and the density of table cells. |
| duration, ease | Motion timing; the component styles respect reduced motion. |
| focus, z, content | The focus ring, the stacking levels and the width of content. |

A state of a control has roles of its own, so that it looks the same in every component and can be told from the state at rest in both modes.

Table: Roles of the states of a control

| Property | Purpose |
| --- | --- |
| `--hw-color-surface-hover` | The fill of a control or a row under the pointer, and of a read-only field. In dark mode `--hw-color-surface-muted` has the value of a card, so it cannot show a state there. |
| `--hw-color-primary-subtle-hover` | The same step for a soft button, a pressed icon button and a selected option, whose fill at rest is `--hw-color-primary-subtle`. |
| `--hw-color-border`, `--hw-color-on-disabled` | The edge and the text of a disabled control. |
| `--hw-color-danger` | The edge of an invalid control. |
| `--hw-focus-width`, `--hw-focus-offset` | The width of the focus ring and its distance from the control, 2px each. Where controls are joined, the ring lies inside the edge. |

An application brand is written as overrides of the public --hw-color-* properties on a boundary of its own. The variables whose names start with --hw-palette- are internal to the package and are not overridden.

```css title="src/agency-theme.css"
[data-hw-theme="custom"],
[data-hw-theme="custom"] [data-hw-mode] {
  --hw-color-primary: #1754a6;
  --hw-color-primary-hover: #12458b;
  --hw-color-primary-active: #103c78;
  --hw-color-primary-subtle: #eaf2ff;
  --hw-color-primary-subtle-hover: #d6e5ff;
  --hw-color-primary-text: #134585;
  --hw-color-on-primary: #fff;
}
```

A brand colour needs its companions. The hover, active, subtle, subtle-hover, text and on-primary roles above belong together, and the application checks their contrast against the requirements that apply to its content, in light and in dark mode, because the package cannot check a colour that the application chooses.

The package redeclares the colour roles on every element that carries `data-hw-theme` or `data-hw-mode`, so the second selector of the listing restates the brand inside a nested mode. The listing sets one value for both modes; an application with a separate dark palette adds a `[data-hw-mode="dark"]` rule with the dark values inside @media screen, so that paper keeps the light ones.

### Variables in code

The function createThemeVariables(overrides?, options?) of `@hawiyah/tokens` returns a complete plain object of the public CSS variables. It needs no DOM and can run during server rendering. The options default to the dga theme, light mode and comfortable density, and custom starts from the DGA profile. The density auto is not an option: one object cannot hold the sizes of two screens, so the function throws an error that names the attribute. Keys that are not variable names are ignored. The returned object is applied as a style object or as a server-rendered style attribute. The example overrides three roles only; the other companions stay at the DGA values, and an application that changes the brand sets the seven roles of the listing above.

```ts title="src/theme.ts"
import { createThemeVariables } from '@hawiyah/tokens';

export const agencyVariables = createThemeVariables(
  {
    '--hw-color-primary': '#1754a6',
    '--hw-color-primary-hover': '#12458b',
    '--hw-color-on-primary': '#ffffff',
  },
  { theme: 'custom', mode: 'light', density: 'comfortable' },
);
```

The package also exports the data it generates from: tokens and tokenNames for the values and the names, themes, densities and cssVariableNames as read-only typed data, and the types TokenName and TokenPath. The pre-1.0 release may still rename a token in a minor version, so an application that imports names reads the changelog before it upgrades.

## Typography and fonts

The tokens name two font stacks. `--hw-font-sans` starts with IBM Plex Sans Arabic and continues with IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma and Arial. `--hw-font-mono` starts with IBM Plex Mono, continues with a family named Hawiyah Code Arabic and then with SFMono-Regular and Consolas. Both stacks name HawiyahRiyal first: it holds the Saudi riyal sign (U+20C1) and nothing else, so the sign renders in any Hawiyah text while letters and digits keep their fonts. The type scale runs from `--hw-text-xs` at 0.75rem to `--hw-text-7xl` at 4.5rem, with `--hw-text-md` at 1rem, and the weights are `--hw-weight-regular` (400), `--hw-weight-medium` (500), `--hw-weight-semibold` (600) and `--hw-weight-bold` (700).

The stylesheet fetches no text font. Loading fonts is a choice of the application, and the file `@hawiyah/styles/fonts.css` is the opt-in way to do it. It is never part of styles.css.

```ts title="src/main.ts"
import '@hawiyah/styles/styles.css';
import '@hawiyah/styles/fonts.css'; // optional
```

```html title="index.html"
<link rel="stylesheet" href="/vendor/hawiyah/fonts.css">
```

The file declares IBM Plex Sans Arabic in the weights 400, 500, 600 and 700 and IBM Plex Mono in the weight 400. Every rule sets font-display: swap, so text shows in the fallback face until the font has loaded. The font files are referenced relative to the stylesheet, so the dist directory of the package is served as it is. The Plex Mono files are split by unicode-range, and a page of Latin code downloads the first file only.

IBM Plex Mono has no Arabic letters. The family Hawiyah Code Arabic is a second name for the regular file of IBM Plex Sans Arabic, limited to the Arabic blocks, so that Arabic strings and comments inside code are joined correctly while Latin code stays monospaced. Without fonts.css the browser does not know the name and skips it. The files are IBM's published files, unchanged, under the SIL Open Font License 1.1, which is separate from the Apache License 2.0 of the packages, and the package keeps the licence text and a provenance record with the file hashes beside the fonts.

An application that uses other fonts overrides `--hw-font-sans` and `--hw-font-mono` on its root and keeps an Arabic-capable family in the stack.

## Language and direction

`lang` states the language of the content and `dir` states the reading order. They are independent: an English page can contain a right-to-left region, and an Arabic page can contain a left-to-right one. The packages never read `lang` or the language of the document to choose a direction or a text, and the theme attributes do not depend on either.

The stylesheet uses logical properties, so a component follows the computed direction of the element it stands in, and a nested `dir` takes effect even when the language does not change. An icon turns in a right-to-left context only when it carries `data-directional="true"`. In React, Vue and Angular, [Icon](../components/icon.md) writes the attribute for the five packaged arrows that point to the left, to the right and to the upper right (arrow-left-01, arrow-left-02, arrow-right-01, arrow-right-02 and arrow-up-right-01); in HTML the markup writes it. An arrow of the application that means forward or back carries it too. The up, down and transfer arrows, the icons of text direction, logos, flags and media controls keep their orientation and do not carry it.

The example puts a [Button](../components/button.md) with English text in a right-to-left region. The text keeps its language, and the layout around it follows the direction.

```html live example=direction static
<div dir="rtl">
  <button class="hw-button" type="button" data-variant="primary" data-size="md">Continue</button>
</div>
```

```tsx live example=direction
<div dir="rtl">
  <Button variant="primary">Continue</Button>
</div>
```

```vue live example=direction
<div dir="rtl">
  <Button variant="primary">Continue</Button>
</div>
```

```ts live example=direction framework=angular
template: `<div dir="rtl"><button hwButton variant="primary">Continue</button></div>`
```

With dir="auto" the stylesheet uses a CSS @scope root and the native :dir(rtl) selector, which keeps the decision of the browser for the first strong character. Engines without CSS scope apply the decorative geometry of an automatic boundary as left to right. An application that already knows the reading order sets `dir="rtl"` or `dir="ltr"` explicitly.

## Motion and contrast

Reduced-motion preferences remove animation and transitions from the component styles, and forced-colours mode keeps controls and selection boundaries visible. Motion timing is set by semantic tokens, for example `--hw-duration-switch`, `--hw-ease-switch`, `--hw-ease-switch-track` and `--hw-duration-spinner`, and each can be overridden on its own without changing the generic durations.

The package styles are written for WCAG-oriented use, and a stylesheet cannot establish the accessibility of an application. After a change of theme, mode or density, the application checks the contrast of text, the focus indicator, the borders that identify controls and the error states, in both directions of text.
