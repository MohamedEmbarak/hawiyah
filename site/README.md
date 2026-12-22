# Hawiyah simple guide

This directory holds a short guide to Hawiyah (هوية), a UI component library
built to comply with the DGA Platforms Code. Hawiyah is not an official DGA
product and holds no certification.

The guide has one page and two parts:

- a live editor that fills the page: browse the components and page
  templates by category, or search them by their Arabic or English name or
  a word other libraries use (`src/synonyms.ts`), choose vanilla, React, Vue or
  Angular, in TypeScript or JavaScript (Angular is TypeScript only), edit
  the code, and see the result beside it in Arabic or
  English, right to left or left to right, light or dark, and in each
  density; and
- five steps (install, import the stylesheet, use a component, set
  language and direction, set mode and density) in a drawer that the
  "Getting started" button opens. It opens by itself on a first visit;
  a click outside it, Escape or its close button closes it.

When the drawer closes on a step, rings highlight the editor controls
that the step explains. The full documentation stays in the Markdown
files on GitHub, and the guide links to them.

It opens in Arabic. The DGA palette is the default theme; the theme
link explains how to customize it.

## How it is built

`site/` is a standalone npm project outside the pnpm workspace. It uses
only the published `@hawiyah/*` packages, pinned at one version in
`package.json` and `package-lock.json`.

`scripts/build-runtime.mjs` runs before every dev or build command and
writes these files to `public/` (they are not committed):

- `data/catalog.json` and `data/examples/<id>.json`: every live example
  in `docs/components/<id>.md` and `<id>.ar.md`, for the four frameworks.
  The React, Vue and Angular sources are compiled at build time, so a
  first render needs no compiler in the browser.
- `runtime/modules/`: ES module bundles of React, Vue, Angular and the
  Hawiyah adapters, built by esbuild. The import map in `preview.html`
  points to them.
- `runtime/compilers/`: Sucrase, the Vue SFC compiler and TypeScript.
  The compile worker loads one only when the reader edits an example in
  that framework.
- `runtime/styles/`: the published `@hawiyah/styles` stylesheet, fonts
  and icons, with their license and notice.
- `preview.html` and `runtime/runner.js`: the preview document that
  mounts one example at a time.
- `404.html`: GitHub Pages serves it for every missing address. It sends
  the addresses of the earlier guide in `guide/` on: a component page
  (`/<ar|en>/components/<id>/`) opens that component in the editor, a
  guide or template page opens its Markdown file on GitHub, and any other
  address under `/<ar|en>/` opens this guide in that language.

The page itself (`index.html`, `src/`) uses Hawiyah components for its
own header, controls and alerts, and loads `@hawiyah/vanilla` from the
same runtime module as the preview, so the module downloads once.

## Commands

Use Node 24.

```sh
cd site
npm ci
npm run dev          # http://localhost:5173
npm run typecheck
HAWIYAH_BASE_PATH=/hawiyah/ npm run build   # dist/, for GitHub Pages
npm run preview -- --base /hawiyah/
```

In Git Bash on Windows, put `MSYS_NO_PATHCONV=1` before
`HAWIYAH_BASE_PATH=/hawiyah/`. Otherwise Git Bash rewrites the path.

## Deployment

The Site workflow (`.github/workflows/site.yml`) runs `npm ci`, the
typecheck and the production build under `/hawiyah/` on every change to
`site/`, `docs/components/`, `docs/guides/`, `docs/templates/` or
`components.json`. It checks that every address of the build sits under
`/hawiyah/` and uploads `dist/` as the artifact `site-build`. When a run on
`main` passes, the Pages workflow (`.github/workflows/pages.yml`) checks
that artifact again and deploys it to GitHub Pages without building it
again.

## Motion

Each animation shows a change the reader caused:

- Flipping the direction moves every box in the preview to its mirrored
  position.
- The step ring glides to the controls of the step in view.
- Changing examples crossfades the preview.
- Changing mode or density uses a view transition.

When the system asks for reduced motion, every change happens at once.
