# Vue

The Vue adapter, `@hawiyah/vue`, provides the components as Vue 3 components that render native elements. This guide covers its peer dependency, the imports, the stylesheet, models and events, slots, server rendering and the text props.

## Peers and imports

`@hawiyah/vue` declares one peer dependency, Vue 3.5 or a later 3.x release, and depends on `@hawiyah/core` at its own version, so installing the adapter installs the core package. The stylesheet comes from `@hawiyah/styles`, a separate package. The packages and their versions are described in [Getting started](getting-started.md), and the install section of the home page of the guide generates the command from the pinned version.

The package is published as an ES module with its type declarations, and its manifest declares no side effects. Every component is a named export, written without a prefix: `Button`, `TextField`, `Dialog`. The package registers no component globally, so each file imports the components its template uses. The plugin that createHawiyah() returns gives the components of the application their common texts, a locale and a calendar, and it registers no component either. The READMEs and this guide write a component in PascalCase in a template, and its props in kebab-case.

```vue title="src/App.vue"
<script setup lang="ts">
import { Button } from '@hawiyah/vue';
</script>

<template>
  <Button variant="primary">Continue</Button>
</template>
```

The package exports the types of the items its props take, such as `TabItem`, `MenuItem` and `TableColumn`, and the type `Orientation` of the `orientation` prop of the [Tabs](../components/tabs.md). It exports no type for the `variant` prop of the [Button](../components/button.md), so an application writes the literal values.

## Stylesheet

The stylesheet is imported once, and no packaged component imports it. This guide imports it at the entry point of the application. The reset is a separate opt-in file.

```ts title="src/main.ts"
import { createApp } from 'vue';
import App from './App.vue';
import '@hawiyah/styles/styles.css';

createApp(App).mount('#app');
```

Language, direction, theme, mode and density are attributes on an ancestor element and are independent of one another: `lang`, `dir`, `data-hw-theme`, `data-hw-mode` and `data-hw-density`. The components read the direction from `dir` and never read `lang`, the document language or the language of the browser. [Getting started](getting-started.md) describes the attributes and the opt-in reset. A new page writes the density auto on its root element, which has the sizes for phones on a phone, as the guide [Themes and typography](../guides/theming.md#sizes-for-phones) states.

```html title="index.html"
<html lang="en" dir="ltr" data-hw-density="auto">
  <body>
    <div id="app"></div>
  </body>
</html>
```

## Models and events

Text inputs, select, combobox, tabs and pagination bind their value with `v-model`. A checkbox and a switch bind a boolean, and a radio binds a string that is matched against the value of the radio. Without `v-model`, a component keeps its own state, and a default value initialises it. A prop that is left undefined makes the component uncontrolled, and a change that the application makes is never echoed back as an event.

For the [TextField](../components/text-field.md), `v-model` is the string prop `modelValue` with the event `update:modelValue`, and `defaultValue` initialises an uncontrolled field. The [Checkbox](../components/checkbox.md) and the [Switch](../components/switch.md) bind a boolean in the same way, and the [Tabs](../components/tabs.md) bind the value of the selected tab.

The [Dialog](../components/dialog.md) and the [Combobox](../components/combobox.md) bind their open state with `v-model` on `open`; without `v-model`, `defaultOpen` sets the initial state. The [PasswordField](../components/password-field.md) binds `visible` in the same way, and without `v-model`, `defaultVisible` sets the initial state. A native form reset restores each control to its default value, or to the empty value, and each control emits its update event once, and only when the reset changed its value.

Other components emit events named for the action. The [ContentNavigation](../components/content-navigation.md) emits `currentChange` and the [CopyButton](../components/copy-button.md) emits `copyResult`; the READMEs write a listener in a template with the kebab-case form of the name.

Native attributes and event listeners that the application writes on a component fall through to its primary control, classes are merged with the classes of the component, and the listeners of the component keep those of the application. The field controls and the [Button](../components/button.md) expose `element` and `focus()` through a template ref. The [Dialog](../components/dialog.md) exposes `element`, `show()` and `close()`, and the [Combobox](../components/combobox.md) adds `show()` and `close()`.

The example binds a [TextField](../components/text-field.md) to a `ref` with `v-model`. In the React, Vue and Angular blocks the paragraph under the field shows the bound value; the `html` block is static markup, so typing changes nothing there.

```html live example=model differences=text-field-adapter-attributes
<div class="hw-field">
  <label class="hw-label" for="model-name" id="model-name-label">Full name</label>
  <input class="hw-input" id="model-name" name="full-name" autocomplete="name" value="Amina Al-Harbi">
</div>
<p>Entered name: Amina Al-Harbi</p>
```

```tsx live example=model
import { useState } from 'react';
import { TextField } from '@hawiyah/react';

export default function Example() {
  const [name, setName] = useState('Amina Al-Harbi');
  return (
    <>
      <TextField label="Full name" name="full-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
      <p>Entered name: {name}</p>
    </>
  );
}
```

```vue live example=model
<script setup lang="ts">
import { ref } from 'vue';
import { TextField } from '@hawiyah/vue';

const name = ref('Amina Al-Harbi');
</script>

<template>
  <TextField v-model="name" label="Full name" name="full-name" autocomplete="name" />
  <p>Entered name: {{ name }}</p>
</template>
```

```ts live example=model framework=angular
import { Component, signal } from '@angular/core';
import { HwTextFieldComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwTextFieldComponent],
  template: `
    <hw-text-field label="Full name" name="full-name" autocomplete="name" [(value)]="name" />
    <p>Entered name: {{ name() }}</p>
  `,
})
export class ExampleComponent {
  readonly name = signal('Amina Al-Harbi');
}
```

## Slots

A component takes rich content through slots. The [Dialog](../components/dialog.md) has the slots `trigger`, `default` and `footer`. In the [Dialog](../components/dialog.md), the `trigger` slot receives `open`, a function that opens the dialog, and the `default` and `footer` slots receive `close`. The [Accordion](../components/accordion.md) takes the scoped slots `title` and `content`, which receive the item and its index. The [Tabs](../components/tabs.md) take the scoped slots `tab` and `panel`, which receive the item and its index as well, and the [Table](../components/table.md) takes one scoped slot for each column to replace the cells of that column.

The type declarations of the package type none of these slots. The slots that a component reads are listed in the API table of its page, in the kind `slot`, without a type.

In the Vue block, the example opens a [Dialog](../components/dialog.md) from a button in its `trigger` slot and closes it from a button in its `footer` slot.

```html live example=slots static differences=dialog-adapter-markup
<button class="hw-button" type="button" data-variant="primary" data-size="md" data-hw-dialog-open="slots-dialog">Review request</button>
<dialog class="hw-dialog" id="slots-dialog" data-hw="dialog" aria-labelledby="slots-dialog-title">
  <header class="hw-dialog-header">
    <h2 id="slots-dialog-title">Review request</h2>
    <button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="Close" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button>
  </header>
  <div class="hw-dialog-body">
    <p>Check the details of your request before you submit it.</p>
  </div>
  <footer class="hw-dialog-footer">
    <button class="hw-button" type="button" data-variant="primary" data-size="md" data-hw-dialog-close>Submit request</button>
  </footer>
</dialog>
```

```tsx live example=slots
<Dialog
  title="Review request"
  closeLabel="Close"
  trigger={<Button variant="primary">Review request</Button>}
  footer={({ close }) => <Button variant="primary" onClick={close}>Submit request</Button>}
>
  <p>Check the details of your request before you submit it.</p>
</Dialog>
```

```vue live example=slots
<Dialog title="Review request" close-label="Close">
  <template #trigger="{ open }"><Button variant="primary" @click="open">Review request</Button></template>
  <p>Check the details of your request before you submit it.</p>
  <template #footer="{ close }"><Button variant="primary" @click="close">Submit request</Button></template>
</Dialog>
```

```ts live example=slots framework=angular
template: `<button hwButton variant="primary" (click)="review.show()">Review request</button>
<hw-dialog #review title="Review request" closeLabel="Close">
  <p>Check the details of your request before you submit it.</p>
  <button hwButton hwDialogFooter variant="primary" (click)="review.close()">Submit request</button>
</hw-dialog>`
```

## Server rendering

Importing or server-rendering the package does not access browser globals. The accessible ids that the components generate come from the id function that Vue provides, so the server and the client produce the same ids. The reset handling of a form control attaches no listener during server rendering.

Two behaviours depend on mounting. A Dialog that the server renders open becomes modal after the component mounts, because the dialog becomes modal through the native modal call of the `dialog` element. The in-page links of the packaged skip links and of the [ContentNavigation](../components/content-navigation.md) links render as a bare fragment link on the server and on first render, and after mounting they resolve against the current document under any `<base href>`. Before hydration and without script, the packaged skip links and the ContentNavigation links, under a `<base href>`, open the base address with the fragment; the changelog lists the PortalHeader skip link and the ContentNavigation links under Known defects.

The breakpoints of the layout primitives are CSS only, and the server and the client write the same custom properties, so none of these primitives depends on a measurement of the viewport or on hydration. The [Tabs](../components/tabs.md) are an exception: they measure their container after mounting to move excess labels into a disclosure.

## Text from the application

The package contains no built-in strings, so every text that a component places on its own elements is a prop without a default: accessible names, the labels of internal controls, headings the component renders, and live-region and validation messages. A text that is always needed is a required prop, for example `title` and `closeLabel` on the [Dialog](../components/dialog.md). A text that a feature needs is optional until the feature is on, for example `requiredMessage` once `required` is set on the [Combobox](../components/combobox.md).

A text that depends on data is a function prop whose name starts with get and ends in Label or Message. It receives the data and returns the whole string, and the component adds nothing to it. The [Combobox](../components/combobox.md) takes `getResultsMessage`, which receives the number of results. The primary content of a component, such as the label of a button, is its default slot.

When a required text is missing, the component renders nothing in its place and omits the attribute instead of writing it empty. The structure and the behaviour stay the same, and the component warns once for each missing prop in development. A component that formats a date or sorts text takes a `locale` from the application: the [Calendar](../components/calendar.md), the [DatePicker](../components/date-picker.md) and the [DataTable](../components/data-table.md) require it. Without it the Calendar renders no toolbar, weekdays or grid, the DatePicker shows no formatted date and the DataTable keeps its rows in source order, because the package never falls back to a locale of the browser.

## Where to go next

The API table of each component page has a Vue section with the props, events and slots of that component. The component pages start with the [Button](../components/button.md).
