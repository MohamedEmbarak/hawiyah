# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

The library is a pnpm workspace of seven packages (`@hawiyah/tokens`, `styles`, `core`, `vanilla`, `react`, `vue`, `angular`) that share one version (0.3.0 at the time of writing).

The public guide is being replaced by a small static site in `site/` (Vite + TypeScript), built beside the Angular guide in `guide/`. The Angular guide stays deployed until the owner switches the GitHub Pages workflow. The new site builds its own chrome with `@hawiyah/styles` and `@hawiyah/vanilla`, and renders every example with the published packages pinned at one exact version, never with the workspace sources.

## Users

Front-end developers at Saudi government agencies who build digital platforms that must follow the DGA Platforms Code. They arrive knowing their framework (plain JavaScript, React, Vue or Angular). In the first minutes they want to pick that framework, install, see a component working, and copy code that runs.

## Product Purpose

Hawiyah (هوية) is a UI component library built to comply with the DGA Platforms Code, licensed under Apache 2.0. It gives one stylesheet and four ways of use (vanilla JavaScript, React, Vue, Angular) over 85 components, in Arabic and English.

The guide exists to get a developer going: a short brief, the install for their framework, and one live editor where any component and example can be tried in every framework and combination without leaving the page. Full documentation stays in the Markdown files on GitHub (`docs/components/`, `docs/guides/`), and the guide links to them instead of repeating them.

Success: a developer opens the guide, chooses a component from one dropdown, sees it render in their framework, switches language, direction, mode and density, and copies working code, without navigating away.

## Positioning

One stylesheet shared by four adapters, so the same component looks and behaves the same in vanilla JavaScript, React, Vue and Angular. Language, direction, colour mode, theme and density are independent attributes of any container. The packages hold no built-in strings: the application supplies every word. The DGA Platforms Code palette is the default theme (`dga`, light mode), and it can be customized through `data-hw-theme`, semantic CSS variables and `createThemeVariables()`.

## Operating Context

- Each component page in `docs/components/<id>.md` and `<id>.ar.md` holds live examples as fenced blocks in four frameworks (`html`, `tsx`, `vue`, `ts framework=angular`), in English and Arabic. These are the source of the editor's examples.
- Theme, mode and density are `data-hw-theme` (dga, hawiyah, custom), `data-hw-mode` (light, dark) and `data-hw-density` (comfortable, compact, mobile). `lang` and `dir` are independent of each other.
- The DGA main palette is defined in light mode only. Dark mode is a Hawiyah extension.
- GitHub Pages serves the guide under `/hawiyah/`.

## Capabilities and Constraints

- Describe Hawiyah as built to comply with the DGA Platforms Code, in a formal register. It is not an official DGA product and holds no certification. State compliance evidence and open items; never claim conformance.
- Attribution: developed by the Development Team in the National Platforms Sector, National Information Center.
- Components render from the published `@hawiyah/*` packages at one pinned version.
- The guide adds no CSS that restyles a package component (`hw-` elements are shown as the published stylesheet renders them).
- Arabic and English throughout; logical CSS; keyboard access; visible focus; reduced-motion behaviour.
- Never commit credentials, local absolute paths or real applicant data.

## Brand Commitments

- Logo: the Arabic word هوية in outlined Aref Ruqaa, coloured with Platforms Code variables. Artwork in `brand/assets/` (wordmark, lockups, symbol). No runtime logo-font download.
- The NIC header logo keeps its original colours in light mode; in dark mode it is made white with `filter: brightness(0) invert(1)`.
- The README banner and social preview are repository artwork only, not the logo.

## Evidence on Hand

- 85 components (`components.json`), with English and Arabic pages and live examples in four frameworks (`docs/components/`).
- Twelve guides (`docs/guides/index.json`): getting started, vanilla, React, Vue, Angular, theming, layouts, lifecycle, calendars, accessibility, extending, alignment.
- Compliance evidence and open items: `docs/dga-*.md`, `CHANGELOG.md` (Known defects).
- Brand kit: `brand/`.
- No testimonials, adopters or usage figures exist; none may be invented.

## Product Principles

1. Working code first: every example on screen runs and can be copied as it is.
2. One place to try everything: component, example, framework and combination change in place, never by navigation.
3. The guide is brief; the Markdown on GitHub is the full reference.
4. Arabic first, English equal: both languages and both directions are first-class in every example.
5. Honest compliance: show evidence and open items, never certification.

## Accessibility & Inclusion

WCAG 2.x AA as the DGA Platforms Code requires: contrast in both modes, keyboard operation of every control including the code editor's exit, visible focus, accessible names in both languages, and reduced motion respected.
