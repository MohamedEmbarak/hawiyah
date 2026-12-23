# Public source, guide, and package releases

Hawiyah is available from [MohamedEmbarak/hawiyah](https://github.com/MohamedEmbarak/hawiyah)
as a **0.4 source preview**, with a guide at
[GitHub Pages](https://mohamedembarak.github.io/hawiyah/). Original project code,
documentation, and artwork use [Apache License 2.0](../LICENSE). Bundled fonts
and calendar reference data retain their own licenses and attribution; see
[NOTICE](../NOTICE) and their adjacent third-party notices.

**Version 0.4.0 is on npm with the `latest` dist-tag.** The
public guide documents 0.4.0. 0.2.0 was the first registry release of
all seven `@hawiyah/*` packages. These are pre-1.0 releases: a minor version may still change
APIs, and publication is not a production-readiness or DGA certification claim.

```sh
npm install @hawiyah/styles @hawiyah/react   # or vanilla, vue, angular
```

The source manifests keep `private: true`, so running `npm publish` inside a
package directory fails. Releases go through one script that publishes the
same tarballs the package check verified.

## The public guide

The guide is one page: five short steps to install and use the packages, beside
a live editor that runs any example of the 97 components in vanilla JavaScript,
React, Vue or Angular, in Arabic or English, either direction, light or dark
mode, and each density. Its source is `site/` (Vite, outside the pnpm
workspace); it installs the published `@hawiyah/*` packages at the version it
pins, never the workspace sources, and reads its examples from
`docs/components/`. The component pages, guides and templates stay in Markdown
under `docs/`, and the guide links to them. [site/README.md](../site/README.md)
describes its commands.

The earlier Angular guide in `guide/`, with a page for each component, guide
and template, is no longer deployed. The
[Guide workflow](../.github/workflows/guide.yml) builds and checks it when it is
started by hand;
[guide/README.md](../guide/README.md) describes its checks. The guide in
`apps/playground` remains a local development entry point.

GitHub Pages serves this project beneath `/hawiyah/`. A deployment must use that
base path for scripts, styles, images, fonts and the preview frame. The
documentation site does not perform npm publication. Its `404.html` sends the
addresses of the earlier guide on to the new one: a component page opens that
component in the editor, and a guide or template page opens its Markdown file
on GitHub.

The [Site workflow](../.github/workflows/site.yml) checks and builds the guide
on every change to its inputs (`site/`, `docs/components/`, `docs/guides/`,
`docs/templates/` and `components.json`):

```sh
cd site
npm ci
npm run typecheck
HAWIYAH_BASE_PATH=/hawiyah/ npm run build
```

It then checks that every address of the build sits under `/hawiyah/`. The
[Pages workflow](../.github/workflows/pages.yml) runs when a run of the Site
workflow on `main` has passed, checks the build again, and deploys that run's
build output through GitHub Pages without building it again.

## Continuous integration

The [CI workflow](../.github/workflows/ci.yml) runs on every branch push and
pull request, with read-only repository permissions; a newer run on the same ref
cancels the older one. Every job installs with the pinned pnpm and Node.js 24,
builds the packages with `pnpm build:packages`, and then runs its own part at the
same time as the others:

| Job | What it runs |
|---|---|
| `check` | `pnpm test`, `pnpm typecheck:playground` and `pnpm typecheck:fixtures` |
| `packages` | `pnpm check:packages`, `node scripts/check-next.mjs` (a Next.js application with the packed React package), then `pnpm check:packages --minimum` |
| `browser` | `node scripts/prepare-demo.mjs` and `pnpm test:browser`, in six parts |
| `engines` | `pnpm test:host` in Chromium, in Firefox and in WebKit (`HAWIYAH_HOST_BROWSERS`), each in two parts |
| `frameworks` | `pnpm test:portals` and `node tests/browser/framework-calendars.mjs` on the built React, Vue and Angular example applications |

A browser test that fails is named on the page of the run.

It deploys and publishes nothing. The publish workflow runs all of it on the
tagged commit and publishes only when it passes. The Pages workflow waits for
the Site workflow only, so check the CI result before merging to `main`.

## Package contents

`pnpm build:packages` deletes each package's `dist` before building it, so a
file removed from the sources cannot survive in a later tarball, and records
what the clean build wrote (path and SHA-256) under
`.artifacts/build-manifest/`. Packages build in dependency order and nothing
else writes into a package's `dist`, so no file needs to survive between
builds. `pnpm check:packages` then refuses to pack when:

- a file in `dist` was not written by the last clean build, is missing, or
  changed since; rebuild with `pnpm build:packages`;
- the tarball contains anything other than `package.json`, that clean `dist`
  output, and the other entries of the manifest's `files` field, copied from
  the package source;
- an `exports` target (or a `main`, `module` or `types` field) names a file
  that is not in the tarball. Pattern targets such as `./dist/assets/*` need at
  least one matching file.

The clean consumer also resolves
`@hawiyah/tokens/reference/dga-foundations.json`, which the 0.2.1 tarball
exported without containing.

## Publishing a release

All seven packages share one version and release together.

1. Bump `version` in the root, library, playground, and example manifests,
   `components.json`, and `packages/tokens/tokens.json`. The guide reads its
   version from `apps/playground/package.json`.
2. Run the focused checks for what changed, then the dry run:

   ```sh
   pnpm release:packages
   ```

   This rebuilds the packages from an empty `dist`, runs the full
   `check:packages` content, exports and consumer check with
   `HAWIYAH_RELEASE=1` (which drops `private` from the staged manifests only),
   and runs `npm publish --dry-run` on each verified tarball. Confirm that the
   [CI workflow](../.github/workflows/ci.yml) passed on the release commit.
3. Record the release in the [validation record](validation.md) and
   [changelog](../CHANGELOG.md), commit, and confirm the working tree is clean.
4. Push the tag `v<version>` on the release commit, for example by creating a
   GitHub release. The [publish workflow](../.github/workflows/publish.yml)
   first runs the whole CI workflow on the tagged commit and stops if it fails.
   It then checks that the tag matches the package version, repeats the build
   and consumer check, and runs `node scripts/publish-packages.mjs --publish` with
   npm provenance. It authenticates with the `NPM_TOKEN` repository secret: a
   granular npm token with read and write access to the `@hawiyah` scope and
   two-factor bypass enabled. Once the packages exist, a trusted publisher for
   this workflow can be configured on each npm package and the token removed.
   A manual run of the workflow is a dry run unless **publish** is checked.

   Packages publish in dependency order (tokens, styles, core, vanilla, react,
   vue, angular). Versions already on the registry are skipped, so an
   interrupted release resumes by running it again. Prerelease versions such
   as `0.3.0-beta.1` publish under the `next` dist-tag and leave `latest` alone.
   The same script can publish from a maintainer machine logged in to npm.

   A last job adds `hawiyah-<version>.zip` to the GitHub release of the tag: the
   script, the stylesheet, the icons, the fonts, the licences and an example page
   for teams without npm. `check:packages` makes the archive from the verified
   packages and unpacks it again. When the tag has no release yet, the job creates
   a draft, which a maintainer publishes.
5. Merge the release commit to `main` only after the packages are on npm: the
   Pages guide deploys from `main` and tells readers to `npm install` them.
6. To keep a private mirror (another Git host and npm registry) in step with
   the release, push `main` and the tag to the mirror's Git remote, then
   publish the same release to its registry from a clean checkout of the tag:

   ```sh
   pnpm release:packages --publish --registry <url> --token-env <NAME>
   ```

   `--registry` publishes to that registry instead of the one npm is
   configured with, after the same build and checks. `--token-env` names the
   environment variable that holds the registry token: npm reads it through a
   generated config file that names only the variable, so the token is never
   written to disk or passed as an argument. Without `--publish` this is a dry
   run, and versions already on the mirror are skipped.

A published version cannot be reused, even after `npm unpublish`. Fix a bad
release with a new patch version, and use `npm deprecate` to warn consumers
away from the broken one.

## Release readiness

| Gate | Evidence expected |
|---|---|
| Package contents | Reviewed archive file list with source, types, CSS, required assets and notices only |
| Framework support | Clean consumer builds against declared peer ranges; Angular package-format validation |
| Runtime behavior | Browser checks for keyboard, focus, state updates, forms, and teardown |
| Server rendering | Import and hydration checks for adapters that claim SSR support |
| Accessibility | Automated findings plus manual keyboard and relevant screen-reader review |
| Design | Evaluated theme, density, direction, and responsive combinations |
| Documentation | Runnable examples, API reference, known limits, and extension guidance |
| DGA statements | Versioned evidence and explicit gaps; no unsupported certification claim |
| Ownership and licensing | Confirmed package scope, Apache-2.0 metadata, asset provenance and upstream notices |

## Discoverability and accuracy

Describe **Hawiyah — هوية** as a UI component library built to comply with the
DGA Platforms Code, with JavaScript, React, Vue, and Angular adapters. Relevant searchable terms include
**DGA**, **DGA compliance**, **Platforms Code**, **Saudi design system**, **KSA**,
**Unified Design System**, **RTL**, **هيئة الحكومة الرقمية**, and **كود المنصات**.
Use those terms to explain the reference and documented evidence; they do not
suggest official ownership or certification. Read [DGA alignment](alignment.md)
before making a deployment-specific compliance statement.

Track changes to types, exports, behavior, CSS contracts, and adapter support.
The [versioning policy](versioning.md) says what a patch, a minor and a major
may contain. Breaking changes need migration instructions. The [validation record](validation.md)
distinguishes passing checks from remaining evaluation; keep that distinction in
release notes and package descriptions.
