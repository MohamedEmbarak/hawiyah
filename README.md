<p align="center"><img src="docs/previews/readme-banner.png" alt="Hawiyah (هوية) wordmark beside a green card symbol, above the React, Angular, Vue and TypeScript logos" width="560"></p>

# Hawiyah — هوية

**A UI component library built to comply with the Digital Government Authority (DGA) Platforms Code.** Hawiyah provides design tokens, styles, and accessible components for JavaScript, React, Vue, and Angular, with full Arabic and English support and page templates for complete service journeys.

Developed by the Development Team in the National Platforms Sector — National Information Center. Formerly developed as Nasaq; see the [changelog](CHANGELOG.md) for the rename.

تم التطوير بواسطة فريق التطوير في قطاع المنصات الوطنية - مركز المعلومات الوطني

[Guide & live examples](https://mohamedembarak.github.io/hawiyah/) · [العربية](README.ar.md) · [Coverage](docs/coverage.md) · [Architecture](docs/architecture.md) · [Extension guide](docs/extension.md) · [Validation](docs/validation.md) · [AI guide](llms.txt)

The default interface uses the DGA foundation mapped from supplied Platforms Code source snapshots. The optional **Signature** theme (`data-hw-theme="hawiyah"`) retains teal and warm ivory. Hawiyah's logo is the Arabic **هوية** wordmark in the Platforms Code primary color. Its **Aref Ruqaa Bold lettering is exported as SVG paths**, with no font dependency to display the logo. Interface typography remains IBM Plex Sans Arabic and IBM Plex Sans. The [brand guide](brand/index-en.html), [artwork guidance](brand/README.md), and [brand kit ZIP](brand/hawiyah-brand-kit.zip) include the wordmark and transparent loaders that animate its lettering.

Preview the [live editor in Arabic](docs/previews/component-editor-ar-dark.png), [layout studio](docs/previews/layouts.png) and [Gregorian/Umm al-Qura date picker](docs/previews/date-picker.png).

Hawiyah implements the **DGA Platforms Code**, the **Unified Design System** for the **Kingdom of Saudi Arabia (KSA)** — **كود المنصات، نظام التصميم الموحد، هيئة الحكومة الرقمية** — across foundations, components, and service patterns. **Compliance is documented requirement by requirement, with test evidence and open items.** Hawiyah is maintained independently and is not an official DGA product. Read [DGA alignment](docs/alignment.md) before describing a product as compliant. The [DGA reference and migration guide](docs/dga-reference.md) records the supplied 2026-10-29 snapshots, semantic light/dark values, reference nodes, and remaining gaps. The export date is not an official release number. All 23 local files are now decoded; the earlier six-file transfer limit is resolved. No standalone web Components Library was supplied. See the [source inventory](docs/dga-source-inventory.md) and [audit follow-up](docs/dga-audit-followup.md) for evidence and remaining gaps. The application-specific Hajj template is outside Hawiyah scope.

The guide is one page: a live editor, with five short steps to install and use the packages in a drawer. Search any of the 97 components or the four page templates, run an example from the published packages in vanilla, React, Vue or Angular, in TypeScript or JavaScript, and edit the code. The full documentation stays in Markdown: a page for each component in [docs/components](docs/components/), the [guides](docs/guides/), and four [templates](docs/templates/) that compose the components into a service portal [home page](docs/templates/home.md), a [service page](docs/templates/service.md), a [request form](docs/templates/form.md) and [search results](docs/templates/search.md).

Reusable `PortalLayout` and `SecondaryNav` APIs are documented in each adapter's `PORTAL.md` guide.

## Development status

Hawiyah is an **Apache 2.0 public source preview, version 0.4**. Seven packages support a **97-entry component catalog** across vanilla, React, Vue, and Angular: forms, interaction, content, Saudi service patterns, and 12 layout primitives. Version 0.4.0 is published on npm under the `@hawiyah` scope with the `latest` dist-tag; it is a pre-1.0 release, so a minor version may still change APIs. The [changelog](CHANGELOG.md) describes the breaking changes; no upgrade guide is written before 1.0.0. Publication, a source directory, or a working demo does not establish production readiness.

The [roadmap](docs/roadmap.md) separates planned scope, implemented work, and verified behavior. [components.json](components.json) provides the same distinctions in a form that tools and coding assistants can read. Exact framework coverage and verification must be checked there rather than inferred from the package names.

The guide's interface is in Arabic and English. Its preview shows each example in either language and direction, in light or dark mode, and in each density, rendered from the published 0.4.0 packages in any of the four frameworks. The differences between adapters that 0.4.0 still has are recorded under Known defects in the [changelog](CHANGELOG.md).

## What the system is designed to provide

- A source-mapped DGA default foundation, an opt-in Hawiyah theme, and explicit custom-theme overrides.
- Components without built-in text: the application supplies every label, message and accessible name, in Arabic, English or any other language, and the locale used for formatting. Direction is independent of locale, and logical CSS supports RTL/LTR layouts.
- Native component APIs in each framework, built on shared tokens, styles, and behavior helpers.
- Vanilla HTML/CSS that remains useful without JavaScript, with explicit enhancement for interactive controls.
- Reusable primitives, editable blocks, and full service discovery, application, review, and request-management examples.
- A lab for all 22 native HTML input types, Saudi input recipes, and responsive layout composition.
- Gregorian and Umm al-Qura Calendar/DatePicker controls with explicit date-only values and a documented reference dataset.
- Public extension points, understandable source, typed APIs, and concise documentation for human and AI-assisted development.

## Package map

| Package | Responsibility |
|---|---|
| `@hawiyah/tokens` | Design values and semantic theme variables |
| `@hawiyah/styles` | Component CSS, layout helpers, and a separately imported reset |
| `@hawiyah/core` | Framework-independent formatting, date, form and file helpers that take the application's locale, and the behavior the adapters share |
| `@hawiyah/vanilla` | HTML enhancement controllers with cleanup |
| `@hawiyah/react` | React components using the shared foundation |
| `@hawiyah/vue` | Vue components using the shared foundation |
| `@hawiyah/angular` | Angular components using the shared foundation |

Install the styles and one adapter with `npm install @hawiyah/styles@next @hawiyah/react@next`, replacing `react` with `vanilla`, `vue`, or `angular`. Source manifests keep `private: true`; `pnpm release:packages` publishes only the tarballs that `pnpm check:packages` has verified. Framework dependencies belong to the relevant adapter; the core does not depend on a framework runtime.

## Run locally

Clone the source, then use the pnpm version pinned in `package.json`. The development checks ran with Node.js `24.19.0` and pnpm `11.25.0`:

```sh
git clone https://github.com/MohamedEmbarak/hawiyah.git
cd hawiyah
corepack enable
pnpm install --frozen-lockfile
pnpm build:packages
pnpm dev
```

The development entry point is the vanilla playground. Explore `#components` for the catalog, `#inputs` for input semantics, and `#layouts` for layout composition. The local brand guide is included. To run a native framework example after building packages:

```sh
pnpm --filter @hawiyah/example-react dev
pnpm --filter @hawiyah/example-vue dev
pnpm --filter @hawiyah/example-angular dev
```

Choose the example you need; each command starts a separate development server. Available checks are `pnpm build`, `pnpm typecheck:playground`, `pnpm test`, `pnpm test:browser`, and `pnpm check:packages`. See the [validation record](docs/validation.md) for results and browser setup. API guides: [vanilla](packages/vanilla/README.md), [React](packages/react/README.md), [Vue](packages/vue/README.md), and [Angular](packages/angular/README.md).

## Start with HTML and CSS

The shared styling contract uses ordinary HTML, `hw-` classes, and `--hw-` custom properties:

```html
<section lang="ar" dir="rtl" data-hw-theme="dga"
         data-hw-mode="light" data-hw-density="comfortable">
  <div class="hw-card">
    <div class="hw-card-body">
      <h2>طلب جديد</h2>
      <p>راجع متطلبات الخدمة قبل البدء.</p>
      <button class="hw-button" data-variant="primary" type="button">
        ابدأ الطلب
      </button>
    </div>
  </div>
</section>
```

Load the styles through the consuming application's package setup:

```ts
import '@hawiyah/styles/styles.css';
```

`styles.css` is one flat file that includes the tokens, so a page can also link it directly without a bundler. A page without a build step links `styles.min.css`, the same rules in less space, and the script [`hawiyah.min.js`](packages/vanilla/README.md#without-a-build-step); each release on GitHub has both in one zip. The reset is optional; import `@hawiyah/styles/reset.css` before the component stylesheet if the application needs it. The [behavior contract](packages/core/API.md) and [vanilla expansion guide](packages/vanilla/EXPANSION-API.md) document enhancement APIs and markup. A framework adapter owns its rendered DOM; do not run vanilla enhancement over React, Vue, or Angular component trees.

The React adapter uses ordinary controlled inputs. Components contain no text of their own, so the application passes the label and every other text, and the locale where a component formats dates or numbers or sorts text:

```tsx
import { useState } from 'react';
import { Pagination, TextField } from '@hawiyah/react';
import '@hawiyah/styles/styles.css';

export function RequestName() {
  const [name, setName] = useState('');
  return <TextField label="اسم الطلب" value={name}
    onChange={event => setName(event.currentTarget.value)} />;
}

export function ResultPages({ page, onPageChange }: { page: number; onPageChange: (page: number) => void }) {
  return <Pagination page={page} totalPages={12} onPageChange={onPageChange}
    label="ترقيم الصفحات" previousLabel="الصفحة السابقة" nextLabel="الصفحة التالية"
    getPageLabel={value => `الصفحة ${value}`}
    getGapLabel={(start, end) => `الصفحات ${start} إلى ${end}`}
    jumpLabel="الانتقال إلى صفحة" goLabel="انتقال" />;
}
```

Texts that mean the same in every component, the locale and the calendar can be written once, in `HawiyahProvider` (React), `createHawiyah` (Vue), `provideHawiyah` (Angular) or `enhance(root, { texts, locale, calendar })` (vanilla). A missing text that only the component can give is a type error in React and Angular; in every adapter the component renders nothing in place of a missing required text and warns once in development. [CONTRACT.md](CONTRACT.md#text-and-localisation) defines the text and locale rules, and each adapter README lists its inputs. The [changelog](CHANGELOG.md) maps every former built-in text to the input that replaces it, and lists per component and adapter each name and markup that 0.3.0 renames or removes, with its migration. Since 0.3.0 the four adapters share one behaviour for native form reset, accessible names, validation messages, read-only state and controlled state.

Set `lang` and `dir` on the application container, and load the fonts appropriate to the product. No component reads `lang` or sets a default `dir`. Styles declare font families; consumers control font loading. `@hawiyah/styles/fonts.css` is an opt-in stylesheet with IBM Plex Sans Arabic (400 to 700) and IBM Plex Mono (400), which `styles.css` never imports; see [docs/fonts.md](docs/fonts.md).

## Modify and extend

Use a theme override for visual changes, a documented variant for component appearance, and composition for application-specific behavior. Start from an [editable block](blocks/README.md), or run `pnpm new:component request-summary` to generate a new application-owned block. This command scaffolds HTML, CSS, and guidance under `blocks/`; it does not generate a new framework library primitive. [The extension guide](docs/extension.md) explains the boundaries and contribution workflow.

For coding assistants, begin with [AGENTS.md](AGENTS.md), [CONTRACT.md](CONTRACT.md), [EXPANSION.md](EXPANSION.md), [llms.txt](llms.txt), and the catalog. Generate code against actual exports and examples, supply every required text and locale, and retain labels, keyboard behavior, error messages, and direction support when customizing.

## Current boundaries

Combobox is local and single-select; MultiSelect is a separate searchable checkbox list. DataTable sorts stably with the locale the application supplies; virtualization and editing need a specialist engine. FileUpload/FileDropzone select files; transport and storage belong to the application. Phone, IBAN, and national-identifier recipes collect data without claiming identity or account verification. [Coverage](docs/coverage.md) defines the component and input scope; [integrations](docs/integrations.md) explains maps, charts, editors, authentication, and payment boundaries.

Calendar/DatePicker store Gregorian ISO `YYYY-MM-DD` values and can display Gregorian or Umm al-Qura dates. Hijri conversion uses a pinned reference table with explicit limits. Read [calendar reliability](docs/date-calendars.md) before using derived dates in official records. The examples use fictional data and simulate service submission and request tracking.

Shared behavior uses project-owned headless helpers and a small combobox reducer; there is no Zag dependency. Angular ships as an Angular Package Format library. Its Vite example deliberately uses JIT and does not establish production AOT, SSR, or hydration coverage. See [architecture](docs/architecture.md) and the [Angular guide](packages/angular/README.md).

## Quality and release

The intended accessibility target is **WCAG 2.2 AA**. Release evaluation includes keyboard, assistive-technology, contrast, and reduced-motion checks. This target is not a blanket claim that every example has passed an audit. Framework parity, package-consumer builds, and real journey tests form the release gates in the [roadmap](docs/roadmap.md).

The [validation record](docs/validation.md) identifies the tested snapshot, exact commands, package-consumer checks, targeted behavior/hydration cases, and Chromium journeys. The [catalog](components.json) separates implementation from per-component verification; baseline checks do not automatically verify later additions. Manual screen-reader testing and cross-browser coverage remain open.

Source is available at [MohamedEmbarak/hawiyah](https://github.com/MohamedEmbarak/hawiyah). The [guide and live examples](https://mohamedembarak.github.io/hawiyah/) deploy to GitHub Pages. The packages are on npm under `@hawiyah`; [releases](docs/publication.md) explains how they are built, verified, and published.

## License

Hawiyah source is licensed under [Apache 2.0](LICENSE). See [NOTICE](NOTICE) for attribution and the bundled notices for third-party fonts and calendar data. The license does not grant trademark rights or DGA endorsement.
