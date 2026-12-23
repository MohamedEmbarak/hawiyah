# @hawiyah/tokens

Semantic tokens for Hawiyah. The default DGA profile maps to the supplied Platforms
Code Foundations snapshot, with primary green `#1B8354`, explicit light/dark
semantic colors, and IBM Plex Sans Arabic. This package does not fetch fonts.
The original Signature palette remains opt-in with `theme: 'hawiyah'`.

```ts
import { tokens, tokenNames, createThemeVariables } from '@hawiyah/tokens';
import type { TokenName, TokenPath, Theme, ColorMode, Density } from '@hawiyah/tokens';
import '@hawiyah/tokens/tokens.css';

tokens.color.primary;      // '#1B8354'
tokenNames.color.primary;  // '--hw-color-primary'

const agencyVariables = createThemeVariables({
  '--hw-color-primary': '#1754a6',
  '--hw-color-primary-hover': '#12458b',
  '--hw-color-on-primary': '#ffffff',
}, { theme: 'custom', mode: 'light', density: 'comfortable' });
```

`createThemeVariables(overrides?, options?)` returns a complete plain object of
all public CSS variables listed by `cssVariableNames`. It has no DOM dependency and is safe during SSR.
Unknown object keys are ignored. Options default to DGA, light, comfortable;
`custom` starts from the DGA profile. Consumers must provide accessible companion colors
when changing a brand. `themes`, `densities`, and `cssVariableNames` are also
exported as immutable typed data. `TokenPath` uses dotted paths such as
`color.primary`; `TokenName` uses complete CSS names.

```html
<html lang="ar" dir="rtl" data-hw-theme="dga" data-hw-mode="light" data-hw-density="auto">
  <!-- The page -->
</html>
```

Theme (`hawiyah | dga | custom`), mode (`light | dark | system`), and density
(`comfortable | compact | mobile | auto`) can each be scoped to a subtree. Locale and direction
remain independent native HTML attributes.

### Light, dark, or as the device says

`data-hw-mode="system"` has the light or the dark colors, as the device asks, and follows the
device while the page is open. It needs no script.

- The default stays `light` on every device: a page that was never looked at in dark does not
  become dark by an update.
- A part of the page with a mode of its own keeps it, for example a light map inside a dark page.
- `createThemeVariables({}, { mode: 'system' })` returns `light-dark()` values. They follow the
  `color-scheme` of the element, so they belong on one with `data-hw-mode="system"`.
- An application writes the two colors of its brand as `light-dark(<light>, <dark>)`. Such a value
  follows all three modes.
- Paper is always light. The dark values stand in `@media screen`.
- The packages store nothing. The application offers the choice and keeps it, best in a cookie, so
  that its server writes the attribute.

Nested themes and modes use CSS `light-dark()` and `color-scheme`, supported by
Chrome/Edge 123+, Firefox 120+, and Safari 17.5+. Older browsers receive light and
explicit dark fallbacks, for `system` through `prefers-color-scheme`, but do not support
every nested combination. Internal
`--hw-palette-*` variables are implementation details. Override the public
`--hw-color-*` variables on a custom theme boundary:

```css
.agency-theme {
  --hw-color-primary: #1754a6;
  --hw-color-primary-hover: #12458b;
  --hw-color-primary-active: #103c78;
  --hw-color-primary-subtle: #eaf2ff;
  --hw-color-primary-subtle-hover: #d6e5ff;
  --hw-color-primary-text: #134585;
  --hw-color-on-primary: #fff;
}
```

The default `:where()` selectors have zero specificity. Consumer classes and
ordinary attribute selectors can override them without `!important`.

## Token groups

| Group | Purpose |
| --- | --- |
| `color` | Surfaces, text, boundaries, brand, semantic feedback, focus, disabled and inverse roles |
| `color.code-*` | Code surface, text, border and ten syntax roles; each is an alias of an existing colour, not a new value |
| `font`, `text`, `weight`, `leading` | Arabic-aware font stack, type scale, font weights and line heights |
| `space`, `radius`, `shadow` | Spacing scale, corners and elevation |
| `control`, `density` | Control heights, inline padding, layout gap and table cell density |
| `duration`, `ease` | Motion timing; component CSS respects reduced motion |
| `focus`, `z`, `content` | Focus ring, stacking levels and content width |

`--hw-color-surface-hover` is the fill of a control or a row under the pointer and of a
read-only field. `--hw-color-surface-muted` equals the surface of a card in the dark DGA
palette, so it is no hover fill. `--hw-color-primary-subtle-hover` is the same step for
what has the fill `--hw-color-primary-subtle`; a brand that sets the one sets the other.
`--hw-color-surface-subtle` is a second name of `--hw-color-surface-hover`, for a grey area
that does not react: a group label, a track, a muted panel. On a grey panel
(`--hw-color-surface-muted`) the fill of a hovered or current row is
`--hw-color-surface-muted-hover`: white in the light DGA palette, one step up in the dark one.
The filled look of a field and of its list has two strengths,
`--hw-color-field-background-lighter` and `--hw-color-field-background-darker`. A
placeholder or a hint in `--hw-color-field-helper` keeps 4.5:1 on both.
The focus ring is 2px wide (`--hw-focus-width`) and stands 2px away from the control
(`--hw-focus-offset`).

## Source and generation

`tokens.json` is the source of truth. It uses DTCG-inspired `$type`, `$value`,
`$description`, and `$extensions` fields. CSS-oriented string values (such as
shadows and dimensions) mean this is **not a claim of full DTCG 2025.10
conformance**. Regenerate `src/generated.ts` and `src/tokens.css` with:

```sh
pnpm --filter @hawiyah/tokens generate
```

A colour whose `$value` is `{color.<name>}` is an alias of another colour in the
same group. It is generated as `var(--hw-color-<name>)` in `tokens.css` and in
the typed export, has no palette slot, and follows its target through themes,
modes and application overrides. An alias must name the same plain colour in
every theme and mode; the generator stops otherwise. The `code-*` colours are
aliases: a Hawiyah mapping with no Platforms Code source of its own
([docs/code-and-prose.md](../../docs/code-and-prose.md)).

`font.mono` lists `"Hawiyah Code Arabic"` after `"IBM Plex Mono"`. That family
exists only when the application loads the opt-in `@hawiyah/styles/fonts.css`
([docs/fonts.md](../../docs/fonts.md)); otherwise browsers skip the name.

Do not edit generated output by hand. The root build regenerates and copies CSS
into the built package. Public tokens are an API: changes should include migration
notes when names or meanings change.

## DGA reference boundary

The mapping is recorded in [reference/dga-foundations.json](reference/dga-foundations.json),
including snapshot hash, export date, source node IDs and explicit adaptations.
An export date is not an official release number. The mapping is independently
implemented and is not a certification or complete component-parity claim.

`theme: 'hawiyah'` preserves the original palette and foundation metrics. Shared
control densities use the reference sizes in both profiles: comfortable defaults
to 40px (`sm`:32px, `lg`:44px), the sizes of the mobile button set, and compact to
32px (`sm`:24px, `lg`:40px), the sizes of the web source. Custom profiles inherit
DGA; callers who need the old palette should explicitly select `hawiyah`.

The shared light subtle-text role uses Neutral/600 so text remains readable on
muted surfaces. Field placeholders retain a separate reference role. Actual input
boundaries use the stronger control-border for contrast; the original field-border
value remains traceable. Review all application content and custom overrides
against the applicable requirements before making a deployment compliance claim.

This Apache-2.0 package is published on npm as a pre-1.0 release, so a minor
version may still rename or revise tokens. Most applications receive it through
`@hawiyah/styles`; install it directly only when code imports the token values:
`npm install @hawiyah/tokens`.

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
transitions while preserving state and focus behavior; a ring that says "busy"
stands still and fades. Override the spinner duration on the root or on an
element with `data-hw-theme`: the styles package builds `--hw-animation-busy`
from it there.
The reference JSON records source nodes and the four-segment spinner mapping;
these values do not establish universal DGA motion or visual parity.
