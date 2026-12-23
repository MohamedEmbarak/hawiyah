# Mobile top bar

`MobileTopBar` (React/Vue), `hw-mobile-top-bar` (Angular), and the shared
`.hw-mobile-top-bar` HTML recipe provide page chrome in normal flow. Supply
`title`, optional `subtitle`, `variant="main|internal"` (without it the internal look) and
`headingLevel` (default 1). Choose the level for the surrounding page.

`backHref` provides an explicit destination; `backLabel` (for example
`backLabel="رجوع"`) is then required and names the back link. For a step that has no
address of its own, listen instead: `onBack` in React, `@back` in Vue, `(backRequested)` in Angular. The
bar then has a button, which needs `backLabel` too; what it does is the application's. With both, the
link wins, because it works without a script. `showBackLabel` prints the words beside the arrow.
The curated back icon mirrors in RTL. No history or routing behavior
is assumed. React `leading`/`actions`, Vue named slots, and Angular
`[hwTopBarLeading]`/`[hwTopBarActions]` allow application-owned controls. Leading
content replaces the built-in back control. Use an icon button (`IconButton`, or the class
`hw-icon-button`) for an action without words and give it an accessible name: the bar makes it 44px wide with
a 24px icon. Buttons in the bar have no fill of their own at rest.
Vanilla uses the same semantic header, links and CSS without enhancement; the application
writes `a.hw-mobile-top-bar-back`, or `button.hw-mobile-top-bar-back[data-hw-back]` and listens to it.

```tsx
<MobileTopBar title="طلباتي" subtitle="تابع طلباتك" backHref="/services" backLabel="رجوع"
  actions={<IconButton label="القائمة" onClick={openNavigation}><Icon name="menu-01" /></IconButton>} />
```

Vue uses `<MobileTopBar title="طلباتي" back-href="/services" back-label="رجوع">`
with an `#actions` slot. Angular uses `<hw-mobile-top-bar title="طلباتي"
backHref="/services" backLabel="رجوع"><button hwTopBarActions>…</button></hw-mobile-top-bar>`.
Use one appropriate page heading; embedded demonstrations can set heading level 2.

## Source mapping and adaptations

Decoded Mobile Top Bar set `8335:15376` contains device compositions; the 44px OS
status area is not application UI. Application rows `8335:15397`, `8335:15564`
and `8335:15514` are 58/48/57px. Main title `8335:15565` is 26px bold; internal
title/subtitle `8335:15402`/`8335:15403` are 14px semibold/12px. RTL arrangement
is represented in `8335:15596`.

Hawiyah uses those title roles at a 16px root with semantic theme colors and fonts.
The web header has a 60px minimum, intrinsic height, wrapping actions and 44px
minimum targets instead of source 32px actions. These are explicit accessibility
adaptations. Safe-area padding avoids device cutouts; no OS status area, fixed
device height, sticky positioning or new motion is inferred. Light/dark and
original/custom themes inherit existing semantic colors. Keyboard focus and
forced colors remain visible. This mapping does not claim rendered source parity
or official certification. Hajj is excluded.
