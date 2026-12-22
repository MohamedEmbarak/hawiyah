# SummaryList

SummaryList shows the answers of a form so that the reader can check them before sending, each with the links or buttons that change it. SummaryCard groups the answers of one step under a heading.

## Example

Each row holds a term, the answer and, where the answer can be changed, a link back to the question. The visible text of a link, such as Change, repeats from row to row, so `getActionLabel` gives each link a full name that says which answer it changes; the `html` block writes that name in `aria-label`. An answer without a value shows the text of `missingMessage`.

Use SummaryList on the page where a reader checks the answers of a request and corrects them. For the facts of a record that the reader does not change there, use [DescriptionList](./description-list.md); for several values in each row, use [Table](./table.md).

The list shows the answers as the application gives them. The application stores the answers, validates them before it sends the request, and brings the reader back to this page after a correction.

```html live example=review static
<dl class="hw-summary-list">
  <div class="hw-summary-row">
    <dt class="hw-summary-term">Trade name</dt>
    <dd class="hw-summary-value"><bdi>Example Trading Establishment</bdi></dd>
    <dd class="hw-summary-actions"><a class="hw-link" href="/requests/new/trade-name" aria-label="Change trade name">Change</a></dd>
  </div>
  <div class="hw-summary-row">
    <dt class="hw-summary-term">Commercial registration number</dt>
    <dd class="hw-summary-value"><bdi>7001234567</bdi></dd>
    <dd class="hw-summary-actions"><a class="hw-link" href="/requests/new/registration" aria-label="Change commercial registration number">Change</a></dd>
  </div>
  <div class="hw-summary-row">
    <dt class="hw-summary-term">Work address</dt>
    <dd class="hw-summary-value" data-missing="true">Not provided</dd>
    <dd class="hw-summary-actions"><a class="hw-link" href="/requests/new/address" aria-label="Add work address">Add</a></dd>
  </div>
</dl>
```

```tsx live example=review
<SummaryList
  missingMessage="Not provided"
  getActionLabel={(action, item) => action.label + ' ' + item.term.toLowerCase()}
  items={[
    { id: 'trade-name', term: 'Trade name', value: 'Example Trading Establishment', actions: [{ value: 'change', label: 'Change', href: '/requests/new/trade-name' }] },
    { id: 'registration', term: 'Commercial registration number', value: '7001234567', actions: [{ value: 'change', label: 'Change', href: '/requests/new/registration' }] },
    { id: 'address', term: 'Work address', actions: [{ value: 'add', label: 'Add', href: '/requests/new/address' }] },
  ]}
/>
```

```vue live example=review
<SummaryList
  missing-message="Not provided"
  :get-action-label="(action, item) => action.label + ' ' + item.term.toLowerCase()"
  :items="[
    { id: 'trade-name', term: 'Trade name', value: 'Example Trading Establishment', actions: [{ value: 'change', label: 'Change', href: '/requests/new/trade-name' }] },
    { id: 'registration', term: 'Commercial registration number', value: '7001234567', actions: [{ value: 'change', label: 'Change', href: '/requests/new/registration' }] },
    { id: 'address', term: 'Work address', actions: [{ value: 'add', label: 'Add', href: '/requests/new/address' }] },
  ]"
/>
```

```ts live example=review framework=angular
template: `<hw-summary-list
  missingMessage="Not provided"
  [getActionLabel]="(action, item) => action.label + ' ' + item.term.toLowerCase()"
  [items]="[
    { id: 'trade-name', term: 'Trade name', value: 'Example Trading Establishment', actions: [{ value: 'change', label: 'Change', href: '/requests/new/trade-name' }] },
    { id: 'registration', term: 'Commercial registration number', value: '7001234567', actions: [{ value: 'change', label: 'Change', href: '/requests/new/registration' }] },
    { id: 'address', term: 'Work address', actions: [{ value: 'add', label: 'Add', href: '/requests/new/address' }] },
  ]"
/>`
```

## Variants and states

The term, the answer and the actions of a row stand in columns that line up across the rows, and below a viewport width of 40rem they stand below each other. A printed page keeps the answers and leaves out the links and buttons of the rows and of the card, and the stylesheet avoids a page break inside a row.

### Answers under a heading

SummaryCard is a section that its heading names. `headingLevel` is 3 unless it is set; choose the level that follows the headings of the page around the card. The links or buttons beside the heading change the whole group, such as one link back to the step, and the rows of such a card need no actions of their own.

```html live example=card static
<section class="hw-card hw-summary-card" aria-labelledby="establishment-title">
  <div class="hw-summary-card-header">
    <h3 class="hw-summary-card-title" id="establishment-title">Establishment</h3>
    <div class="hw-summary-card-actions"><a class="hw-link" href="/requests/new/establishment">Change establishment</a></div>
  </div>
  <dl class="hw-summary-list">
    <div class="hw-summary-row"><dt class="hw-summary-term">Trade name</dt><dd class="hw-summary-value"><bdi>Example Trading Establishment</bdi></dd></div>
    <div class="hw-summary-row"><dt class="hw-summary-term">Commercial registration number</dt><dd class="hw-summary-value"><bdi>7001234567</bdi></dd></div>
  </dl>
</section>
```

```tsx live example=card
<SummaryCard title="Establishment" actions={<Link href="/requests/new/establishment">Change establishment</Link>}>
  <SummaryList
    missingMessage="Not provided"
    items={[
      { id: 'trade-name', term: 'Trade name', value: 'Example Trading Establishment' },
      { id: 'registration', term: 'Commercial registration number', value: '7001234567' },
    ]}
  />
</SummaryCard>
```

```vue live example=card
<SummaryCard title="Establishment">
  <template #actions><Link href="/requests/new/establishment">Change establishment</Link></template>
  <SummaryList
    missing-message="Not provided"
    :items="[
      { id: 'trade-name', term: 'Trade name', value: 'Example Trading Establishment' },
      { id: 'registration', term: 'Commercial registration number', value: '7001234567' },
    ]"
  />
</SummaryCard>
```

```ts live example=card framework=angular
template: `<hw-summary-card title="Establishment">
  <a hwLink hwSummaryCardActions href="/requests/new/establishment">Change establishment</a>
  <hw-summary-list
    missingMessage="Not provided"
    [items]="[
      { id: 'trade-name', term: 'Trade name', value: 'Example Trading Establishment' },
      { id: 'registration', term: 'Commercial registration number', value: '7001234567' },
    ]"
  />
</hw-summary-card>`
```

### Buttons that act on a row

An action with `href` is a link, and an action without it is a button that the application handles. A button is rendered only while the application listens for it, and it reports the `id` of its item and its own `value`. The list removes no row by itself: in the React, Vue and Angular examples the handler takes the item out of `items`, and focus moves on to the next row. Where the reader cannot add the item again, ask for a confirmation first, for example in a [Dialog](./dialog.md). The `html` block holds no script, so its buttons do nothing; the handler for them follows the example.

```html live example=remove static
<dl class="hw-summary-list" data-hw="summary-list">
  <div class="hw-summary-row" data-hw-item="lease">
    <dt class="hw-summary-term">Lease contract</dt>
    <dd class="hw-summary-value"><bdi>lease-contract.pdf</bdi></dd>
    <dd class="hw-summary-actions">
      <a class="hw-link" href="/requests/new/lease" aria-label="Replace lease contract">Replace</a>
      <button type="button" class="hw-button" data-variant="link" data-hw-action="remove" aria-label="Remove lease contract">Remove</button>
    </dd>
  </div>
  <div class="hw-summary-row" data-hw-item="plan">
    <dt class="hw-summary-term">Site plan</dt>
    <dd class="hw-summary-value"><bdi>site-plan.pdf</bdi></dd>
    <dd class="hw-summary-actions">
      <a class="hw-link" href="/requests/new/plan" aria-label="Replace site plan">Replace</a>
      <button type="button" class="hw-button" data-variant="link" data-hw-action="remove" aria-label="Remove site plan">Remove</button>
    </dd>
  </div>
</dl>
```

```tsx live example=remove
import { useState } from 'react';
import { SummaryList } from '@hawiyah/react';

export default function Example() {
  const [items, setItems] = useState([
    { id: 'lease', term: 'Lease contract', value: 'lease-contract.pdf', actions: [{ value: 'replace', label: 'Replace', href: '/requests/new/lease' }, { value: 'remove', label: 'Remove' }] },
    { id: 'plan', term: 'Site plan', value: 'site-plan.pdf', actions: [{ value: 'replace', label: 'Replace', href: '/requests/new/plan' }, { value: 'remove', label: 'Remove' }] },
  ]);
  return (
    <SummaryList
      items={items}
      missingMessage="Not provided"
      getActionLabel={(action, item) => `${action.label} ${item.term.toLowerCase()}`}
      onAction={({ item }) => setItems((current) => current.filter(({ id }) => id !== item))}
    />
  );
}
```

```vue live example=remove
<script setup lang="ts">
import { ref } from 'vue';
import { SummaryList } from '@hawiyah/vue';

const items = ref([
  { id: 'lease', term: 'Lease contract', value: 'lease-contract.pdf', actions: [{ value: 'replace', label: 'Replace', href: '/requests/new/lease' }, { value: 'remove', label: 'Remove' }] },
  { id: 'plan', term: 'Site plan', value: 'site-plan.pdf', actions: [{ value: 'replace', label: 'Replace', href: '/requests/new/plan' }, { value: 'remove', label: 'Remove' }] },
]);

function remove(item: string) {
  items.value = items.value.filter(({ id }) => id !== item);
}
</script>

<template>
  <SummaryList
    :items="items"
    missing-message="Not provided"
    :get-action-label="(action, item) => `${action.label} ${item.term.toLowerCase()}`"
    @action="({ item }) => remove(item)"
  />
</template>
```

```ts live example=remove framework=angular
import { Component, signal } from '@angular/core';
import { HwSummaryListComponent, type HwSummaryListAction, type HwSummaryListItem } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwSummaryListComponent],
  template: `
    <hw-summary-list
      [items]="items()"
      missingMessage="Not provided"
      [getActionLabel]="actionLabel"
      (action)="remove($event.item)"
    />
  `,
})
export class ExampleComponent {
  readonly items = signal<HwSummaryListItem[]>([
    { id: 'lease', term: 'Lease contract', value: 'lease-contract.pdf', actions: [{ value: 'replace', label: 'Replace', href: '/requests/new/lease' }, { value: 'remove', label: 'Remove' }] },
    { id: 'plan', term: 'Site plan', value: 'site-plan.pdf', actions: [{ value: 'replace', label: 'Replace', href: '/requests/new/plan' }, { value: 'remove', label: 'Remove' }] },
  ]);

  readonly actionLabel = (action: HwSummaryListAction, item: HwSummaryListItem): string => `${action.label} ${item.term.toLowerCase()}`;

  remove(item: string): void {
    this.items.update((current) => current.filter(({ id }) => id !== item));
  }
}
```

In vanilla markup the application creates the controller itself and removes the row in its handler. The list then carries no `data-hw`, because `enhance()` would create a second controller for it:

```ts
import { createSummaryList } from '@hawiyah/vanilla';

const list = document.querySelector<HTMLElement>('.hw-summary-list')!;
createSummaryList(list, {
  onAction: ({ item }) => list.querySelector(`[data-hw-item="${item}"]`)?.remove(),
});
```

Where all the names follow one pattern, the list can carry them as a template, and its links and buttons need no `aria-label`:

```html
<dl class="hw-summary-list" data-hw="summary-list" data-hw-action-label="{label} {term}">
```

### Custom content of an answer

An answer can hold more than plain text, such as a link to the file that the reader attached. In React the `value` of an item is any node; in Vue the `value` slot, and in Angular the `valueTemplate`, renders every answer that has a value and receives its item. The list isolates a plain answer from the direction of the page and leaves custom content as it is, so the examples write the file name in a `bdi` element.

```html live example=content static
<dl class="hw-summary-list">
  <div class="hw-summary-row"><dt class="hw-summary-term">Lease contract</dt><dd class="hw-summary-value"><a class="hw-link" href="/requests/new/files/lease"><bdi>lease-contract.pdf</bdi></a></dd></div>
  <div class="hw-summary-row"><dt class="hw-summary-term">Site plan</dt><dd class="hw-summary-value"><a class="hw-link" href="/requests/new/files/plan"><bdi>site-plan.pdf</bdi></a></dd></div>
</dl>
```

```tsx live example=content
<SummaryList
  missingMessage="Not provided"
  items={[
    { id: 'lease', term: 'Lease contract', value: <Link href="/requests/new/files/lease"><bdi>lease-contract.pdf</bdi></Link> },
    { id: 'plan', term: 'Site plan', value: <Link href="/requests/new/files/plan"><bdi>site-plan.pdf</bdi></Link> },
  ]}
/>
```

```vue live example=content
<SummaryList
  missing-message="Not provided"
  :items="[
    { id: 'lease', term: 'Lease contract', value: 'lease-contract.pdf' },
    { id: 'plan', term: 'Site plan', value: 'site-plan.pdf' },
  ]"
>
  <template #value="{ item }"><Link :href="'/requests/new/files/' + item.id"><bdi>{{ item.value }}</bdi></Link></template>
</SummaryList>
```

```ts live example=content framework=angular
template: `<ng-template #file let-item><a hwLink [href]="'/requests/new/files/' + item.id"><bdi>{{ item.value }}</bdi></a></ng-template>
<hw-summary-list
  missingMessage="Not provided"
  [valueTemplate]="file"
  [items]="[
    { id: 'lease', term: 'Lease contract', value: 'lease-contract.pdf' },
    { id: 'plan', term: 'Site plan', value: 'site-plan.pdf' },
  ]"
/>`
```

## API

### JavaScript

Table: Options of createSummaryList

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `getActionLabel` | `(action: SummaryListAction, item: SummaryListItem) => string` | `false` | — |
| `onAction` | `(event: SummaryListActionEvent) => void` | `false` | — |

A list without buttons, and a card around it, are markup alone. Write a `dl` with the class `hw-summary-list` and, for each answer, a `div` with the class `hw-summary-row` that holds a `dt` with the class `hw-summary-term`, a `dd` with the class `hw-summary-value` and, where needed, a second `dd` with the class `hw-summary-actions` for the links and buttons. Write a plain answer in a `bdi` element; a missing answer has `data-missing="true"` on its `dd` and says so in text. The card is a `section` with the classes `hw-card` and `hw-summary-card`, named by its heading with `aria-labelledby`. It holds a `div` with the class `hw-summary-card-header`, in which the heading has the class `hw-summary-card-title` and an optional `div` with the class `hw-summary-card-actions` follows it, and then the list.

`createSummaryList(root, options)` binds the buttons of a list, and `enhance()` does so for a `dl` with `data-hw="summary-list"`. Write the value of the action on the button in `data-hw-action` and the `id` of the item on its row in `data-hw-item`. When the reader activates the button, the controller dispatches `hw:change` on the list and calls `onAction`; both report the `id` of the item and the value of the action, and the event carries them in its detail under the key action. A disabled button reports nothing. `getActionLabel` names each link and button whose name the markup does not give in `aria-label`, `aria-labelledby` or a visually hidden text with the class `hw-sr-only`. Without the option the controller reads the template of the list, shown under [Buttons that act on a row](#buttons-that-act-on-a-row), in which {label}, {term} and {value} stand for the visible label, the term and the answer. The controller gives the list a `tabindex` of -1 when it has none, because the list takes focus when no button is left to take it. The returned controller has `refresh()`, which names the links and buttons of rows that were added later and moves focus on when a row was removed after `onAction` had returned, and `destroy()`, which restores the attributes.

### React

Table: Props of SummaryList and SummaryCard

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly SummaryListItem[]` | `true` | — |
| `missingMessage` | `string` | `true` | — |
| `getActionLabel` | `(action: SummaryListAction, item: SummaryListItem) => string` | `false` | — |
| `onAction` | `(event: SummaryListActionEvent) => void` | `false` | — |
| `SummaryCard title` | `string` | `true` | — |
| `SummaryCard headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `SummaryCard actions` | `ReactNode` | `false` | — |

A `SummaryListItem` has an `id`, which only one item of the list may have, a `term`, a `value` that is any React node, and optional `actions`. An item without a `value`, or with a `value` that is empty or only spaces, is a missing answer and shows `missingMessage`; the number 0 is an answer. A `SummaryListAction` has a `value`, which only one action of the row may have, a visible `label` and an optional `href`. An action with `href` is a link; an action without it is a button that is rendered only while `onAction` is given. `onAction` receives a `SummaryListActionEvent`, an object with two fields: item is the `id` of the item, and action is the `value` of the action. `getActionLabel` receives the action and its item and returns the full accessible name; it is required once an item has actions. A string or a number is rendered in a `bdi` element and any other node as it is. The other props of a native `dl` reach the list.

SummaryCard takes the `title`, which names the section, `headingLevel` and `actions`, which stand beside the heading; its children follow them. An `aria-label` or `aria-labelledby` replaces the name that the heading gives. The other props of a native `section` reach the card.

### Vue

Table: Props, events and slots of SummaryList and SummaryCard

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `items` | prop | `readonly SummaryListItem[]` | `true` | — |
| `missingMessage` | prop | `string` | `true` | — |
| `getActionLabel` | prop | `(action: SummaryListAction, item: SummaryListItem) => string` | `false` | — |
| `onAction` | prop | `((event: SummaryListActionEvent) => void) \| ((event: SummaryListActionEvent) => void)[]` | `false` | — |
| `value` | slot | — | `false` | — |
| `SummaryCard title` | prop | `string` | `true` | — |
| `SummaryCard headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `SummaryCard actions` | slot | — | `false` | — |
| `SummaryCard default` | slot | — | `false` | — |

`items`, `missingMessage` and `getActionLabel` behave as in React; the `value` of an item is a string. Listen with a handler for the action event, which the declaration lists as the prop `onAction` (written @action in a template): a bound listener renders the actions without `href` as buttons and receives the same object as in React. The `value` slot renders every answer that has a value in place of the `bdi` element, with the item and its index as slot props; a missing answer keeps `missingMessage`. Other attributes reach the `dl`.

SummaryCard takes `title` and `headingLevel`. The `actions` slot stands beside the heading, and the default slot, which holds the list, follows them. An `aria-label` or `aria-labelledby` replaces the name that the heading gives, and other attributes reach the `section`.

### Angular

Table: Inputs, outputs and content of hw-summary-list and hw-summary-card

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `items` | input | `readonly HwSummaryListItem[]` | `true` | — |
| `missingMessage` | input | `string` | `true` | — |
| `getActionLabel` | input | `(action: HwSummaryListAction, item: HwSummaryListItem) => string` | `false` | — |
| `valueTemplate` | input | `TemplateRef<{ $implicit: HwSummaryListItem; index: number }>` | `false` | — |
| `action` | output | `HwSummaryListActionEvent` | `false` | — |
| `hw-summary-card aria-label` | input | `string \| null` | `false` | `null` |
| `hw-summary-card aria-labelledby` | input | `string \| null` | `false` | `null` |
| `hw-summary-card aria-describedby` | input | `string \| null` | `false` | `null` |
| `hw-summary-card title` | input | `string` | `true` | — |
| `hw-summary-card headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `hw-summary-card [hwSummaryCardActions]` | content | — | `false` | — |
| `hw-summary-card *` | content | — | `false` | — |

`HwSummaryListComponent` (`hw-summary-list`) renders the `dl` inside its host element. `items`, `missingMessage` and `getActionLabel` behave as in React; the `value` of an item is a string. An action without `href` is a button that is rendered while a listener is bound to the output `action`, which emits the same object as in React. `valueTemplate` renders every answer that has a value in place of the `bdi` element; its context holds the item as the implicit value and its index. An `aria-label`, `aria-labelledby` or `aria-describedby` written on the host names or describes the `dl`, and the host keeps none of them.

`HwSummaryCardComponent` (`hw-summary-card`) renders the `section` inside its host element. Content marked `hwSummaryCardActions` stands beside the heading, and other content, such as the list, follows. The region of the actions is always rendered, and the stylesheet hides it while it is empty. The three ARIA inputs reach the `section`, where an `aria-label` or `aria-labelledby` replaces the name that the heading gives; an `id` or a class stays on the host.

## Accessibility

SummaryList is a native `dl`, which assistive technology exposes as a list of terms with their answers. The links and buttons of a row stand in a `dd` of their own after the answer and keep the keyboard behaviour of the native elements.

Table: Keyboard interaction of SummaryList

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus to the next link or button, row by row, and from the last one to the next control of the page. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves focus to the previous link or button, and from the first one to the previous control of the page. |
| <kbd>Enter</kbd> | Follows the focused link or activates the focused button. |
| <kbd>Space</kbd> | Activates the focused button. |

### Names of the links and buttons

- Let `getActionLabel` return the visible label followed by the subject of the row, such as "Change trade name". The name contains the visible label, so a reader who speaks that label reaches the control.
- Give no two rows the same name. A reader who goes through the links or the buttons alone has only the name to tell the answers apart.
- In development the console reports a missing name, a name that does not contain the visible label, and a name that two rows share.
- A missing answer is stated in text and does not depend on its muted colour. Whether the answer is required is decided and checked by the application.

### Focus after a row is removed

- When the application removes the row or the button after its activation, focus moves to the same action of the next row that has it, otherwise of the previous row, otherwise to the list. A row without that action is passed over.
- The row may leave later than the activation, for example once the server has answered. Focus that the reader or the application has placed elsewhere by then stays there.
- After the last row, focus is on an empty list. An application that shows a text in place of the list moves focus to that text, which then needs a `tabindex` of -1.
- While a confirmation dialog is open, focus stays in the dialog and moves on when the dialog has closed. Close the dialog before the application takes it out of the page.
- The list does not announce that a row was removed. When the reader needs to be told, state it in a message of the application, for example in a [ToastRegion](./toast-region.md).

## RTL and localisation

SummaryList and SummaryCard have no built-in text. The terms, the answers, the labels of the actions, the title of the card and the texts of `missingMessage` and `getActionLabel` are written by the application in the language of the page. The columns follow the direction of the page: the term stands at the reading start and the actions at the reading end.

- A plain answer is isolated in a `bdi` element, so a registration number, an email address or a file name in Latin script keeps its own order inside Arabic text. Custom content is not isolated: write `bdi` around such a value in it.
- `getActionLabel` returns the whole name, so that each language can order the action and the term as it needs.
- One text of `missingMessage` serves every missing answer of the list, so phrase it to agree with each term.
- The list formats no number, date or amount. Write each answer in the form that the application uses for its language.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of SummaryList; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The [design principles](../design-principles.md) name correction, review and confirmation as steps that follow the application in a service journey. SummaryList is the component for the review, and its links lead back to the correction.
- SummaryList and SummaryCard are listed among the new content and status components in the [roadmap](../roadmap.md). The notes record no mapping of a supplied Platforms Code file to them.
