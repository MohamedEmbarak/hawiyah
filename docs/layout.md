# Layout that follows your content

Hawiyah layouts use native HTML, ordinary CSS, and the same semantic tokens as the
components. They do not measure the viewport in JavaScript. Server rendering and
client rendering produce the same styles; CSS handles breakpoints and direction.

The default appearance uses the mapped `dga` foundation. The `hawiyah` theme remains
an explicit option; choosing a visual theme does not change DOM order, layout
semantics, or the shared responsive-prop contract.

Import `@hawiyah/styles/styles.css` once. This entry includes component, extended
component, and layout styles. The reset remains separately opt-in.

## Choose a primitive

| Primitive / CSS class | Use it for | Default |
| --- | --- | --- |
| `Container` / `hw-container` | The width of the page with the space at its sides | `80rem` and the gutters of the theme; `size="narrow"` is a width for reading (`52rem`), `size="fluid"` the whole width without gutters; `maxWidth` wins over both |
| `Stack` / `hw-stack` | Fields, cards or sections below each other, or side by side from a step on | Column, spacing token `4` |
| `Inline` / `hw-inline` | Actions, metadata, and wrapping controls | Row, centered alignment, wrapping |
| `Grid` / `hw-grid` | Cards and fields in columns of equal width | One column |
| `GridItem` / `hw-grid-item` | A cell of a Grid that takes several columns or begins in one of them | One column, the next free place |
| `Columns` / `hw-columns` | Columns of equal width, or a main column with a narrower one beside it | Same grid behavior; with a template two columns from `64rem` |
| `Sidebar` / `hw-sidebar` | Navigation or context of a fixed width next to primary content | `18rem` sidebar beside the content from `48rem`, above it on a narrower page |
| `Center` / `hw-center` | Center content within its available space | Flex, centered on both axes |
| `Spacer` / `hw-spacer` | Flexible space inside a row or a column | Grows into remaining space; `gap` can provide a minimum |
| `AspectRatio` / `hw-aspect-ratio` | Reserve space for media | `16 / 9`, cover images/video |
| `Section` / `hw-section` | A part of the page with consistent padding | Padding token `6` |
| `AppShell` / `hw-app-shell` | Header, navigation, main area and footer | Full viewport minimum height; sidebar columns from `64rem` |
| `PageHeader` / `hw-page-header` | Heading, description, breadcrumb and actions | Wrapping content and action groups |

A layout is one element, not a wrapper around one. React and Vue take the element in
`as`: `div`, `section`, `article`, `header`, `footer`, `nav`, `aside`, `main`, `form`,
`fieldset`, `ul`, `ol` or `dl`; `ref` and the native attributes have the type of that
element. In Angular the attribute stands on the native element: `<form hwGrid>`,
`<ul hwStack>`, and `hwSidebarLayout` for a Sidebar. In HTML the class does.

- A list keeps its meaning: the stylesheet removes the markers of a `ul` or `ol` with a
  layout class, and the adapters write `role="list"`, without which WebKit no longer
  reads it as a list. Write the role yourself in authored HTML. The children are `li`.
- A `fieldset` loses its frame; its `legend` stays the first child.
- A `nav`, `aside`, `section` or `form` gets its name from the application, by
  `aria-labelledby` or `aria-label`. A second `nav` or `aside` without a name is an
  error of the page.
- `Section` is a `section` by itself. `label` names a part that has no visible heading;
  with a heading `aria-labelledby` is better. Do not nest `main` landmarks.
- `Spacer` has no content and is always `aria-hidden`.

The space between children is the gap alone: a Stack, Inline, Grid, Columns and Center
take away the margins that a browser gives to a paragraph, a heading, a list, a figure or
a quotation. A class of the application still wins.

## Shared props

```ts
import { layoutStyles } from '@hawiyah/core';
import type { LayoutProps } from '@hawiyah/core';

const props: LayoutProps = {
  gap: { base: 3, md: 5 },
  padding: { base: 4, lg: 8 },
  columns: { base: 1, sm: 2, lg: 3 },
  align: { base: 'stretch', md: 'center' },
};
const styles = layoutStyles(props);
```

| Prop | Type | Meaning |
| --- | --- | --- |
| `gap`, `padding` | `Responsive<LayoutSpacing>` | Numeric spacing token `0..16`, or a non-empty CSS length string |
| `rowGap`, `columnGap` | `Responsive<LayoutSpacing>` | Space between the rows and between the columns; wins over `gap` |
| `paddingBlock`, `paddingInline` | `Responsive<LayoutSpacing>` | Padding above and below, and at the start and the end of the line; wins over `padding` |
| `direction` | `Responsive<column \| row>` | Children of a Stack below each other or side by side |
| `align` | `Responsive<start \| center \| end \| stretch \| baseline>` | Cross-axis alignment |
| `justify` | `Responsive<start \| center \| end \| between \| around \| evenly>` | Main-axis distribution |
| `wrap` | `Responsive<boolean>` | Flex wrapping; an Inline wraps and a Stack does not |
| `columns` | `Responsive<number>` | Positive integer grid column count |
| `minItemWidth` | `string` | Adaptive `auto-fit` grid minimum; takes precedence over `columns` |
| `side` | `start \| end` | Logical sidebar placement; written as `data-side` |
| `sidebarWidth` | `string` | Sidebar width, capped at 40% in Sidebar to protect the main area |
| `collapseAt` | `sm \| md \| lg` | Step from which a Sidebar (`md`) or Columns with a template (`lg`) has two columns; written as `data-collapse-at` |
| `maxWidth` | `string` | Container maximum width |
| `ratio` | `number` | Positive finite aspect ratio, for example `4 / 3` |
| `hideBelow`, `hideFrom` | `sm \| md \| lg \| xl` | The element is not on the page below, or from, this step |
| `queryContainer` | `boolean` | What stands inside counts the width of this element, not of the window |

Single layouts take these besides:

| Prop | Component | Attribute in HTML |
| --- | --- | --- |
| `size`: `narrow`, `default`, `fluid` | Container | `data-size` |
| `dividers` | Stack, Inline | `data-dividers="true"` |
| `template`: `equal`, `main-aside`, `aside-main` | Columns | `data-template` |
| `sticky` | Columns with a template | `data-sticky="true"` |
| `fit`: `cover`, `contain` | AspectRatio | `data-fit` |
| `tone`: `default`, `muted`, `brand` | Section | `data-tone` |
| `span`: `Responsive<number \| 'full'>`, `start`: `Responsive<number>` | GridItem | `--hw-item-column` |

```ts
type Responsive<T> = T | {
  base?: T; sm?: T; md?: T; lg?: T; xl?: T;
};
```

A missing responsive step inherits the nearest smaller specified step. If `base`
is omitted, the primitive's default applies before the first specified breakpoint.
Each nested layout resets its own layout variables; its parent does not silently
change its padding or column count.

A more exact prop wins over the common one at its own step and at every wider one:
`gap={4} rowGap={{ md: 6 }}` has 16px between the rows below 48rem and 24px from
there on. All directions are logical, so there is no left and right, and no prop for a
single side. Give one length to `gap` when `rowGap` or `columnGap` is used beside it.

| Step | Minimum width |
| --- | --- |
| `base` | All widths |
| `sm` | `40rem` |
| `md` | `48rem` |
| `lg` | `64rem` |
| `xl` | `80rem` |

`layoutBreakpoints` of `@hawiyah/core` holds these widths for a media query of the
application.

CSS Grid uses `minmax(0, 1fr)` for counted columns and bounds adaptive item minima by
the available width.

Numeric spacing `4` becomes `var(--hw-space-4, 1rem)`. Values such as `7`, which
are absent from the original public token scale, receive the equivalent quarter-rem
fallback. Zero remains zero. CSS strings support `clamp()`, `calc()`, `var()`, and
ordinary units; Hawiyah does not evaluate them in JavaScript. Invalid numeric spacing,
column counts, spans, directions or ratios throw a `RangeError`; empty CSS strings throw a
`TypeError`. Values beyond the numeric token scale should be explicit CSS strings.

`layoutStyles({})` returns `{}`. It emits only specified presentation variables;
it does not mutate input, touch the DOM, set roles, or emit `side`, `collapseAt`,
`hideBelow`, `hideFrom` and `queryContainer` as CSS. Those become data attributes in
adapters. `layoutItemStyles({ span, start })` does the same for the cell of a grid.

## Width of the window or of a container

The steps count the width of the window. With `queryContainer`, or the attribute
`data-hw-query-container` on any element, everything with steps inside that element counts
the width of the element: `gap`, `padding`, `columns`, `direction`, `span`, `collapseAt`,
`hideBelow` and the others. The names and the widths of the steps stay. The element itself
follows the window, or the next such element around it, because in CSS no element can ask for
its own width. It helps where a part of the page stands in several places: beside a side
navigation, on a dashboard card, in a dialog.

Two limits come from CSS. The element gets its width from outside, so it is no child of an
Inline and no box that shrinks to its content. And nothing that is fixed to the window stands
inside, because older browsers hold it in the element.

For cards of equal width `minItemWidth="12rem"` stays the first choice: it needs no steps.

## Hiding by width

`hideBelow` and `hideFrom`, or `data-hw-hide-below` and `data-hw-hide-from` on any element,
take the element away with `display: none`: it is gone for the eye, for a screen reader and
for the Tab key. Text that only the eye should miss has the class `hw-sr-only`.

Every function and every text exists at every width, and nothing is written twice: with two
copies one of them is forgotten. No component tells the width to a script, because a server
could only guess it. The rare script that needs it asks after the first render:
``matchMedia(`(min-width: ${layoutBreakpoints.md})`)``.

## Lines between the children

`dividers` on a Stack or an Inline draws a line in the middle of each gap. The gap keeps its
size, a hidden child has no line, and with a responsive `direction` the line turns with it. The
lines are decoration and are not read; a [Divider](components/divider.md) marks a change of
subject in a text. A row with lines does not wrap, since a line would stand at the start of the
new row: use `direction={{ base: 'column', md: 'row' }}` for a narrow screen. The line belongs to
the child after it, so a child that cuts its content (`overflow: hidden`) or draws a `::before`
of its own is put into another element. In authored HTML with a responsive direction
`--hw-layout-row` stands beside it as a number (`1` for a row, `0` for a column);
`layoutStyles` writes both.

## Cells of a grid

```tsx
<Grid as="form" columns={{ base: 1, md: 4 }} gap={4}>
  <GridItem span={{ md: 3 }}><TextField label="الاسم" /></GridItem>
  <GridItem><TextField label="الرقم" /></GridItem>
  <GridItem span="full"><Textarea label="ملاحظات" /></GridItem>
</Grid>
```

`span` is never more than the columns that the grid has at that step, so nothing runs out of
the page on a phone. `start` counts from the start of the line and leaves free what is before
it. In a grid with `minItemWidth` only `span="full"` counts. There is no order: what is seen
follows the document, which is the order of the Tab key and of a screen reader. A grid inside a
cell stands inside the GridItem, not on the same element.

## A main column with a narrower one

`<Columns template="main-aside">` has a main column twice as wide as the one beside it (832px and
416px at 1280px, the columns of the service template) from `64rem` on, or from `collapseAt`.
With `aside-main` the narrow one comes first. It takes exactly two children, in the order of the
document, and nothing is moved: below that width they stand below each other in the same order.
The narrow one is `<Stack as="aside" aria-label="…">` when it stands for itself.

`sticky` keeps the narrow column in view below a bar that writes `--hw-sticky-offset`. It is
never taller than the window and then scrolls by itself: it contains links or fields, or has
`tabindex="0"`, so that the keyboard can scroll it too, and a padding of `1` for the focus ring
at its edge. In a window lower than `30rem` and on paper nothing sticks.

## Supplied layout reference

The supplied Platforms Code snapshot exported on **2026-10-29** contains these
verified reference dimensions:

| Source | Dimension | Evidence |
| --- | --- | --- |
| Foundations | Desktop container maximum: `1280px` | Local variable `50:3` |
| Foundations | Desktop container padding: `32px` | Local variable `50:4` |
| Foundations | Mobile container padding: `16px` | Local variable `50:5` |
| Service template | Main/service-information columns: `832px` / `416px`, with a `32px` gap | Desktop reference frames `1:21371` and `1:22148` |

The inspected desktop and mobile example frames are `1440px` and `430px` wide.
Those frame sizes are **not CSS breakpoint definitions**. Keep the runtime
breakpoint contract above, preserve readable reflow at intermediate widths and
320 CSS pixels, and compare actual rendered templates before claiming a match.
The reference dimensions do not mean every Sidebar composition should use the
service template's column widths. See [the reference record](dga-reference.md)
for snapshot scope and unmapped source areas.

Container reads `--hw-content-max`, `--hw-content-gutter`, and
`--hw-content-gutter-mobile` from the selected theme. Inspect the
[token source](../packages/tokens/tokens.json) and
[layout styles](../packages/styles/src/components/layout.css) for current runtime values
and gutter thresholds. Container and service/form reflow thresholds are
implementation choices, separate from the shared `sm`/`md`/`lg`/`xl` steps;
they must not be inferred from the reference frame widths.

## A responsive service grid

React:

```tsx
import { Container, Grid, ServiceCard } from '@hawiyah/react';

<Container maxWidth="72rem">
  <Grid columns={{ base: 1, sm: 2, lg: 3 }} gap={{ base: 4, lg: 6 }}>
    {/* Each service supplies title, href and actionLabel, the text of its link. */}
    {services.map(service => <ServiceCard key={service.id} {...service} />)}
  </Grid>
</Container>
```

Vue:

```vue
<Container max-width="72rem">
  <Grid :columns="{ base: 1, sm: 2, lg: 3 }" :gap="{ base: 4, lg: 6 }">
    <!-- Each service supplies title, href and actionLabel, the text of its link. -->
    <ServiceCard v-for="service in services" :key="service.id" v-bind="service" />
  </Grid>
</Container>
```

Angular:

```html
<hw-container maxWidth="72rem">
  <hw-grid [columns]="{ base: 1, sm: 2, lg: 3 }" [gap]="{ base: 4, lg: 6 }">
    <!-- Native Angular component content -->
  </hw-grid>
</hw-container>
```

For width-driven wrapping, use `minItemWidth="16rem"`. This selects `auto-fit`
and ignores explicit `columns`; avoid specifying both to keep intent clear.

Vanilla:

```html
<div class="hw-grid" id="service-grid">
  <!-- Native service cards -->
</div>
```

```ts
import { layoutStyles } from '@hawiyah/core';

const grid = document.querySelector<HTMLElement>('#service-grid')!;
for (const [name, value] of Object.entries(layoutStyles({
  columns: { base: 1, sm: 2, lg: 3 }, gap: { base: 4, lg: 6 },
}))) grid.style.setProperty(name, String(value));
```

For dynamic vanilla updates, remove previously applied layout variables before
applying the new object; omitted properties deliberately are not emitted. No
`enhance()` call is needed for layouts.

## Sidebar and document order

Use exactly two direct children: sidebar first, primary content second. At wide
viewports `side="end"` places the first child at the logical end. At small
viewports both children stack in their original DOM order. RTL changes logical
placement without changing content or locale.

```html
<div class="hw-sidebar" data-side="end" data-collapse-at="lg"
     style="--hw-layout-sidebar-width: 20rem; --hw-layout-gap: var(--hw-space-6)">
  <aside aria-label="Application guidance">…</aside>
  <section aria-labelledby="application-heading">…</section>
</div>
```

Visual placement never changes keyboard order. Put content in a sensible source
order. The sidebar is not hidden at narrow widths; use an explicit disclosure or
drawer when collapsed navigation is required.

## Shell and page-header anatomy

AppShell accepts direct `header`, `aside` / `nav`, `main`, and `footer` landmarks,
or the equivalent `.hw-app-shell-header`, `-sidebar`, `-main`, and `-footer`
classes. A `.hw-app-shell-body` wrapper is supported in authored markup; no
adapter renders one (React placed sidebar and main in it before 0.3.0). Without a sidebar, the main
area spans the available width. The default sidebar becomes a second column at
`64rem`; use Sidebar for a separately configurable collapse breakpoint.

PageHeader is a breadcrumb over the full row, then `.hw-page-header-main` with two
parts: a `div` that holds the title (`.hw-page-header-title`), `.hw-page-header-meta`
(state and facts: a badge, the date of the last change, a reference in `bdi`) and the
description, and `.hw-page-header-actions`, the main action first. Tabs, filters or a
search follow after that row.

| | below 48rem | from 48rem |
| --- | --- | --- |
| Title of the page (`h1`) | `--hw-text-2xl` | `--hw-text-3xl` |
| Title of a section (`h2` and below) | `--hw-text-xl` | `--hw-text-2xl` |

A long title wraps and is never cut. Below 40rem the actions stand under the
description, over the whole width; `data-narrow-layout="stack"` puts them below each
other. The title has `tabindex="-1"`, so that a page can focus it after a change of the
route. Text on a picture has no sure contrast, so the header has no picture behind it:
put it into a Section with a tone.

## CSS variable contract

The public variables emitted by the helpers are:

- with optional `-sm`, `-md`, `-lg`, `-xl` suffixes: `--hw-layout-gap`, `--hw-layout-row-gap`,
  `--hw-layout-column-gap`, `--hw-layout-padding`, `--hw-layout-padding-block`,
  `--hw-layout-padding-inline`, `--hw-layout-columns`, `--hw-layout-direction` with
  `--hw-layout-row`, `--hw-layout-align`, `--hw-layout-justify`, `--hw-layout-wrap`, and
  `--hw-item-column` on a GridItem, which holds a finished `grid-column`;
- `--hw-layout-min-item`, `--hw-layout-sidebar-width`, `--hw-layout-max-width`, `--hw-layout-ratio`.

`--hw-layout-current-*`, `--hw-item-current-column` and `--hw-layout-grid-columns` are internal
CSS calculations. Do not override them. The established `--hw-gap` hook remains a fallback for Stack/Inline and other
layout defaults, but explicit `--hw-layout-gap` takes precedence.

Authored HTML writes the attributes of the table above; `data-variant="fluid"` of a Container
keeps working. Layout primitives introduce no animation,
retain logical inline/block properties, and work in light, dark, compact and
forced-colors modes. The surrounding content still needs accessible names,
contrast and keyboard behavior.

## Validation approach

Check actual rendered widths, nested layouts, and keyboard order in both
English/LTR and Arabic/RTL. Test breakpoint fallback with a partially specified
object, adaptive grids inside narrow containers, and Sidebar before and after its
collapse breakpoint. For SSR, compare the emitted style object without supplying
browser globals. Layout CSS cannot make an arbitrary long unbroken child string
wrap; use an appropriate content rule where the information permits wrapping.
