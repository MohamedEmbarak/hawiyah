# NIC badges and status labels

Source: the hashed `global.css` snapshot in [NIC web reference](nic-web-reference.md),
lines 3018–3153. It supplies design evidence, not a runtime dependency or official
certification. No official artwork or fonts were copied for this change.

| Source | Observed value | Hawiyah implementation | Confidence / boundary |
| --- | --- | --- | --- |
| 3018–3026 | Wrapping groups, 8px gap | Optional `hw-badges` grouping class | High |
| 3029–3052 | 12px/18px medium type, 8px horizontal padding, 4px radius, 1px border, 32px minimum width | DGA/custom `hw-badge` soft/default profile | High; border-box minimum width avoids dependence on an application reset |
| 3043–3051 | `height: 24px` is overridden by later `height: max-content` | Single-line soft badges measure 20px; content may wrap and grow | High; source cascade was rendered, not inferred from the first height declaration |
| 3054–3079 | Five semantic background/text/border palettes | `neutral`, `info`, `success`, `warning`, `danger` map to source default/info/success/warning/error | High for the supplied light palette; dark mode is a contrast-tested adaptation |
| 3091–3153 | Pill status, 24px height, 10px dot, 8px gap, no border | `data-variant="dot"`; 24px minimum height allows wrapped labels | High for single-line geometry; minimum instead of fixed height is an accessibility adaptation |
| 3111–3117 | Neutral dot `#4D5761`; other dots match text | Decorative pseudo-element with semantic dot color | High; visible text carries status meaning |

Light-mode values:

| Tone | Text | Background | Border |
| --- | --- | --- | --- |
| Neutral | `#1F2A37` | `#F9FAFB` | `#E5E7EB` |
| Info | `#1849A9` | `#EFF8FF` | `#B2DDFF` |
| Success | `#085D3A` | `#ECFDF3` | `#ABEFC6` |
| Warning | `#93370C` | `#FFFAEB` | `#FEDF89` |
| Danger | `#912018` | `#FECDCA` | `#FECDCA` |

An isolated Chromium fixture loaded the supplied CSS, blocked network requests,
and measured all five badges and status labels in RTL/LTR, with and without a
border-box reset. Both measured 20px badge height, 24px status height, the stated
padding, radius, colors and 10px dots. Official font files and the live site's
complete CSS stack were not loaded; these measurements do not establish full
visual parity. A named medium source font maps to Hawiyah's bundled medium weight.

## Usage and intentional adaptations

React/Vue `Badge` and Angular `hw-badge` accept `tone`,
`variant="soft|neutral|outline|inverted|ghost|dot"`, `icon` and `iconEnd`. Vanilla uses the corresponding `data-tone` and
`data-variant` attributes on a `span`. React/Vue continue accepting native data
attributes; a typed `variant` takes precedence. In Angular the `hw-badge` host is
the badge itself (`hw-badge.hw-badge`), so `class`, `id` and ARIA attributes
written on it sit on the styled element, and `data-tone` / `data-variant` are
written only when the input is given. Badge is static content: it
does not add a button role, keyboard stop, live region or hover/click effect.
For changing status announcements, applications can supply a separate live
region. Never communicate status by color or a dot alone.

```html
<div class="hw-badges">
  <span class="hw-badge" data-tone="success">تم حفظ الطلب</span>
  <span class="hw-badge" data-tone="info" data-variant="dot">قيد المراجعة</span>
  <span class="hw-badge" data-tone="primary" data-variant="outline"><span class="hw-icon" data-icon="link-square-02" aria-hidden="true"></span>يفتح الموقع</span>
</div>
```

An icon is decoration of 16px beside the text and never stands alone.

The Platforms Code page of the tags has five styles, which the page of the NIC does
not: outline, neutral, inverted and ghost stand beside the soft one, and `primary`
is the tone of the brand. They take their colors from those of the tone, and the
text of each reaches 4.5:1 on a card and on the page in both themes and modes
(`packages/styles/test/badge.test.ts`). Source default-badge margins are represented by the
consistent group gap, rather than giving only neutral badges extra margins.
Status labels can grow when text wraps; the dot never shrinks. Long labels can
wrap inside narrow containers. Badges are informational, so their heights are
not interactive touch-target sizes.

Original Hawiyah keeps its pill geometry, transparent borders, 6px dots and
palette. Dark mode uses readable existing status colors; its soft borders use
the tone color. Custom themes inherit DGA geometry and can override
`--hw-color-badge-{tone}-text`, `--hw-color-badge-{tone}-background`,
`--hw-color-badge-{tone}-border` and `--hw-color-badge-neutral-dot`.
`--hw-tone` and `--hw-tone-bg` carry these colors inside the component and are private.
Forced colors gives every variant system text and a border and preserves the decorative dot.
No animation, calendar calculations or interactive input behavior changes.

The first five tones and three variants appear in the guide's ready examples and
native React/Vue/Angular editor projects, with imports and localized labels.
The vanilla main preview shows all five tones; its ready gallery covers all
three variants.

## Validation — 2026-11-03

Seven focused Chromium scenarios pass: vanilla Arabic/English galleries and
React JSX/TSX, Vue JavaScript/TypeScript and Angular TypeScript editor previews.
They cover all 15 tone/variant combinations, source geometry/colors, static hover
presentation, narrow layouts, multiline labels, original/custom theme isolation,
forced colors and scoped light/dark axe checks. The Arabic gallery screenshot
was visually inspected. These are focused badge checks, not full-site parity.

The dark-mode test fixture explicitly paints its semantic surface; changing only
text tokens on a transparent container above a white page is not a dark surface.
Rendering assertions are batched to avoid an Angular test timeout from repeated
browser round trips; the same geometry/color assertions remain in place.

All eight token contrast checks pass, including badge text on its background and
outline text on the supported surfaces. Six token-theme tests and 46 native
adapter regression tests pass. Package, guide and native example builds pass,
including the `/hawiyah/` guide base path. Clean tarballs pass ESM/SSR, Angular APF,
CSS imports, declarations and tree-shaking checks. All 31 React recipes pass
TypeScript checking, all 31 Angular recipes pass strict templates, and all seven
exported framework/language project combinations build. Nothing was published
to npm, and the broader alignment assessment remains open.
