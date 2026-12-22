---
name: Hawiyah Guide
description: The one-page public guide in site/. The live editor is the page, with the five getting-started steps in a drawer, in the DGA Platforms Code light palette.
colors:
  primary: "#1B8354"
  primary-hover: "#166A45"
  primary-subtle: "#F3FCF6"
  on-primary: "#FFFFFF"
  canvas: "#F9FAFB"
  surface: "#FFFFFF"
  editor-field: "#F3F4F6"
  ink: "#161616"
  ink-muted: "#384250"
  hairline: "#D2D6DB"
  rule-strong: "#6C737F"
  warning: "#B54708"
  danger: "#B42318"
  code-text: "#161616"
  code-keyword: "#93370C"
  code-tag: "#1849A9"
  code-string: "#085D3A"
  code-attribute: "#6F1877"
  code-literal: "#B42318"
  code-comment: "#6C737F"
  code-function: "#0E4F31"
  code-punctuation: "#4D5761"
  code-gutter: "#4D5761"
typography:
  lead:
    fontFamily: "HawiyahRiyal, IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.75
  title:
    fontFamily: "HawiyahRiyal, IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.5
  step-title:
    fontFamily: "HawiyahRiyal, IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "HawiyahRiyal, IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.8
  label:
    fontFamily: "HawiyahRiyal, IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.75
  caption:
    fontFamily: "HawiyahRiyal, IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
  code:
    fontFamily: "HawiyahRiyal, IBM Plex Mono, Hawiyah Code Arabic, SFMono-Regular, Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.7
  editor:
    fontFamily: "HawiyahRiyal, IBM Plex Mono, Hawiyah Code Arabic, SFMono-Regular, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.75
  env:
    fontFamily: "HawiyahRiyal, IBM Plex Mono, Hawiyah Code Arabic, SFMono-Regular, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 2.25
rounded:
  sm: "0.25rem"
  md: "0.5rem"
  lg: "1rem"
  pill: "999px"
spacing:
  space-1: "0.25rem"
  space-2: "0.5rem"
  space-3: "0.75rem"
  space-4: "1rem"
  space-5: "1.25rem"
  space-6: "1.5rem"
  space-8: "2rem"
  space-10: "2.5rem"
  guide-pad: "clamp(1.25rem, 2.6vw, 2.75rem)"
components:
  bench-bar:
    backgroundColor: "{colors.surface}"
    padding: "0.625rem 1rem"
  stage-bar:
    backgroundColor: "{colors.surface}"
    padding: "0.5rem 1rem"
  env-line:
    backgroundColor: "{colors.editor-field}"
    typography: "{typography.env}"
    padding: "0.125rem 0.5rem 0.125rem 1rem"
  code-bar:
    backgroundColor: "{colors.surface}"
    height: "2.75rem"
    padding: "0.375rem 0.75rem 0 1rem"
  code-surface:
    backgroundColor: "{colors.editor-field}"
    textColor: "{colors.code-text}"
    typography: "{typography.editor}"
  guide-count:
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: "0.0625rem 0.5rem"
  picker-key:
    backgroundColor: "{colors.editor-field}"
    textColor: "{colors.ink-muted}"
    rounded: "0.3125rem"
    padding: "0 0.375rem"
    width: "1.5rem"
  picker-panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    width: "50rem"
    height: "32rem"
  picker-tab:
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "2.25rem"
    padding: "0.25rem 0.75rem"
  picker-tab-selected:
    backgroundColor: "{colors.primary-subtle}"
    textColor: "{colors.primary}"
  picker-row:
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "2.5rem"
    padding: "0.25rem 0.625rem"
  picker-row-current:
    textColor: "{colors.primary}"
  splitter:
    backgroundColor: "{colors.surface}"
    width: "0.625rem"
  splitter-grip:
    backgroundColor: "{colors.rule-strong}"
    rounded: "{rounded.pill}"
    width: "0.25rem"
    height: "2.5rem"
  splitter-grip-active:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.pill}"
    width: "0.25rem"
    height: "3.5rem"
  ring:
    rounded: "{rounded.md}"
  step:
    rounded: "{rounded.lg}"
  step-open:
    backgroundColor: "{colors.primary-subtle}"
    rounded: "{rounded.lg}"
  step-trigger:
    typography: "{typography.step-title}"
    padding: "0.625rem 0.75rem"
  step-mark:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    size: "2rem"
  step-mark-open:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    size: "2rem"
  step-body:
    typography: "{typography.body}"
    padding: "0.25rem 0.875rem 1rem"
  command:
    backgroundColor: "{colors.surface}"
    typography: "{typography.code}"
    rounded: "{rounded.md}"
    padding: "0.25rem 0.25rem 0.25rem 0.875rem"
  snippet:
    backgroundColor: "{colors.surface}"
    typography: "{typography.code}"
    rounded: "{rounded.md}"
    padding: "0.75rem 0.875rem"
  inline-code:
    backgroundColor: "{colors.editor-field}"
    rounded: "{rounded.sm}"
    padding: "0.05em 0.35em"
  theme-chip:
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: "0.25rem 0.75rem 0.25rem 0.5rem"
  theme-chip-hover:
    textColor: "{colors.primary}"
    rounded: "{rounded.pill}"
  file-tab:
    textColor: "{colors.ink-muted}"
    typography: "{typography.code}"
    padding: "0 0.875rem"
  file-tab-selected:
    textColor: "{colors.ink}"
  frame-note:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0.375rem 0.75rem"
---

# Design System: Hawiyah Guide

Scope: the one-page public guide in `site/` only. Hawiyah is a component library built to comply with the DGA Platforms Code; it is not an official DGA product and holds no certification. Every `hw-` component on the page (portal header, buttons, inputs, selects, toggle groups, links, badge, alert, dialog and drawer, icons) is styled by the published `@hawiyah/styles` package, pinned at one exact version; this document does not redefine any of it. Color, type and radius values above resolve from that stylesheet's `--hw-*` variables under `data-hw-theme="dga"` and `data-hw-mode="light"`; the page refers to the variables, never the hex. The exceptions are the syntax colors, which are literal in the CodeMirror highlight style and in the container line.

## Overview

**Creative North Star: "The Annotated Workbench"**

The editor is the page. Under the portal header, one workbench fills the viewport: the controls that choose what to show, the settings of the preview container, the container itself written as code, and then the code and its live preview side by side. The five getting-started steps do not compete for that room; they live in a drawer from the start side, opened by the guide button at the head of the bench. A step's button closes the drawer, puts the editor into the state the step explains, and rings the controls it talks about for a few seconds, so the explanation always points at the real tool.

The page is calm and institutional (white bars, gray field, one green) so that the components in the preview carry the visual interest. Density is that of a working tool, not a landing page. The voice is formal, Arabic first and English equal; both directions render from the same logical CSS.

**Key Characteristics:**
- DGA Platforms Code light palette through `--hw-color-*` variables; green is the only accent.
- Editor first: the bench fills the viewport on wide screens; the steps live in a drawer.
- Page-owned chrome is flat hairline structure; the package components provide every control.
- One easing curve for every movement; every motion instant under reduced motion.
- Logical properties throughout; code always reads left to right.

## Colors

One institutional green on white and cool gray, with ink-dark text; a separate muted syntax palette lives only inside the code surfaces.

### Primary
- **Platforms Green** (`primary`): the open step's mark, the selected file tab underline, the ready status dot, the rings, the active splitter grip, the guide button's pulse, the changed-value flash in the container line (at 24%), the editor caret and selection tint, the theme chip's icon. The package's primary button (the guide button) uses it too.
- **Deep Platforms Green** (`primary-hover`): hover state, owned by the package components.
- **Mint Wash** (`primary-subtle`): the background of the open step, whose border is the primary at 28% through `color-mix`.

### Neutral
- **Cool Canvas** (`canvas`): page background; also the preview document's body.
- **White Surface** (`surface`): the bench bar, the settings bar, the code bar, the preview stage, the splitter, the documentation tail, command lines and snippets, step marks at rest.
- **Editor Field** (`editor-field`, `--hw-color-surface-muted`): the bench behind everything, the container line, the code pane, inline code, the `/` key hint, the closed step's hover, the gutter around a phone-width preview (`--code-ground` aliases it).
- **Ink** (`ink`) and **Slate** (`ink-muted`): body text, and secondary text (lead, notes, footer, inactive tabs, chip text, status, the picker's pane heading, category counts and second names).
- **Hairline** (`hairline`) and **Strong Rule** (`rule-strong`): 1px dividers between every bar and pane; the strong rule draws resting step-mark rings, the resting splitter grip, the idle status dot and scrollbars.
- **Amber / Red** (`warning`, `danger`): status dot while loading or running, the edited-file dot; errors, the error line in the editor (danger 9%) and its bold gutter number.

### Code palette
`code-*` colors are the CodeMirror highlight style (keyword brown, tag blue, string green, attribute plum, literal red, italic gray comments, deep-green function names, slate punctuation, pale gutter numbers), all dark enough for AA on the editor field. The container line reuses tag, attribute, string and punctuation. Active line and selection are the primary at 5% and 18%; a matched bracket is primary 16% with a primary 40% outline.

### Named Rules
**The One Green Rule.** The primary is the only accent. It marks position, selection and attention (the open step, the selected tab, the rings, readiness, the guide button's pulse); it is never decoration.

**The Light Chrome Rule.** The guide chrome is light only (`color-scheme: light`): the DGA palette is defined in light mode and is the default. Dark mode exists only inside the preview frame, set by the mode toggle. There is no theme switcher; the theme chip ("DGA، قابلة للتخصيص" / "DGA, customizable") says DGA is the default and links to the theming guide.

## Typography

**Body Font:** IBM Plex Sans Arabic (with IBM Plex Sans, Noto Sans Arabic, system fallbacks), from `--hw-font-sans`
**Mono Font:** IBM Plex Mono (with Hawiyah Code Arabic for Arabic inside code), from `--hw-font-mono`
**Symbol Font:** HawiyahRiyal, the Saudi riyal sign (U+20C1) and nothing else, first in both stacks so the symbol renders in any Hawiyah text; it never sets letters or digits

**Character:** One humanist sans that is equally at home in Arabic and Latin, paired with its mono sibling; hierarchy comes from size and weight 700, never from a second display face. The page has no display headline of its own: the editor's `h1` is visually hidden, and the drawer's heading is the package dialog header.

### Hierarchy
- **Title** (700, 18px, 1.5): the "more documentation" heading in the tail.
- **Step title** (700, 16px, 1.5): the accordion triggers in the drawer.
- **Lead** (400, 15px, 1.75, muted, pretty wrap): the one-sentence brief at the top of the drawer.
- **Body** (400, 16px, 1.8): step prose and the tail's paragraph (max 62ch). The generous line height serves Arabic.
- **Label** (13px): attribution, footer, install command text, the frame note. **Caption** (12px): theme chip, status, the step count pill (600), picker category counts, second names, category pills and key hints, snippet file name.
- **Code** (mono, 13px, 1.7) in commands, snippets and file tabs (500); **Editor** (mono, 14px, 1.75) in the live editor; **Env** (mono, 12px, line box 2.25) in the container line; inline code at 0.84em with a hairline box.

### Named Rules
**The Isolated Code Rule.** Package names, file names and commands stay in Latin script inside code, isolated (`unicode-bidi: isolate`) and left-aligned, so they read correctly inside Arabic sentences. The editor, the container line and compiler messages are always `dir="ltr"`.

## Layout

- **Wide screens (≥64rem):** the workspace is the editor. `.workspace` is a grid of `max(34rem, calc(100dvh - var(--header-h)))` under the portal header; the documentation links and footer (`#tail`) follow below it in normal page flow.
- **The bench** is four rows, each beside what it changes:
  1. **Bench bar:** the guide button, previous, the component picker (grows from 18rem, 12 to 26rem), next, the example select (up to 15rem), and the documentation link pushed to the end.
  2. **Settings bar:** the language, direction, mode and density toggle groups, with a 1rem gap between groups because an unselected segment draws no box.
  3. **Container line:** the preview's root element written as code, the theme chip and a copy button.
  4. **View:** code first on the start side, a vertical splitter, then the preview on the end side, both at full height. The columns are `minmax(20rem, code share) auto minmax(18rem, preview share)`; the preview's share defaults to 50%, ranges 25 to 80%, and is remembered in `localStorage` under `hawiyah.split-columns`.
- **Container queries on the bench:** at ≤56rem the theme chip keeps only its icon; at ≤52rem the documentation link keeps only its icon; at ≤40rem the bench and settings bars wrap and the guide button takes a full row. Text hidden this way stays in the accessible name.
- **Container queries on the code pane:** at ≤60rem the file tabs and the code language switch move to a row of their own under the toolbar, right over the code they switch (a full-width `::after` breaks the rows); at ≤50rem Copy hides its text visually and keeps its icon and file name; at ≤36rem the status keeps its dot and its words stay for screen readers.
- **Below 64rem:** one column. The bench becomes a flex column in this order: bench bar, preview (stage frame `min(34rem, 72svh)`), settings bar (with a top hairline), container line, code (`min(28rem, 70svh)`). The splitter and the rings are hidden. The `/` key hint is hidden without hover or below 40rem.
- **Phones (≤36rem):** the Platforms Code segmented controls take the full width there, so the four preview settings fold behind one row (`.settings-toggle`: a sliders icon, "Preview settings", the current values muted and ellipsed, a chevron that turns over 240ms); it opens with `aria-expanded`. In the code pane the framework and the code language switch take a row each, and the status dot and the copy actions join the file tabs right over the code. The status keeps only its dot.
- **Container line under 50rem of bench:** it wraps between attributes, never inside one, at a line height of 1.75.
- **Touch (`pointer: coarse`):** the small editor buttons (reset, Copy, Copy all, copy the container line) take the package's `md` size, and the theme chip is at least 2.5rem tall.
- **Phone-width examples:** an example written for 390px renders in a column of that width at the full height of the preview, on the editor field, with hairlines on its inline sides.
- **Rhythm:** the `--hw-space-*` scale (0.25 to 2.5rem); the tail's padding uses the fluid `guide-pad`; bar gaps 0.5 to 1rem.

## Elevation & Depth

Flat by default: depth comes from surface contrast (white bars over the gray field) and 1px hairlines. The drawer's elevation and backdrop belong to the package. The page owns two shadows, and both are attention signals, not lift.

### Shadow Vocabulary
- **Ring** (`0 0 0 2px primary, 0 0 0 6px primary 15%`): one around each control the chosen step explains.
- **Guide pulse** (`box-shadow` spreading from `0 0 0 0 primary 55%` to `0 0 0 0.875rem primary 0%` over 1100ms): plays once on the guide button when the drawer closes, to show where the guide lives.

### Named Rules
**The Hairline Rule.** Structure is drawn with 1px `hairline` borders on logical sides (`border-block-end`, `border-inline`), never with shadow.

## Shapes

Soft and consistent: `sm` (0.25rem) for inline code, `md` (0.5rem) for command lines, snippets, the frame note and the rings, `lg` (1rem) for the step card, full pills for the theme chip, the step count and the splitter grip, circles for step marks and status dots. The `/` key hint is a small keycap (0.3125rem radius, 2px bottom border). The file tab's selected indicator is a 2px bar with 2px rounded ends.

## Components

The page places `hw-` elements and never restyles them. Page-owned classes (`.bench*`, `.stage*`, `.env-*`, `.code*`, `.files`, `.file-tab`, `.splitter*`, `.ring*`, `.pick-*`, `.guide-*`, `.step*`, `.command`, `.snippet`, `.theme-chip`, `.frame-note`, `.run-error*`, `.more`, `.foot`, `.tail`) carry the guide's own look. The one exception is the picker's input, which receives inline padding (2.5rem on both sides) to leave room for its icon and key hint.

### Guide button and step count
- A primary `hw-button` at the head of the bench bar, with a list icon, the label "دليل البدء" / "Getting started", and a count pill ("5 خطوات" / "5 steps").
- **Count pill:** caption at 600, pill radius, an outline of `currentColor` at 55% rather than a tint, because a lighter fill under the button's text fails contrast.
- **Pulse:** when the drawer closes, the button plays the guide pulse once (`.is-pointed`, 1100ms on the page ease). Focus returns to it.

### Guide drawer and steps (signature)
- A package Drawer (`hw-dialog hw-drawer`, `data-side="start"`). It opens on a first visit (until `hawiyah.guide` is `seen`), from the guide button, and from the header's "#start" link; a backdrop click, Escape or the close button closes it.
- The five steps are an accordion: one open at a time. A closed step is transparent with a transparent 1px border and an editor-field hover; the open step tints to mint wash with a primary 28% border. Each trigger is a grid of a 2rem mark, the title and a chevron.
- **Marks:** 2rem circles, a strong-rule ring with a muted tabular numeral at rest, primary ring and numeral on hover, filled primary with a white numeral when open. The chevron turns 180° when open.
- **Motion:** tint, border and color over 240ms; the opening body fades in rising 0.25rem over 280ms.
- Step buttons close the drawer first and then act in the editor the reader now sees.

### Rings
- When the drawer closes on a chosen step, one ring appears around each control that step explains (framework, file tabs, picker and example, language and direction with the container line, mode and density with the container line). Each enters from scale 1.08 over 520ms, staggered by 70ms; they stay for about 4.2s, then fade over 400ms.
- Ring shadow, `md` radius, 4px outside the control, no pointer events. Desktop only.
- Positioned with physical `left`/`top` at 0 and the `translate` property from `getBoundingClientRect()` offsets (the entrance animates `transform`): the documented physical exception to logical CSS.

### Component picker
- A search field over a category browser (`site/src/picker.ts`), the guide's table of contents. The field keeps the search icon at the start and a `/` keycap hint at the end (hidden while focused, without hover, or below 40rem); it is a WAI-ARIA combobox whose focus never leaves it while the list follows with `aria-activedescendant`.
- **Panel:** clicking the field or pressing `/` opens a non-modal panel under it, 50rem wide and 32rem tall at most, kept on screen and above the room left under the field. Raised surface, hairline border, `md` radius, `--hw-shadow-lg`. It enters from 0.375rem above with opacity over 140ms and the ease-out curve; reduced motion makes it instant. One height for every category and search, so it never jumps under the pointer.
- **Rail:** a vertical tab list of the categories, each with its count: page templates, then platform components (the Platforms Code's patterns), set apart by a gap from the building blocks (forms, actions, navigation, overlays, feedback, content, data display, disclosure, layout). The selected tab is mint wash with primary text at 600; hover is the editor field.
- **Pane:** a muted caption heading (the category, or the number of results), then the rows: 40px, `sm` radius, a tick slot at the start, the name, and at the end the English name in the Arabic guide. Browsing, a category runs down two columns; the current component carries the tick and primary text at 600. The row Enter would open has the editor-field tint, plus an inset 2px focus ring while the keyboard drives the list.
- **Search:** typing searches every category by Arabic and English names, the API name in words, the category in both languages, and a synonym list (`site/src/synonyms.ts`: other libraries' names and everyday Arabic terms). Case, diacritics, hamza forms, ة/ه and ى/ي, the Arabic article and spaces are folded. Results are ranked in one column, each with its category as a hairline pill; a result found by another word shows that word as its second name. The rail turns into "All results" and the categories with their match counts, and choosing one narrows the results.
- **Keys:** up and down move through the rows, Enter shows the active row (while searching, the top match), Page Up and Page Down change the category, Escape clears the search and then closes. Tab reaches the selected category; arrows, Home and End move between categories, and Enter returns to the field. A footer row of keycaps names these keys where there is hover.
- **Narrow screens** (below 47rem): the panel takes the full width and the full height left under the field, which first scrolls to the top of the screen; the categories become a scrolling row of pill chips over the rows (two columns only where 14rem each fit), and a search keeps only the chips with results.

### Container line
- The preview's root element as live code: `<html lang dir data-hw-theme data-hw-mode data-hw-density>` in the env type on the editor field, colored with the code palette. A changed value flashes primary 24% and fades over 1200ms. The theme chip and a ghost copy button sit at its end.

### Theme chip
- A pill link with a hairline border, muted caption text and a primary icon. On hover the text turns primary and the border primary 45% (160ms). Below a 56rem bench it shows only its icon.

### Splitter
- A 0.625rem white strip with hairlines on both inline sides and a centered 0.25rem pill grip in strong rule. On hover, focus or drag the grip grows from 2.5rem to 3.5rem and turns primary. It is a `separator` with values 25 to 80; arrow keys move it the way they point, Home and End jump to the limits, Enter and double-click reset to 50%. While dragging, the preview iframe ignores the pointer.

### Code bar and file tabs
- A white bar (min 2.75rem) with the framework toggle group (Vanilla, React, Vue, Angular), the file tabs, the code language switch, the status, reset, Copy (with the file name in mono 12px) and Copy all.
- **Code language switch:** a toggle group of TS and JS (TSX and JSX for React) that sets the extension of both files and shows the example in TypeScript or JavaScript. Angular is TypeScript only: its JS segment is disabled, and its tooltip and the group's name say so. The choice is remembered (`hawiyah.script`) and a link ends in `/js` for JavaScript.
- The status fills the room left in its row, so the buttons after it keep to the end, and a long message ends in an ellipsis.
- File tabs are mono 13px at 500, muted at rest, ink when selected, with a primary 2px underline that grows from scaleX(0) over 260ms. A small amber dot marks an edited file.
- The status shows a dot (strong rule idle, primary ready, amber pulsing while loading or running, red on error) and its text.

### Code surface
- CodeMirror on the editor field: line numbers, active-line tint (primary 5%), 2px primary caret, primary 18% selection, bracket match outlined, a focus outline inset on the whole pane. Always `dir="ltr"`. Tab is left to the browser so keyboard users can leave the editor. A compile error marks its line (danger 9% background, bold danger gutter number) until the next edit.

### Preview and errors
- An iframe on the canvas; the example centers within 60rem. Switching examples crossfades (leave 110ms ease-in with a 3px blur; enter 280ms rising 6px). Switching direction mirrors: every box glides from its old place to its mirrored one over 560ms. Mode and density changes use a view transition of 260ms.
- A compile or runtime error rises (320ms) as a danger `hw-alert` over the bottom of the preview, with the compiler message in mono and a "Go to line N" / "اذهب إلى السطر N" button that moves the editor to the marked line.
- A link or form the preview did not follow shows a frame note at the start corner, which fades in over 200ms.

### Command and snippet
- White boxes with a hairline and `md` radius. The command line holds the install command and a ghost copy button; a snippet has a caption with the file name in mono over a hairline, then the code, wrapping rather than scrolling. Always left-aligned.

## Do's and Don'ts

### Do:
- **Do** place `hw-` elements as the published stylesheet renders them, and give the guide's own look only to page-owned classes.
- **Do** reference `--hw-color-*`, `--hw-font-*`, `--hw-radius-*` and `--hw-space-*` variables rather than hex or raw values; syntax colors are the only literals.
- **Do** use the one ease, `cubic-bezier(0.16, 1, 0.3, 1)`, for every movement: rings 520ms, step tint 240ms, step body 280ms, tab underline 260ms, guide pulse 1100ms, value flash 1200ms, preview leave 110ms / enter 280ms, direction mirror 560ms; short color fades use 160ms `ease`. Make each instant under `prefers-reduced-motion`.
- **Do** write logical CSS (`inline`/`block`, `inset-inline-*`); the rings are the only documented physical exception.
- **Do** keep every control beside what it changes, in the bar that owns it.
- **Do** keep the editor first: the bench fills the viewport on wide screens, and teaching content goes in the drawer, not beside the editor.

### Don't:
- **Don't** restyle, override or wrap the look of any `hw-` element from page CSS.
- **Don't** add dark mode or a theme switcher to the guide chrome; dark mode belongs to the preview frame.
- **Don't** introduce a second accent color or a second display face.
- **Don't** use shadow to separate regions; use the white-on-gray contrast and a hairline.
- **Don't** show rings on narrow screens or while the drawer is open.
