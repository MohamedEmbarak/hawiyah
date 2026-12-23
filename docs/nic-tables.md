# NIC table alignment

Source: the hashed `global.css` snapshot recorded in
[NIC web reference](nic-web-reference.md), lines 1770–1886. The stylesheet is
evidence, not a package dependency or a certification of Hawiyah.

| Source | Observed requirement | Hawiyah implementation | Confidence / boundary |
| --- | --- | --- | --- |
| 1770–1792 | Neutral 300 border, 8px radius, separate borders with zero spacing | `hw-table-wrap` owns the single outer border and radius; table remains native and horizontally scrollable | High for values; retaining the wrapper/collapsed internal borders is an adaptation |
| 1805–1838 | Neutral 100 header; 48px cells; 8px vertical and 16px horizontal padding; direct header text regular | DGA/custom table profile, logical separators between header cells, 16px body/header text and weight 400 headers | High; default source font is 16px at CSS 427–437 |
| 1825–1833 | Header spans 12px/18px, weight 500, Neutral 700 | Optional class `hw-table-heading-compact` on the text of a heading | High; not imposed on arbitrary spans or every header |
| 1840–1852 | Odd resting rows white; odd hover Gray 50 `#f5f5f6`, even hover Neutral 100 `#f3f4f6` | White table surface and two semantic hover tokens | High in light mode; dark hover uses readable Neutral 700 rather than fixed light surfaces |
| 1855–1886 | Body cell height/padding and logical edge cleanup | Shared cell rules apply equally to `td` and semantic row-header `th`; avoid duplicate outer separators | High for geometry; row-header treatment is an accessibility adaptation |
| 1795–1802 and Bootstrap variables | Source clears odd stripe accents; complete stripe/separator painting depends on other loaded styles | The `striped` even rows and the lines of `dividers` are explicit Hawiyah extensions | Do not claim pixel parity with the combined site styles |

An isolated Chromium fixture loaded only the supplied stylesheet, blocked
network requests and measured RTL/LTR tables both with and without an explicit
border-box reset. Both produced 48px cells, 8px/16px padding, an 8px radius,
16px regular direct headings and the two stated hover colors. A nested heading
span measured 12px/18px at weight 500. This is rendered-property evidence;
official fonts/assets and the live site's full Bootstrap/custom cascade were
not reproduced, so it is not a visual-parity claim.

## Public composition and adapter parity

React, Vue and Angular draw one markup from the same options; a vanilla page writes
it, and `createDataTable` adds the behaviour. `Table` shows rows. `DataTable` also
sorts them, lets the reader choose them and opens their details. The top of
`packages/styles/src/components/table.css` and `data-table.css` holds the markup.

| Part | React, Vue, Angular | Vanilla |
| --- | --- | --- |
| Rows of 40, 48 or 56px | `size="sm\|md\|lg"` | `data-size` on the table |
| Even rows in grey | `variant="striped"` | `data-variant` on the table |
| Lines between the cells | `dividers="rows\|columns\|grid\|none"` | `data-dividers` on the table |
| No border and no surface | `container` set to false | `data-container="false"` on the area |
| Widths that hold | `layout="fixed"`, `width` and `minWidth` of a column | `data-layout="fixed"`, `--hw-table-column-size` on a `col`, `--hw-table-column-min-size` on a `th` |
| A height of its own | `maxHeight` | `data-max-height="true"` with `--hw-table-max-block-size` on the area |
| Header, totals, first or last column that stay in view | `stickyHeader`, `stickyFooter`, `sticky` of a column | `data-sticky-header`, `data-sticky-footer`, `data-sticky="start\|end"` on the cells |
| Rows as blocks on a small screen | `responsive="stack"`, `stackAt` | `data-responsive="stack"`, `data-stack-at` on the area |

The 48px minimum comes from the source; 40px and 56px are the compact and the
spacious row of the Platforms Code. Content, wrapping and controls may require
taller cells. The original Hawiyah profile keeps its typography and spacing. Custom
themes can override `--hw-color-table-row-hover` and
`--hw-color-table-row-hover-odd`. A chosen row stays visible on hover, also with
stripes. Sorted and hovered headings take the contrast-tested link color: the
previous green measured only 4.31:1 on the gray header.

Decisions, each the same in the four adapters:

- **The scrolling area is a tab stop only while it hides something.** Then it is a
  `region` named by the caption, and a shadow stands at each side behind which there
  is more. A table that fits adds no stop for the keyboard. The markup carries all
  three attributes until the area has been measured, so a page without script can
  scroll it. Through 0.3 the area was a tab stop at all times.
- **Figures stand at the right edge in both directions** (`numeric`), because digits
  run from left to right in Arabic too; the units then stand under each other. The
  label of the column ends at the same edge, with its arrow before it.
- **The heading of a row wraps** and keeps 8rem; `nowrap` keeps it on one line.
- **A missing value says so.** A cell without a value is empty, or shows
  `missingMessage` in the muted color. A dash says nothing to a screen reader.
- **Stacked rows keep their meaning.** Below `stackAt` (40, 48 or 64rem, measured on
  the table and not on the page) each row is a block with its heading as the title and
  a visible label before each value. The browser drops the roles of a table that is no
  table for it any more, so the markup writes them. The sort buttons and the box for
  all rows stay above the blocks.
- **Nothing that stays in view covers a control with the focus.** The area keeps the
  measured sizes free while the browser scrolls. Below 30rem of the table the columns
  scroll with the others, and below 30rem of the window, as at 400 percent zoom, the
  header does too.
- **A row is never a control.** `clickableRows` passes a press in the row to the link
  in its row header cell, which stays what the keyboard and a screen reader use.
- **A choice belongs to keys, not to positions.** `rowKey` is required with a choice
  or with details, and the keys of rows on other pages stay chosen.
- **The table has no text of its own.** It asks for `emptyMessage` (or the content for
  a table without rows) and, when a column is sortable, for `locale`, which the
  provider can give. Without a locale the rows keep their source order, and a warning
  is written in development. With `sortMode="server"` no locale is needed.

Rows that the application writes itself: native children in React and Vue, the
directives `hwTableWrap` and `hwTable` in Angular, and the plain markup in vanilla.
`data-hw="data-table"` on the area (or `createDataTable`) also serves a table without
sort buttons: it measures the area and takes the tab stop away while nothing is hidden.

The arrows of a sort heading are icons in new markup. A heading with
`<span class="hw-table-sort-icon" aria-hidden="true"></span>` still works; its arrows
follow the `aria-sort` of the header. This is a Hawiyah sorting extension, not an
inferred NIC JavaScript requirement.

The source's 10ms `transition: all` is not copied; row colors change directly,
without introducing motion or reducing keyboard focus visibility. Forced colors
retain visible borders, focus and selection. Calendar tables are outside these
selectors; calendar conversion and stored ISO dates are unchanged.

## Boundaries

- A header that stays at the top of the page (`stickyHeader` without `maxHeight`) works
  while the table fits its width: an area that scrolls sideways cannot hold a header for
  the page. Give such a table `maxHeight`, or fewer columns.
- That header stands below the sticky header of the page, whose height is
  `--hw-sticky-offset`. `--hw-table-sticky-offset` gives another place, below a bar of the
  application that does not write its height there.
- Sorting on a server: the table reports what was asked for and shows the order it is
  given. Fetching, paging and the totals belong to the application.
- The tables do not edit cells, do not draw only the visible part of thousands of rows
  and are no spreadsheet for the arrow keys.

## Verification scope

`tests/table-cases.test.ts` runs the same cases in the four adapters: the markup, the
column options, the three kinds of sort, the choice across pages with a form, details,
groups, totals, loading and missing values. `packages/core/test/table.test.ts` holds the
calculations and `packages/styles/test/table.test.ts` the rules that must agree.
`tests/host/table.spec.ts` and `tests/host/data-table.spec.ts` measure the result in
Chromium, Firefox and WebKit: contrast in light and dark, both directions, 320px,
forced colors, the parts that stay in view, the focus beneath them, print, and the
accessibility rules of axe. `tests/browser/nic-tables.spec.ts` keeps the measured
source geometry.

Open: a person has to try the stacked table and the row link with VoiceOver and
TalkBack on a phone, and the values above have to be compared with the current file of
the Platforms Code.
