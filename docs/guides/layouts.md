# Composing layouts

The layout primitives of Hawiyah arrange the content of a page with spacing, columns and a secondary area, and they combine by nesting. This guide names each primitive, states how its spacing, its responsive steps and its direction work, and shows a page built from several of them.

## The layout components

The category Layout of `components.json` holds fourteen components. Twelve of them are layout primitives that share one stylesheet file: [Container](../components/container.md), [Stack](../components/stack.md), [Inline](../components/inline.md), [Grid](../components/grid.md), [Columns](../components/columns.md), [Sidebar](../components/sidebar.md), [Center](../components/center.md), [Spacer](../components/spacer.md), [AspectRatio](../components/aspect-ratio.md), [Section](../components/section.md), [AppShell](../components/app-shell.md) and [PageHeader](../components/page-header.md). The other two, [Card](../components/card.md) and [Divider](../components/divider.md), are surfaces and separators that sit inside a layout.

Table: The layout components and what each does

| Component | What it does |
| --- | --- |
| [Container](../components/container.md) | Limits the width of the content of a page and centres it, with a gutter on each side. |
| [Stack](../components/stack.md) | Arranges its children in one column with shared spacing and alignment. |
| [Inline](../components/inline.md) | Arranges its children in one row with shared spacing and alignment, and wraps them onto further rows when the row is full. |
| [Grid](../components/grid.md) | Arranges its children in equal-width columns, either in a fixed number of columns or in as many columns as fit a minimum item width. |
| [Columns](../components/columns.md) | Arranges a few blocks of different content in explicit equal-width columns; it shares its stylesheet rule with Grid. |
| [Sidebar](../components/sidebar.md) | Places a secondary column of navigation or context next to the main content, and stacks the two areas below a breakpoint. |
| [Center](../components/center.md) | Places its children in one column and centres them on both axes, with centred text. |
| [Spacer](../components/spacer.md) | Takes the free space of a flex container and can reserve a minimum space of its own. |
| [AspectRatio](../components/aspect-ratio.md) | Reserves a box with a fixed width-to-height ratio for media such as an image, a video or an embedded frame. |
| [Section](../components/section.md) | Groups related content in a block with consistent padding and an optional tone. |
| [AppShell](../components/app-shell.md) | Arranges the regions of an application page: a skip link, a header, a sidebar, the main region and a footer. |
| [PageHeader](../components/page-header.md) | Opens a page or a section with its title, an optional description, an optional breadcrumb and an optional group of actions. |
| [Card](../components/card.md) | Groups related content in a static article with an optional header and footer, or in one native link. |
| [Divider](../components/divider.md) | Separates two groups of content with a thin line. |

The page components [AppShell](../components/app-shell.md) and [PageHeader](../components/page-header.md) render regions of a whole page, such as a skip link or a heading of level 1, so their pages show them in a frame. The examples of this guide use the other primitives.

## Spacing and the shared options

The first ten primitives, from Container to Section, take the same layout options. The stylesheet reads them as custom properties of the element, and the adapters write them: React, Vue and Angular turn the props and inputs into custom properties on the element of the primitive, and the markup of the JavaScript way writes the same custom properties in a `style` attribute, for example `--hw-layout-gap`. In React, AppShell and PageHeader take no layout options, and in Angular PageHeader writes its custom properties on its inner `header` element. Each primitive reads only the options that belong to it, and in React and Vue accepts the others without any effect; in Angular an input that a primitive does not declare does not compile. The API section of each component page states which options it reads.

- The space between the children is the gap. Without a value most primitives use the space token 4 of `@hawiyah/tokens`; Spacer and AppShell use no gap. [Stack](../components/stack.md), [Inline](../components/inline.md) and [Grid](../components/grid.md) take `gap` and `padding` as a spacing token from 0 to 16 or as a CSS length.
- [Stack](../components/stack.md) and [Inline](../components/inline.md) take `align` for the alignment on the cross axis and `justify` for the distribution on the main axis. A stack stretches its children by default, and an inline centres them on the cross axis.
- The options of one primitive apply to that primitive only. The stylesheet resets them at every boundary, so a nested layout does not inherit the columns or the padding of the layout around it.

> [!NOTE]
> The ten primitives of the examples add no behaviour. The semantics of the page come from the elements that the application writes inside it, such as a `nav` with an accessible name or a `section` named by its heading. AppShell and PageHeader are the exception: AppShell renders a skip link and the `main` region that the skip link focuses, and PageHeader renders a `header` element with the title heading.

## Responsive steps

The primitives change their gap, their padding and their number of columns with the width of the viewport. The steps are the minimum-width media queries of the layout stylesheet in `@hawiyah/styles`, and nothing measures the page with script. A step applies from the width that the table gives for it, and a step that is not set keeps the nearest smaller one.

Table: The responsive steps of the layout stylesheet

| Step | Applies from | Also in the stylesheet |
| --- | --- | --- |
| base | Every width. | The values of the primitive without a step. |
| sm | 40rem | The side-by-side layout of a sidebar with `data-collapse-at="sm"`. |
| md | 48rem | The side-by-side layout of a sidebar without `data-collapse-at`, or with the value md. |
| lg | 64rem | The side-by-side layout of a sidebar with `data-collapse-at="lg"`, and the sidebar column of an application shell that has a sidebar region. |
| xl | 80rem | Nothing besides the layout options. |

[Grid](../components/grid.md) and [Columns](../components/columns.md) take `columns` as a number or as an object with the steps `base`, `sm`, `md`, `lg` and `xl`. [Stack](../components/stack.md), [Inline](../components/inline.md) and the other primitives that take layout options take the same object for `gap` and `padding`. A [Sidebar](../components/sidebar.md) stacks its two areas in one column below its breakpoint, with the secondary area first, and `collapseAt` names the step from which they stand side by side; without it the step is md. A [Container](../components/container.md) uses a narrower gutter below 37.5rem.

## Logical properties and direction

All layout uses logical inline and block properties, so a primitive follows the direction of the element it stands in and needs no second rule for Arabic. The application sets `lang` and `dir` as the [getting started guide](getting-started.md) states, and the two are independent.

- A [Grid](../components/grid.md) fills each row from the reading start, so the first item stands at the right edge in a right-to-left page and at the left edge in a left-to-right page.
- A [Sidebar](../components/sidebar.md) places the secondary area at the reading start, and `side` with the value end moves it to the end of the row. The source order does not change, so the secondary area is still read and focused first.
- A [Container](../components/container.md) is centred with equal inline margins, and its two gutters are equal in both directions.
- A [Stack](../components/stack.md) runs from the top to the bottom in both directions, and the values start and end of its `align` follow the direction of the page.
- The gap, the padding and the width are the same in Arabic and in English. A label that is longer in one language wraps inside its cell, so set the width of the secondary area of a [sidebar](../components/sidebar.md) with `sidebarWidth` from the longest label of either language.

## A page built from the primitives

The example nests five primitives. The container limits the width and centres the page. The sidebar holds the navigation first and the main content second. A stack separates two sections with a gap of the space token 6, and each section is a named region. The grid inside the second section has one column and takes three columns from the md step.

```html live example=page static differences=container-vue-layout-attributes,sidebar-adapter-layout-attributes,stack-vue-layout-attributes,section-vue-layout-attributes,grid-vue-layout-attributes
<div class="hw-container">
  <div class="hw-sidebar">
    <nav aria-label="Request sections">
      <ul>
        <li><a href="/requests/2041/details">Details</a></li>
        <li><a href="/requests/2041/documents">Documents</a></li>
        <li><a href="/requests/2041/history">History</a></li>
      </ul>
    </nav>
    <div class="hw-stack" style="--hw-layout-gap: var(--hw-space-6, 1.5rem)">
      <section class="hw-section" aria-labelledby="request-title">
        <h2 id="request-title">Request 2041</h2>
        <p>The request is under review.</p>
      </section>
      <section class="hw-section" aria-labelledby="stages-title">
        <h2 id="stages-title">Stages</h2>
        <div class="hw-grid" style="--hw-layout-columns: 1; --hw-layout-columns-md: 3">
          <p>Submitted on 4 March.</p>
          <p>Under review since 6 March.</p>
          <p>A decision is expected within five working days.</p>
        </div>
      </section>
    </div>
  </div>
</div>
```

```tsx live example=page
<Container>
  <Sidebar>
    <nav aria-label="Request sections">
      <ul>
        <li><a href="/requests/2041/details">Details</a></li>
        <li><a href="/requests/2041/documents">Documents</a></li>
        <li><a href="/requests/2041/history">History</a></li>
      </ul>
    </nav>
    <Stack gap={6}>
      <Section aria-labelledby="request-title">
        <h2 id="request-title">Request 2041</h2>
        <p>The request is under review.</p>
      </Section>
      <Section aria-labelledby="stages-title">
        <h2 id="stages-title">Stages</h2>
        <Grid columns={{ base: 1, md: 3 }}>
          <p>Submitted on 4 March.</p>
          <p>Under review since 6 March.</p>
          <p>A decision is expected within five working days.</p>
        </Grid>
      </Section>
    </Stack>
  </Sidebar>
</Container>
```

```vue live example=page
<Container>
  <Sidebar>
    <nav aria-label="Request sections">
      <ul>
        <li><a href="/requests/2041/details">Details</a></li>
        <li><a href="/requests/2041/documents">Documents</a></li>
        <li><a href="/requests/2041/history">History</a></li>
      </ul>
    </nav>
    <Stack :gap="6">
      <Section aria-labelledby="request-title">
        <h2 id="request-title">Request 2041</h2>
        <p>The request is under review.</p>
      </Section>
      <Section aria-labelledby="stages-title">
        <h2 id="stages-title">Stages</h2>
        <Grid :columns="{ base: 1, md: 3 }">
          <p>Submitted on 4 March.</p>
          <p>Under review since 6 March.</p>
          <p>A decision is expected within five working days.</p>
        </Grid>
      </Section>
    </Stack>
  </Sidebar>
</Container>
```

```ts live example=page framework=angular
template: `<hw-container>
  <hw-sidebar>
    <nav hwSidebar aria-label="Request sections">
      <ul>
        <li><a href="/requests/2041/details">Details</a></li>
        <li><a href="/requests/2041/documents">Documents</a></li>
        <li><a href="/requests/2041/history">History</a></li>
      </ul>
    </nav>
    <hw-stack [gap]="6">
      <section hwSection aria-labelledby="request-title">
        <h2 id="request-title">Request 2041</h2>
        <p>The request is under review.</p>
      </section>
      <section hwSection aria-labelledby="stages-title">
        <h2 id="stages-title">Stages</h2>
        <hw-grid [columns]="{ base: 1, md: 3 }">
          <p>Submitted on 4 March.</p>
          <p>Under review since 6 March.</p>
          <p>A decision is expected within five working days.</p>
        </hw-grid>
      </section>
    </hw-stack>
  </hw-sidebar>
</hw-container>`
```

The two areas of the sidebar are the navigation and the stack. In the Angular form the navigation carries the attribute that marks the secondary area, and [Sidebar](../components/sidebar.md) places that area first whatever the source order. The width of the browser window, not the width of the example box, decides the steps, so a narrow window shows one column and a wide window three.

## A row with free space

An [Inline](../components/inline.md) keeps its children in one row and wraps them when the row is full. A [Spacer](../components/spacer.md) inside it takes the free space of the row, so the last child stands at the end of the row. The spacer has no content and is decorative.

```html live example=row differences=spacer-vue-layout-attributes
<div class="hw-inline">
  <strong>Request 2041</strong>
  <div class="hw-spacer" aria-hidden="true"></div>
  <button class="hw-button" type="button" data-variant="secondary" data-size="md">Withdraw</button>
</div>
```

```tsx live example=row
<Inline>
  <strong>Request 2041</strong>
  <Spacer aria-hidden="true" />
  <Button variant="secondary">Withdraw</Button>
</Inline>
```

```vue live example=row
<Inline>
  <strong>Request 2041</strong>
  <Spacer aria-hidden="true" />
  <Button variant="secondary">Withdraw</Button>
</Inline>
```

```ts live example=row framework=angular
template: `<hw-inline>
  <strong>Request 2041</strong>
  <hw-spacer />
  <button hwButton variant="secondary">Withdraw</button>
</hw-inline>`
```

In a column the spacer has no free space to take, and its [minimum space](../components/spacer.md#minimum-space) becomes a vertical space between two blocks; the gap of the column stands on both sides of the spacer, so the space between the blocks is the minimum plus two gaps. The page of each component lists the other options, such as the [fluid variant](../components/container.md#fluid) of a container, the [minimum item width](../components/grid.md#minimum-item-width) of a grid and the [side](../components/sidebar.md#side) of a sidebar.
