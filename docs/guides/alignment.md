# DGA alignment

This guide explains how the Hawiyah repository records the alignment of its components with the DGA Platforms Code, where each record lives, and which items remain open. The status of the library itself is stated in one wording, the compliance sentence of the guide, which appears in the footer and at the opening of the Platforms Code reference section of every component page, and this page does not repeat it.

## What the guide states and what it leaves to a service

Hawiyah is an independent implementation. Its default foundation maps values from Platforms Code snapshots that were supplied to the project, and the component pages document the mapping, the adaptations and the evidence that exists for each component. The guide states no more than that evidence supports.

Each service is evaluated on its own. A component test or a catalog entry is a fact about one component, and a mapped value is a value of the shared foundation that every component using it inherits. None of them establishes a fact about a whole product, and the repository's alignment record asks that no whole-product statement be inferred from a component test. The application remains responsible for its content, its integrations, its complete user journeys, its identity handling and any obligation of its own deployment. A public statement about a service names the reference version, the assessed scope, the known deviations and the evidence, as the [alignment record](../alignment.md) puts it.

The theme attribute is not a way to declare a result. `@hawiyah/tokens` offers the themes hawiyah, dga and custom through `data-hw-theme`, an unthemed root uses the dga foundation, and an element without the attribute inherits the theme of its nearest themed ancestor. The selector chooses values; it records nothing about an application.

```html title="index.html"
<main lang="ar" dir="rtl" data-hw-theme="dga" data-hw-mode="light" data-hw-density="comfortable">
  …
</main>
```

Dark mode, compact density, original components and compositions that the supplied templates do not contain need their own evaluation. A custom profile starts from the dga foundation, and the README of `@hawiyah/tokens` asks that all application content and custom overrides be reviewed against the applicable requirements before any statement about a deployment is made.

## Three kinds of decisions

The repository separates what a source requires from what it recommends and from what Hawiyah chose. Each kind has its own required record.

Table: The kinds of decisions in the alignment record

| Classification | Meaning | Required record |
| --- | --- | --- |
| Verified requirement | A primary source states an obligation that applies to the target product. | Source, version, exact section, applicability, implementation and verification evidence. |
| Recommended guidance | A primary source recommends a pattern or supplies a reference. | Source, the reason for adopting or adapting it, and the relevant evaluation. |
| Hawiyah design choice | An original behaviour, visual choice, extension or quality target. | The reason, the public contract and tests suited to the change. |

A pattern seen on another platform is inspiration, not evidence of permission or of alignment, and a catalog entry is not an audited requirement. The statements that organisations make about their own platforms are listed in the alignment record with their limits; they describe those organisations, not Hawiyah.

## Sources of the mapping

The mapping rests on material that the project was supplied, and each item has a record with its limits.

- The Platforms Code Community Figma exports dated 2026-10-29: 23 files, identified by name, size, SHA-256 hash and export time in the [source inventory](../dga-source-inventory.md). The date is the date of the export and not a release number of the Platforms Code. No standalone web component library was among the files, so the components that the templates embed do not establish exhaustive coverage. One template, Hajj, is excluded from the scope of Hawiyah.
- The Foundations file holds 784 resolved active variables. The 40 variables selected for the public reference match the decoded node, mode and value. They are listed with their identifiers, collections and modes in the foundation reference file of `@hawiyah/tokens`, and the [reference record](../dga-reference.md) gives eight of them with their light and dark values and node identifiers, together with the adaptations.
- A style sheet and a script of the NIC web interface, retrieved on 2026-11-02 and identified by size and hash in the [web reference](../nic-web-reference.md). The NIC notes, such as the [tab notes](../nic-tabs.md), map ranges of those files to the implementation, and the tab notes add a confidence for each mapping.
- A checklist of 56 criteria that was supplied for the Platforms Code. The [checklist review](../dga-checklist-review.md) gives Hawiyah's own assessment of each criterion. Its column of status values counts 31 as partial, 17 as covered with limits, 5 as needing a review by the host application, 2 as open and 1 as fixed during the review. Those values are Hawiyah's assessments, not a result issued by anyone else.

A deliberate adaptation is recorded where it is made. The shared subtle text colour uses a stronger neutral in light mode than the source role, and rendered input borders use a stronger control border while the source token stays traceable. The 48rem breakpoint of the portal header disclosure is a Hawiyah adaptation. The records name them so that an adjusted value is not read as an unchanged source value.

## Where the evidence is recorded

Table: The records of the repository and their scope

| Record | What it holds | Limit stated by the record |
| --- | --- | --- |
| [components.json](../../components.json) | For each of the 85 entries and each adapter, whether it is planned, built and verified, with the evidence entries and notes of the component. | Built means that source exists. Verified is limited to the cases that the evidence names. |
| Evidence panel of a component page | The built and verified adapters, each evidence entry, the notes and the open items of the component, generated from `components.json`, `CHANGELOG.md` and the records of documented differences and keyboard exceptions. | It restates the records and adds no evidence of its own. |
| [Coverage](../coverage.md) | The 85 entries by group, the implementation types, the 22 native input types and the recipes for Saudi service inputs. | The scope is defined and extensible; it is not an exhaustive list of every possible UI. |
| NIC notes | The mapping of supplied source ranges to an implementation, per component or family. | A fixture does not establish full visual parity. |
| [Reference record](../dga-reference.md) | The supplied snapshots by hash, eight of the selected variables and a link to the public foundation reference for the 40, and the adaptations. | An export date is not a release number. |
| [Validation record](../validation.md) | The environment, command, count and outcome of each recorded run. | A claim stays limited to the named behaviour or consumer check. |
| [CHANGELOG.md](../../CHANGELOG.md) | The package defects of a release, under Known defects of that release. | A defect is stated once, in the entry of the release that has it. |
| [Roadmap](../roadmap.md) | The status vocabulary, the checkpoints and the release gates. | A gate that has not run stays visible as open. |

A failed or unperformed check stays in the record as such, and earlier evidence is retained when a reference is updated, so that a reader can see what changed.

## Reading the evidence of a component

The three statuses of `components.json` are separate. In `components.json` every one of the 85 entries is planned and built in the vanilla, React, Vue and Angular adapters. The verified status is narrower: 40 entries are verified in vanilla, 40 in React, 45 in Vue and 33 in Angular, 31 entries in all four, and 38 entries in none. A verified adapter has direct assertions about behaviour, semantic association or layout contract, scoped to the cases of its evidence entries. Rendering alone and broad suites are not counted as that evidence, and the status says nothing about accessibility or alignment as a whole.

An evidence entry names the adapter, the kind of evidence, the scope, the tests, the result, the date, the command and the path of the source. The kinds that `components.json` records are behavior, browser, semantics-and-behavior, hydration, browser-behavior, layout, layout-contract and browser-layout-contract, and the panel prints them as recorded. They do not occur in every adapter of a component, and the evidence panel lists, for each kind, the built adapters that hold no entry of it.

The guide checks its own examples as well. For each live example it compares the structure, the accessibility tree and the rendering of the four results, and it runs axe against WCAG 2.2 AA in each of them at rest. The contract of the component pages in [docs/components/README.md](../components/README.md) describes the checks. They concern the example, not a service that uses the component, and the WCAG 2.2 AA target is a decision of the project and not a statement of what a deployment must meet.

## Open items

An open item is recorded where it is found, and the evidence panel lists it again on the page of the component it names.

- Known defects: the section Known defects in 0.3.0 of `CHANGELOG.md` holds 127 entries. Each is stated once, and the panel of a component shows the entries that name it, with the documented difference between adapters that cites the entry, where there is one. Examples are the missing `data-orientation` on the vanilla tab bar and the attributes that the adapters write on a TextField. The empty header and footer that the Angular Card renders are a designed difference recorded apart from the panel, and the Card panel lists the entry without a difference under it.
- Keyboard outcomes: a component whose keyboard behaviour is documented from the READMEs of the packages and not yet checked by the guide says so in its panel.
- Scope limits that `components.json` lists: the 85-entry scope is finite, and parity with the current catalog of the Platforms Code is not established. Combobox is local and single-select, DataTable has no virtualisation or cell editing, FileUpload and FileDropzone leave transport, storage and server validation to the application, and phone, IBAN, identity and address recipes collect data without verifying identity, ownership or access to a service.
- Gates that remain separate: manual screen-reader review, cross-browser and supported-version matrices, a complete matrix of languages, directions, modes and densities, and production Angular compilation, server rendering and hydration, which the Angular example of the repository does not establish. Ordinary tests do not close them, and the [roadmap](../roadmap.md) and the validation record state which have run.
- Source limits: the supplied files hold no standalone web component library, the representative frames inspected in the Figma application were not compared byte for byte with the archives, and neither an exhaustive pixel comparison nor a playback audit of the prototypes was performed, as the [audit follow-up](../dga-audit-followup.md) records.

## What an application records

An application that evaluates its own alignment records, for each guideline it evaluates, an identifier, the primary address, the version or date of the source, the classification of the decision, the applicability to the product, the affected components, the verification method, the outcome and the unresolved gaps. A broader statement needs a broader evaluation, and it is not derived from the evidence of one component.

Some boundaries of the components stay with the application. It supplies every text and the locale, because the packages hold no strings and choose no locale. It owns the calendar policy and the supported range of the date values it stores, which [the calendar record](../date-calendars.md) describes. It keeps the licensing of its fonts, icons, logos and reference assets separate from the licence of the code, records their provenance and checks the terms of redistribution before it bundles them. A demonstration must not imply a valid digital stamp or use invented details of a stamp.
