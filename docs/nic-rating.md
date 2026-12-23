# NIC rating alignment

Source: the hashed `global.css` snapshot in [NIC web reference](nic-web-reference.md),
CSS 3427–3502. The supplied `master.js` contains no rating/star implementation.
The CSS establishes star presentation and fractional overlays; it does not
establish selection steps, server aggregation, submission or form disclosure.

| Source | Observed value | Hawiyah implementation | Confidence / boundary |
| --- | --- | --- | --- |
| 3427–3434 | Primary stars at 30px; bold numeric score | 30px DGA stars, semantic fill and bold score | High for CSS; the packaged icon `star` is drawn as a mask, with no claim of official font artwork parity |
| 3452–3464 | 30×30px wrapper, 4px physical margin | 30px display cells with 4px logical gap | High; no trailing gap, direction follows `dir` |
| 3470–3480 | Base layer gray-300 (`#d0d5dd`), 200ms color transition | Semantic empty-star token and 200ms input color transition | High; thin contrasting boundary makes the pale stars discernible |
| 3482–3493 | Primary overlay clipped from the physical right; 200ms width transition | Fractional overlay fills from inline start, with 200ms inline-size transition | High for dimensions/timing; LTR fill direction is an intentional adaptation |
| 3436–3450 | Hidden form section and a floating close control | Not imposed on Rating or RatingDisplay | Site-specific form orchestration is not established by the supplied JS |

An isolated Chromium fixture loaded the source stylesheet with network requests
blocked. It confirmed 30px cells, a 15px half-fill, source colors and 200ms
transitions in both directions. It also confirmed that the source overlay stays
physically right-aligned in LTR. This is measured CSS evidence, not live-site
visual parity; official fonts/assets were not redistributed.

## Selection versus aggregate display

`Rating` remains a native radio group. Selection fills the entire preceding
range, hover previews the range without committing, and native arrow keys and
Space select a star, or with `step` 0.5 a half one. Read-only blocks changes while retaining focus; disabled
controls do not participate in form submission. React and Vue support their
existing controlled/uncontrolled APIs and resets; Angular retains its CVA API.
Vanilla radios own values, required validation and reset, with `createRating`
adding read-only guards, change callbacks and a word for the value. Authors supply the
radio values.

`RatingDisplay` is a separate non-interactive aggregate visualization, exported
by React/Vue and as `HwRatingDisplayComponent` by Angular. It has `role="img"` and
one accessible name containing the label and score; decorative stars and the
optional visible number are hidden from assistive technology to avoid repetition.
It does not add radios, focus stops or form values. A score of 3.5 renders three
full stars and one half star. Arbitrary finite fractions are supported, not just
half steps. Vanilla uses the same static `.hw-rating-display`, `.hw-rating-stars`,
`.hw-rating-star`, `.hw-rating-fill` and `.hw-rating-score` composition, without a
controller. Each overlay takes `--hw-rating-fill` as a percentage.

Native components share a finite maximum from 1 to 20 (default/fallback 5).
Values clamp to 0…max, with nonfinite data becoming 0. Display preserves fractions;
inputs round them down to a choice. React's former 10-star cap is expanded
to the common 20-star cap. Core exports `normalizeRatingMax` and
`normalizeRatingValue` for applications composing equivalent vanilla markup.
Normalization does not emit change events merely because props are supplied.

The application supplies every name; digits remain Latin. RatingDisplay takes
`getValueLabel(value, max)` in every adapter, which receives the normalized value
and maximum and returns the whole text alternative; it has no `label`. Rating
takes `getRatingLabel(value, max)` for each option. `showValue=false` hides the
visible score without removing the accessible name. Stars fill from
inline start independently of language, wrap for larger maxima, and never turn
an aggregate display into a clickable input.

## Themes and accessibility adaptations

The DGA profile follows the measured source dimensions/fill/timing. Original
Hawiyah retains its 28px star size and instant state changes. Custom themes can
override `--hw-color-rating-empty`, `--hw-color-rating-fill`,
`--hw-color-rating-outline`, and `--hw-duration-rating`.
Input targets remain larger than the source display cells. Dark mode uses semantic colors; a thin boundary improves pale-star
visibility. Forced colors preserve the display silhouette and fractional fill,
while existing input focus/selection outlines remain visible. Reduced motion
removes color/fill transitions. No official DGA certification is claimed.

Changed on 2026-12-22: the stars of a disabled rating are gray, the selected stars of a
read-only one keep their color on `--hw-color-surface-hover`, and the stars of an invalid
one have a red edge.

Changed on 2026-12-23: in dark mode an empty star is `#4D5761` with an edge in `#9DA4AE`,
so that it is quieter than a chosen one. Before, it was `#F3F4F6`, brighter than the green
of the chosen stars. `--hw-color-rating-pressed` is the color of a pressed star.

The same day the star became a mask of the packaged icon in place of the character `★`,
whose height followed the Arabic font, and a chosen star lost its tinted tile. The three
sizes and the two types of the official text exist as `size` and `variant`. The captured
text names them without measures or colors, so these values are proposals and stay open
until they are read in the official file: 1.25rem for `sm` and 2.5rem for `lg` (30 px, the
measured size, is `md`), and the color of the type `default`, which is the same green as
`brand` today.

## Validation

Twenty-six focused helper, adapter, form, reset and SSR checks pass, including
the existing rating suites in all four adapters. Eight token contrast checks
pass with the new fill and boundary colors. Nine Chromium scenarios pass:
Arabic/English galleries, five React JSX/TSX, Vue JS/TS and Angular TypeScript
editor combinations, and two existing RTL/LTR cumulative-selection regressions.
The browser checks cover 30px/15px geometry, 4px gap, source timing, direction,
controlled updates, required/read-only/disabled behavior, scoped accessibility,
themes, forced-colors focus, reduced motion and narrow viewports. Arabic gallery
and fractional-score screenshots were visually inspected.

Workspace and guide builds pass, including the GitHub Pages base path. Final
clean tarball checks pass ESM/SSR, Angular APF, CSS exports, declarations and
tree shaking. All 33 React editor recipes pass TypeScript checking, all 33
Angular recipes pass strict template checking, and all seven exported
framework/language projects build. This is focused rating validation, not a
fresh exhaustive catalog run or a certification claim.
