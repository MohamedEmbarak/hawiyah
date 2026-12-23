# Extending the system

An application extends Hawiyah in a fixed order: semantic tokens first, documented variants second, and composition of the published parts third. This guide shows each step, the application component that the third step produces, the classes with which an application places a part of a component, and the changes that the packages do not support.

## The order of the extension points

The application chooses the narrowest extension point that solves the product need, and stops at the first one that meets it.

1. Semantic tokens change the appearance of every component in a theme, a mode or a subtree, through custom properties that the application sets.
2. Documented variants change the presentation of one component through the attributes, props and inputs that its page lists.
3. Composition builds an application component from published parts. The application owns its text, its data and its behaviour, and the parts own their structure.

A need that none of the three meets is a new component, which belongs in the Hawiyah repository and not in a patched copy of a package; the last section describes it. Every point below rests on the READMEs and the changelog of the installed packages, the component pages of this guide and the notes of the repository. The packages follow the [versioning policy](../versioning.md): a token, a variant or a class that these sources list stays until the next major version. A fix may still correct a wrong size, colour or accessible name in any release, so an application rechecks its overrides when it updates the packages. The [getting started](../guides/getting-started.md) guide covers the installation, the language and the direction.

## Override tokens

Theme, mode and density are the attributes `data-hw-theme`, `data-hw-mode` and `data-hw-density` on any element, and each applies to the subtree of that element. The themes are `data-hw-theme="hawiyah"`, `data-hw-theme="dga"` and `data-hw-theme="custom"`, the modes are `data-hw-mode="light"` and `data-hw-mode="dark"`, and the densities are `data-hw-density="comfortable"`, `data-hw-density="compact"` and `data-hw-density="mobile"`. A custom theme starts from the packaged values of the dga theme, so it states only what differs. The stylesheet does not follow the system colour scheme: the application chooses the mode and keeps it.

The public tokens are the custom properties of the form `--hw-color-primary` that `@hawiyah/tokens` lists and `@hawiyah/styles` defines. An application overrides them in its own stylesheet, on the boundary of the theme it owns. The default selectors of the theme, the mode and the density have zero specificity, so a class or an ordinary attribute selector of the application overrides a public property without raising its own specificity, and the application stylesheet loads after the Hawiyah stylesheet.

```css title="src/agency-theme.css"
.agency-theme {
  --hw-color-primary: #1754a6;
  --hw-color-primary-hover: #12458b;
  --hw-color-primary-active: #103c78;
  --hw-color-primary-subtle: #eaf2ff;
  --hw-color-primary-text: #134585;
  --hw-color-on-primary: #fff;
}
```

The values above are illustrative values of the `@hawiyah/tokens` README, not values of the Platforms Code. Four rules keep the override inside what the packages document.

- Override the public properties, such as the colour properties of the listing and the radius and spacing properties, which are the groups that the `@hawiyah/tokens` README lists. The properties whose names start with hw-palette are an implementation detail of the packages, and no override relies on them.
- Treat a token as a relationship. A surface colour is judged with its text, border, focus, hover, disabled and error colours, so changing the primary colour means supplying its companions, as the listing does. The `@hawiyah/tokens` README requires the application to provide accessible companion colours when it changes a brand, and one changed accent does not establish that the contrast of the result is sufficient.
- A declaration outside a mode selector applies in light and in dark mode alike, on the element that carries `data-hw-theme` and `data-hw-mode`. Every element that carries either attribute declares the public properties again from the packaged palette, so the override class goes on each nested theme or mode boundary as well. Scope it with `data-hw-mode` where the two modes need different values, for example `[data-hw-theme="custom"][data-hw-mode="light"]`, and recheck each combination of mode, direction and density that the product uses.
- Components also read custom properties of their own, such as `--hw-gap` for the gap of `hw-stack` and `hw-cluster`. The `@hawiyah/styles` README lists each of them with its default. An application sets such a property on the component or on an element around it; it is a layout hook and not a global token.

A script that needs the values, for example to apply them on the server, calls the function createThemeVariables of `@hawiyah/tokens` with the overrides and the options. It has no dependency on the DOM, is safe during server rendering and returns a complete plain object of the public properties for the theme, the mode and the density it receives, ignoring unknown keys. The application decides where the object is applied.

```ts title="src/theme.ts"
import { createThemeVariables } from '@hawiyah/tokens';

const variables = createThemeVariables(
  {
    '--hw-color-primary': '#1754a6',
    '--hw-color-primary-hover': '#12458b',
    '--hw-color-primary-active': '#103c78',
    '--hw-color-primary-subtle': '#eaf2ff',
    '--hw-color-primary-text': '#134585',
    '--hw-color-on-primary': '#ffffff',
  },
  { theme: 'custom', mode: 'light', density: 'comfortable' },
);
```

The token source is generated into the published stylesheet. An application does not edit that output, and a change of a token for every consumer is a change to the packages.

## Use documented variants

A variant changes one component through an attribute that its page lists. [Button](../components/button.md) takes `variant` and `size`, [Badge](../components/badge.md) takes `tone`, and [Card](../components/card.md) takes `variant`. In vanilla markup the same choices are the attributes `data-variant`, `data-size` and `data-tone` on the element with the class of the component. React, Vue and Angular write the attributes from the prop or the input, so an application that uses an adapter writes the prop and not the attribute.

The values that a component page lists are the contract. The composition below also uses `hw-card-title` and `hw-card-description`, two classes that the `@hawiyah/styles` README lists for the markup of an application. A value that no page lists has no documented meaning, and the application does not infer that an adapter supports an attribute because the stylesheet contains a selector for it.

```html live example=variants
<div class="hw-inline">
  <button class="hw-button" type="button" data-variant="secondary" data-size="sm">Save draft</button>
  <span class="hw-badge" data-tone="warning">Action required</span>
</div>
```

```tsx live example=variants
<div className="hw-inline">
  <Button variant="secondary" size="sm">Save draft</Button>
  <Badge tone="warning">Action required</Badge>
</div>
```

```vue live example=variants
<div class="hw-inline">
  <Button variant="secondary" size="sm">Save draft</Button>
  <Badge tone="warning">Action required</Badge>
</div>
```

```ts live example=variants framework=angular
template: `<div class="hw-inline">
  <button hwButton variant="secondary" size="sm">Save draft</button>
  <hw-badge tone="warning">Action required</hw-badge>
</div>`
```

A variant changes the presentation and nothing else. A button that is disabled is disabled with the native `disabled` attribute or the `disabled` prop of [Button](../components/button.md), and a field that has an error carries `aria-invalid`; a class that only looks disabled or invalid does not carry the state to the browser or to assistive technology. A button that holds an icon alone keeps an accessible name.

## Compose an application component

An application component combines published parts and adds what is specific to the product: its text, its data, its routes and its rules. The parts keep their structure, their accessible names and their states, and the application supplies every string, because the packages contain no text of their own.

The example is a component that shows one service request. It is written once in each way of use: the markup of `@hawiyah/styles` for JavaScript, and a component of the framework for React, Vue and Angular. The React, Vue and Angular blocks hold the data, and the title, the status and the summary come from it; the markup writes the same text.

```html live example=composition
<article class="hw-card">
  <header class="hw-card-header"><h3 class="hw-card-title">Service request SR-2041</h3></header>
  <div class="hw-card-body">
    <span class="hw-badge" data-tone="info">Under review</span>
    <p class="hw-card-description">A decision is expected within five working days.</p>
  </div>
  <footer class="hw-card-footer"><button class="hw-button" type="button" data-variant="secondary" data-size="md">Withdraw request</button></footer>
</article>
```

```tsx live example=composition
import { Badge, Button, Card } from '@hawiyah/react';

const request = {
  title: 'Service request SR-2041',
  status: 'Under review',
  summary: 'A decision is expected within five working days.',
};

export default function RequestSummary() {
  return (
    <Card
      header={<h3 className="hw-card-title">{request.title}</h3>}
      footer={<Button variant="secondary">Withdraw request</Button>}
    >
      <Badge tone="info">{request.status}</Badge>
      <p className="hw-card-description">{request.summary}</p>
    </Card>
  );
}
```

```vue live example=composition
<script setup lang="ts">
import { Badge, Button, Card } from '@hawiyah/vue';

const request = {
  title: 'Service request SR-2041',
  status: 'Under review',
  summary: 'A decision is expected within five working days.',
};
</script>

<template>
  <Card>
    <template #header><h3 class="hw-card-title">{{ request.title }}</h3></template>
    <Badge tone="info">{{ request.status }}</Badge>
    <p class="hw-card-description">{{ request.summary }}</p>
    <template #footer><Button variant="secondary">Withdraw request</Button></template>
  </Card>
</template>
```

```ts live example=composition framework=angular
import { Component } from '@angular/core';
import { HwBadgeComponent, HwButtonDirective, HwCardComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-request-summary',
  imports: [HwBadgeComponent, HwButtonDirective, HwCardComponent],
  template: `
    <hw-card>
      <h3 hwCardHeader class="hw-card-title">{{ request.title }}</h3>
      <hw-badge tone="info">{{ request.status }}</hw-badge>
      <p class="hw-card-description">{{ request.summary }}</p>
      <button hwCardFooter hwButton variant="secondary">Withdraw request</button>
    </hw-card>
  `,
})
export class RequestSummaryComponent {
  readonly request = {
    title: 'Service request SR-2041',
    status: 'Under review',
    summary: 'A decision is expected within five working days.',
  };
}
```

The component gains nothing by reaching into the parts. Four conventions of the packages let it add to them without changing them.

- React passes `className`, native attributes, ARIA attributes and the React 19 `ref` to the principal native element of a component, and [Card](../components/card.md) writes them on its `article`. Vue lets attributes and listeners fall through to the primary element and merges classes. In Angular a wrapper host such as `hw-card` keeps `id`, `class` and `style`, while the ARIA name inputs reach the native element, so the application puts a class on the host and reads the page of the component for where the rest lands.
- The layout primitives are the way to arrange parts. [Stack](../components/stack.md) and [Inline](../components/inline.md) take their gap as a prop or an input, and the vanilla markup of those pages writes the gap as `--hw-layout-gap` in a style attribute on an element with the class `hw-stack` or `hw-inline`.
- The application component owns its text. A label, a hint, an accessible name or a status message that a part needs is a prop, an input or an attribute that the application component passes, written in the language of the page.
- A framework owns its tree. The vanilla controllers of `@hawiyah/vanilla` are not mounted into a React, Vue or Angular tree, because the adapter renders the same element itself; `enhance()` is for markup that the application renders as plain HTML.

When a block needs structure that the parts do not offer, the [note on extension](../extension.md) of the repository suggests copying an example block of the repository into the application when its structure needs frequent local changes, and owning the copy from then on. The copy is the application's, so a later release of the packages does not update it, and the application reviews each upstream change against its copy.

## Select the parts of a component

The parts of a component have classes, such as `hw-card-body` for the body of a card and `hw-content-nav` for the root of a content navigation. The `@hawiyah/styles` README lists these classes with their state attributes, and the custom properties of each component with their defaults. The package exports the same list, with the element of each part, as `@hawiyah/styles/parts.json`, which a test or an editor of the application can read. What the list holds stays until the next major version. A class that it does not hold is private, also when its name begins with hw-.

With these classes an application places a part on its own page: its width, its position, or whether it is printed.

```css title="src/request-page.css"
.request-page .hw-content-nav {
  inline-size: 16rem;
}

@media print {
  .request-page .hw-pagination {
    display: none;
  }
}
```

Three rules keep such a selector inside what the packages document.

- Colours, corner radii, spacing and the sizes of controls come from the tokens and the documented variants. A rule that writes another value for one of them on a part takes the part out of the theme, the mode and the density, so it no longer fits its neighbours when one of them changes.
- A state attribute that the list names, such as `aria-current` on the link of the current section, is there to be selected. The component writes it from its props, and the application writes only the attributes that the list marks as its own.
- A class of the application goes on the component itself, and in Angular on its host element. No component takes classes or styles for its inner parts, so a rule starts at the class of the application and reaches the part by its listed class, `hw-content-nav` above.

The list also holds one helper, `hw-sr-only`. On any element it hides the text from the eye and leaves it to screen readers, so such a text needs no component.

## What the packages do not support

The following changes break on a release of the packages or leave the application without the behaviour that the packages provide. None of them is needed to reach a documented result.

- Selecting parts that the list does not hold. A selector that depends on such a class, on the structure inside a component or on the order of its elements is private, and it can stop matching in any release. The change of 0.3.0 that made the Angular layout primitives render their class on the host element is an example: the selector `hw-stack > .hw-stack` stopped matching, and the migration note tells applications to select `.hw-stack`.
- Overriding the properties whose names start with hw-palette, or editing a generated token file. Override the public colour properties instead.
- Raising specificity or adding an important declaration to win over the packaged styles. The theme, mode and density selectors that declare the public properties have zero specificity, so an override of a public property needs neither.
- Loading a single source file beside the flat stylesheet. The `@hawiyah/styles` README states that the individual files do not include the tokens and must not be combined with `@hawiyah/styles/styles.css`, which already contains them.
- Replacing native semantics with a class. A cosmetic class does not disable a control, name it or mark it invalid.
- Mounting vanilla controllers into a tree that React, Vue or Angular owns.
- Editing the published files of a package, or keeping a patched copy of a package. The repository directs a change of the generated output to its source, and a change that every consumer needs belongs in a pull request to the repository.
- Treating a custom theme as recorded evidence. A palette that the application defines carries none of the evidence recorded for the packaged one, so the application checks contrast, focus visibility, direction and reflow for its own values; the [reference record](../dga-reference.md) of the repository states the boundary of the packaged mapping.

## Add a component to the library

A reusable primitive that composition cannot express is added to the repository, and not to an application. The repository note on extension lists seven steps; the four below summarise them.

1. Define the user task, the semantic HTML, the public states and the keyboard and focus behaviour, and check whether composition already solves it.
2. Add a catalogue entry with a truthful status and a short contract, and identify the shared styles and any reusable core behaviour.
3. Implement the vanilla reference, with explicit cleanup where JavaScript is needed, and then the three framework adapters on the shared behaviour and styles. Enter the parts of the component in the list, which a test compares with the markup of the four adapters.
4. Supply examples for the states that apply, including the disabled, error, loading, empty and direction-sensitive states, and keep the rendering, state and form conventions of each framework. Test the behaviour and the package imports in a real browser, add manual accessibility evidence where automation is insufficient, and update the documentation, the coverage and the compatibility notes. A component is marked as verified only for the scope that was tested.

A change that renames an export or a listed class, removes a prop, changes the meaning of an event, changes required markup or alters a documented token is a change to the public API. The record of such a change names its effect on all four adapters and gives a migration path. The [note on extension](../extension.md) holds the full text.
