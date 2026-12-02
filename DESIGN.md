---
name: Hawiyah Guide
description: The one-page public guide in site/ — five steps beside one live editor, in the DGA Platforms Code light palette.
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
  display:
    fontFamily: "IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "clamp(1.625rem, 1.1rem + 1.3vw, 2.125rem)"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  lead:
    fontFamily: "IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.75
  title:
    fontFamily: "IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.8
  label:
    fontFamily: "IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.75
  caption:
    fontFamily: "IBM Plex Sans Arabic, IBM Plex Sans, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
  code:
    fontFamily: "IBM Plex Mono, Hawiyah Code Arabic, SFMono-Regular, Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.7
  editor:
    fontFamily: "IBM Plex Mono, Hawiyah Code Arabic, SFMono-Regular, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.75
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
  step:
    rounded: "{rounded.lg}"
    padding: "1rem 1.25rem 1.25rem 0.75rem"
  step-active:
    backgroundColor: "{colors.primary-subtle}"
    rounded: "{rounded.lg}"
  step-mark:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    size: "2.25rem"
  step-mark-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    size: "2.25rem"
  step-mark-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    size: "2.25rem"
  command:
    backgroundColor: "{colors.editor-field}"
    typography: "{typography.code}"
    rounded: "{rounded.md}"
    padding: "0.25rem 0.25rem 0.25rem 0.875rem"
  snippet:
    backgroundColor: "{colors.editor-field}"
    typography: "{typography.code}"
    rounded: "{rounded.md}"
    padding: "0.75rem 0.875rem"
  inline-code:
    backgroundColor: "{colors.editor-field}"
    rounded: "{rounded.sm}"
    padding: "0.05em 0.35em"
  theme-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: "0.25rem 0.75rem 0.25rem 0.5rem"
  theme-chip-hinted:
    backgroundColor: "{colors.primary-subtle}"
    textColor: "{colors.primary}"
    rounded: "{rounded.pill}"
  file-tab:
    textColor: "{colors.ink-muted}"
    typography: "{typography.code}"
    padding: "0 0.875rem"
  file-tab-selected:
    textColor: "{colors.ink}"
  editor-bar:
    backgroundColor: "{colors.surface}"
    padding: "0.75rem 1rem 0.875rem"
  code-surface:
    backgroundColor: "{colors.editor-field}"
    textColor: "{colors.code-text}"
    typography: "{typography.editor}"
---

# Design System: Hawiyah Guide

Scope: the one-page public guide in `site/` only. Every `hw-` component on the page (portal header, buttons, selects, toggle groups, links, badge, alert, icons) is styled by the published `@hawiyah/styles` package, pinned at one exact version; this document does not redefine any of it. Color, type and radius values above resolve from that stylesheet's `--hw-*` variables under `data-hw-theme="dga"` and `data-hw-mode="light"`; the page refers to the variables, never the hex.

## Overview

**Creative North Star: "The Annotated Workbench"**

A reading column of five steps stands beside one live editor, and the step being read operates the bench: it puts the editor into the state the step explains and draws a green ring around the control it is talking about. The page is calm and institutional (white column, gray field, one green) so that the components in the preview carry the visual interest. Nothing on the page competes with the preview.

Density is that of a working tool, not a landing page: on wide screens the whole page is one viewport-tall app shell, with the guide column scrolling by itself and the editor fixed beside it. The voice is formal, Arabic first and English equal; both directions render from the same logical CSS.

**Key Characteristics:**
- DGA Platforms Code light palette through `--hw-color-*` variables; green is the only accent.
- Page-owned chrome is flat hairline structure; the package components provide every control.
- One easing curve for every page motion; every motion instant under reduced motion.
- Logical properties throughout; code always reads left to right.

## Colors

One institutional green on white and cool gray, with ink-dark text; a separate muted syntax palette lives only inside the code surfaces.

### Primary
- **Platforms Green** (`primary`): the step rail's active mark, the done-step marks' outline and numeral, the selected file tab underline, the ready status dot, the halo ring, the editor caret and selection tint, the theme chip's icon. The package's own primary button uses it too.
- **Deep Platforms Green** (`primary-hover`): hover state, owned by the package components.
- **Mint Wash** (`primary-subtle`): the background of the step in view and of the hinted theme chip. Its border is the primary at 28% (step) or 45% (chip) through `color-mix`.

### Neutral
- **Cool Canvas** (`canvas`): page background behind the shell; also the preview document's body.
- **White Surface** (`surface`): guide column, all three editor bars, the preview stage, step marks at rest.
- **Editor Field** (`editor-field`, `--hw-color-surface-muted`): the bench, the code pane, command lines, snippets, inline code (`--code-ground` aliases it).
- **Ink** (`ink`) and **Slate** (`ink-muted`): body text, and secondary text (lead, notes, footer, inactive tabs, chip text).
- **Hairline** (`hairline`) and **Strong Rule** (`rule-strong`): 1px dividers between every bar, column and section, and the 2px step rail line; the strong rule draws resting step-mark rings and scrollbars.
- **Amber / Red** (`warning`, `danger`): status dot while running, the edited-file dot, and errors.

### Code palette
`code-*` colors are the CodeMirror highlight style (keyword brown, tag blue, string green, attribute plum, literal red, italic gray comments, deep-green function names, slate punctuation, pale gutter numbers), all dark enough for AA on the editor field. Active line and selection are the primary at 5% and 18%.

### Named Rules
**The One Green Rule.** The primary is the only accent. It marks position and selection (the step in view, the selected tab, the halo, readiness); it is never decoration.

**The Light Chrome Rule.** The guide chrome is light only (`color-scheme: light`): the DGA palette is defined in light mode and is the default. Dark mode exists only inside the preview frame, set by the mode toggle. There is no theme switcher; the theme chip says DGA is the default and links to the theming guide.

## Typography

**Body Font:** IBM Plex Sans Arabic (with IBM Plex Sans, Noto Sans Arabic, system fallbacks), from `--hw-font-sans`
**Mono Font:** IBM Plex Mono (with Hawiyah Code Arabic for Arabic inside code), from `--hw-font-mono`

**Character:** One humanist sans that is equally at home in Arabic and Latin, paired with its mono sibling; hierarchy comes from size and weight 700, never from a second display face.

### Hierarchy
- **Display** (700, fluid 26 to 34px, 1.3, -0.01em, balanced wrap): the guide's one headline.
- **Lead** (400, 17px, 1.75, max 60ch, muted): the one-sentence brief under the headline.
- **Title** (700, 18px, 1.5): step titles and the "more documentation" heading.
- **Body** (400, 16px, 1.8, max 62ch): step prose. The generous line height serves Arabic.
- **Label** (13px): attribution, footer, install command text. **Caption** (12px): theme chip, status, snippet file name.
- **Code** (mono, 13px, 1.7) in commands and snippets; **Editor** (mono, 14px, 1.75) in the live editor; inline code at 0.84em with a hairline box.

### Named Rules
**The Isolated Code Rule.** Package names, file names and commands stay in Latin script inside code, isolated (`unicode-bidi: isolate`) and left-aligned, so they read correctly inside Arabic sentences.

## Layout

- **Desktop (≥64rem):** an app shell. `.app` is exactly 100dvh with `overflow: clip` (nothing may scroll the shell, not even `scrollIntoView`). Two columns: the guide at `minmax(22rem, min(34rem, 36vw))`, which scrolls on its own with contained overscroll, and the bench filling the rest.
- **The bench** is three bars, each beside what it changes: the component bar (component select with previous/next, example select, documentation link, theme chip); the preview settings bar on top of the preview (language, direction, mode, density); the code bar (framework switch, file tabs, status, reset, Copy) on top of the code. Preview over code at 1.2fr : 1fr, each at least 12rem.
- **Below 64rem:** one column in reading order: guide, then editor (preview 22rem tall, code `min(28rem, 70svh)`), then the tail (documentation links and footer). On desktop the tail closes the guide column instead; script moves it so reading order always equals visual order. The halo is hidden; each step shows its own framework switch and "show it" button.
- **Below 40rem:** step marks shrink from 2.25rem to 2rem and step padding tightens.
- **Code pane under 49rem (container query):** Copy keeps its icon and hides its text visually, keeping its accessible name.
- **Rhythm:** the `--hw-space-*` scale (0.25 to 2.5rem); guide padding is fluid `clamp(1.25rem, 2.6vw, 2.75rem)`; bar gaps 0.5 to 1.25rem, with a wide gap between toggle groups because an unselected segment draws no box.
- **Step tracking:** the active step is the last one whose top has passed a reading line at 40% of the guide's height (window height when stacked). Steps before it are marked done.

## Elevation & Depth

Flat by default: depth comes from surface contrast (white bars over the gray field) and 1px hairlines. Shadows appear in three small places only.

### Shadow Vocabulary
- **Chip lift** (`0 1px 2px rgb(16 24 40 / 0.06)`): the theme chip at rest, so it reads as a link rather than a label.
- **Device frame** (`0 12px 32px rgb(16 24 40 / 0.08), 0 2px 6px rgb(16 24 40 / 0.05)`): the 390px phone frame that holds an example written for a phone width.
- **Focus rings as shadow** (`0 0 0 2px primary, 0 0 0 6px primary 16%` for the halo; `0 0 0 4px primary 14%` for the hinted chip): rings, not lift.

### Named Rules
**The Hairline Rule.** Structure is drawn with 1px `hairline` borders on logical sides (`border-block-end`, `border-inline-end`), never with shadow.

## Shapes

Soft and consistent: `sm` (0.25rem) for inline code, `md` (0.5rem) for command lines and snippets, `lg` (1rem) for the step card and the halo, a full pill for the theme chip, circles for step marks and status dots, and 1.25rem for the phone frame. The file tab's selected indicator is a 2px bar with 2px rounded ends.

## Components

The page places `hw-` elements and never restyles them. Page-owned classes (`.guide`, `.step*`, `.bench*`, `.stage*`, `.code*`, `.halo`, `.theme-chip`, `.command`, `.snippet`, `.more`, `.foot`, `.tail`) carry the guide's own look.

### Step rail
- **Shape:** a 2px hairline rail runs through 2.25rem circular marks; each step is a transparent-bordered card (`lg` radius).
- **States:** at rest the mark is a strong-rule ring with a muted numeral; the step in view tints to mint wash with a primary 28% border, and its mark fills primary with a white numeral at scale 1.06; steps already passed keep a primary ring and primary numeral. `aria-current="step"` marks the active one.
- **Motion:** background, border, color and scale over 320ms on the page ease.

### Halo (signature)
- One ring that glides to the control the step in view explains (framework switch, file tabs, component and example selects, language and direction, mode and density), 6px outside the union of their boxes.
- 2px primary ring plus a 6px primary 16% spread, `lg` radius, no pointer events. Glides over 520ms; on first appearance it places itself first, then fades in (240ms). On a new step it pulses once: an outline closing from 10px to 2px over 900ms (380ms delay when gliding).
- Desktop only. Positioned with physical `left`/`top` and a translate, because it is placed from `getBoundingClientRect()` offsets: the one physical exception to logical CSS.

### Theme chip
- Pill, white, muted caption text, chip lift; primary icon. On hover, and while step 5 is in view (`is-hinted`), text turns primary, border primary 45%, and when hinted the background tints mint with a 4px soft ring.

### Command and snippet
- Editor-field boxes with a hairline and `md` radius. The command line holds the install command and a ghost copy button; a snippet has a white caption bar with the file name in mono, then the code. Always left-aligned.

### Editor bars and file tabs
- Bars are white with a hairline bottom. File tabs are mono 13px, muted at rest, ink when selected, with a primary 2px underline that grows from scaleX(0) over 260ms. A small amber dot marks an edited file. The status shows a dot (primary ready, amber pulsing while running, red on error) and tabular figures.

### Code surface
- CodeMirror on the editor field: line numbers, active-line tint (primary 5%), 2px primary caret, primary 18% selection, bracket match outlined. Always `dir="ltr"`. Tab is left to the browser so keyboard users can leave the editor.

### Preview frame
- An iframe on the canvas; the example centers within 60rem. Switching examples crossfades (leave 110ms ease-in with a 3px blur; enter 280ms rising 6px). Switching direction mirrors: every box glides from its old place to its mirrored one over 560ms (a FLIP measured against each parent). Mode and density changes use a view transition of 260ms. All on the page ease, all instant under reduced motion.

## Do's and Don'ts

### Do:
- **Do** place `hw-` elements as the published stylesheet renders them, and give the guide's own look only to page-owned classes.
- **Do** reference `--hw-color-*`, `--hw-font-*`, `--hw-radius-*` and `--hw-space-*` variables rather than hex or raw values.
- **Do** use the one ease, `cubic-bezier(0.16, 1, 0.3, 1)`, for every page motion: halo glide 520ms, step tint 320ms, tab underline 260ms, preview leave 110ms / enter 280ms, direction mirror 560ms; and make each instant under `prefers-reduced-motion`.
- **Do** write logical CSS (`inline`/`block`, `inset-inline-*`); the halo is the only documented physical exception.
- **Do** keep every new control beside what it changes, in the bar that owns it.
- **Do** keep reading order equal to visual order at every width.

### Don't:
- **Don't** restyle, override or wrap the look of any `hw-` element from page CSS.
- **Don't** add dark mode or a theme switcher to the guide chrome; dark mode belongs to the preview frame.
- **Don't** introduce a second accent color or a second display face.
- **Don't** use shadow to separate regions; use the white-on-gray contrast and a hairline.
- **Don't** let anything scroll the desktop shell; only the guide column and the code and preview panes scroll.
