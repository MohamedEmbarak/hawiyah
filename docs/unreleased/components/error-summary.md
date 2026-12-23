# ErrorSummary

ErrorSummary lists the errors that stopped a form from being sent and leads to each field. The application writes the title and one message for each error, and empties the list when nothing is wrong any more.

## Example

Place the summary at the start of the form, before its first field. The title says what happened, and each message is a link that says what to correct. The same message stands at the field as well, because the summary leads to the fields and does not replace their errors.

Use ErrorSummary for a form that the application checks after a submission. An error that belongs to no field, such as a service that does not answer, is an [Alert](./alert.md).

`items` holds the errors in the order of the fields. `fieldId` is the id of the control, or of the group or wrapper that holds it. In this example the errors are on the page from the start, so `autoFocus` is off. Leave it on in a form, so that the reader learns of the errors at once.

```html live example=basic static differences=error-summary-field-attributes
<div class="hw-stack">
  <div class="hw-error-summary" id="basic-errors" role="group" tabindex="-1" aria-labelledby="basic-errors-title" data-hw="error-summary" data-hw-auto-focus="false">
    <h2 class="hw-error-summary-title" id="basic-errors-title">The request was not sent</h2>
    <ul class="hw-error-summary-list">
      <li><a class="hw-link" href="#basic-name">Enter your full name.</a></li>
      <li><a class="hw-link" href="#basic-email">Enter an email address, such as name@example.com.</a></li>
    </ul>
  </div>
  <div class="hw-field">
    <label class="hw-label" for="basic-name" id="basic-name-label">Full name</label>
    <input class="hw-input" id="basic-name" name="full-name" autocomplete="name" aria-invalid="true" aria-describedby="basic-name-error">
    <p class="hw-error" id="basic-name-error">Enter your full name.</p>
  </div>
  <div class="hw-field">
    <label class="hw-label" for="basic-email" id="basic-email-label">Email address</label>
    <input class="hw-input" id="basic-email" name="email" type="email" autocomplete="email" aria-invalid="true" aria-describedby="basic-email-error">
    <p class="hw-error" id="basic-email-error">Enter an email address, such as name@example.com.</p>
  </div>
</div>
```

```tsx live example=basic
<div className="hw-stack">
  <ErrorSummary
    id="basic-errors"
    title="The request was not sent"
    autoFocus={false}
    items={[
      { fieldId: 'basic-name', message: 'Enter your full name.' },
      { fieldId: 'basic-email', message: 'Enter an email address, such as name@example.com.' },
    ]}
  />
  <TextField id="basic-name" label="Full name" name="full-name" autoComplete="name" error="Enter your full name." />
  <TextField id="basic-email" label="Email address" name="email" type="email" autoComplete="email" error="Enter an email address, such as name@example.com." />
</div>
```

```vue live example=basic
<div class="hw-stack">
  <ErrorSummary
    id="basic-errors"
    title="The request was not sent"
    :auto-focus="false"
    :items="[
      { fieldId: 'basic-name', message: 'Enter your full name.' },
      { fieldId: 'basic-email', message: 'Enter an email address, such as name@example.com.' },
    ]"
  />
  <TextField id="basic-name" label="Full name" name="full-name" autocomplete="name" error="Enter your full name." />
  <TextField id="basic-email" label="Email address" name="email" type="email" autocomplete="email" error="Enter an email address, such as name@example.com." />
</div>
```

```ts live example=basic framework=angular
template: `<div class="hw-stack">
  <hw-error-summary
    id="basic-errors"
    title="The request was not sent"
    [autoFocus]="false"
    [items]="[
      { fieldId: 'basic-name', message: 'Enter your full name.' },
      { fieldId: 'basic-email', message: 'Enter an email address, such as name@example.com.' },
    ]"
  />
  <hw-text-field controlId="basic-name" label="Full name" name="full-name" autocomplete="name" error="Enter your full name." />
  <hw-text-field controlId="basic-email" label="Email address" name="email" type="email" autocomplete="email" error="Enter an email address, such as name@example.com." />
</div>`
```

## Variants and states

### Introduction and heading level

Content between the title and the list tells the reader what to expect, such as that the other answers are kept. It is the children of the component in React, the default slot in Vue and projected content in Angular.

`headingLevel` fits the title into the headings of the page; it is 2 unless it is set. The link of this example names a [RadioGroup](./radio-group.md). It moves focus to the chosen option, or to the first available one while nothing is chosen.

```html live example=introduction static
<div class="hw-stack">
  <h2>Receiving the document</h2>
  <div class="hw-error-summary" id="introduction-errors" role="group" tabindex="-1" aria-labelledby="introduction-errors-title" data-hw="error-summary" data-hw-auto-focus="false">
    <h3 class="hw-error-summary-title" id="introduction-errors-title">One answer is missing</h3>
    <p>The other answers are kept.</p>
    <ul class="hw-error-summary-list">
      <li><a class="hw-link" href="#introduction-delivery">Choose how you would like to receive the document.</a></li>
    </ul>
  </div>
  <fieldset class="hw-field hw-radio-group" id="introduction-delivery" data-hw="radio-group" data-orientation="vertical" aria-describedby="introduction-delivery-error" aria-invalid="true">
    <legend class="hw-label">How would you like to receive the document?</legend>
    <div class="hw-choice-list">
      <label class="hw-choice" for="introduction-delivery-0"><input class="hw-radio" id="introduction-delivery-0" name="delivery" type="radio" value="post">By post</label>
      <label class="hw-choice" for="introduction-delivery-1"><input class="hw-radio" id="introduction-delivery-1" name="delivery" type="radio" value="branch">At a branch</label>
    </div>
    <p class="hw-error" id="introduction-delivery-error">Choose how you would like to receive the document.</p>
  </fieldset>
</div>
```

```tsx live example=introduction
<div className="hw-stack">
  <h2>Receiving the document</h2>
  <ErrorSummary
    id="introduction-errors"
    title="One answer is missing"
    headingLevel={3}
    autoFocus={false}
    items={[
      { fieldId: 'introduction-delivery', message: 'Choose how you would like to receive the document.' },
    ]}
  >
    <p>The other answers are kept.</p>
  </ErrorSummary>
  <RadioGroup
    id="introduction-delivery"
    label="How would you like to receive the document?"
    name="delivery"
    error="Choose how you would like to receive the document."
    options={[
      { value: 'post', label: 'By post' },
      { value: 'branch', label: 'At a branch' },
    ]}
  />
</div>
```

```vue live example=introduction
<div class="hw-stack">
  <h2>Receiving the document</h2>
  <ErrorSummary
    id="introduction-errors"
    title="One answer is missing"
    :heading-level="3"
    :auto-focus="false"
    :items="[
      { fieldId: 'introduction-delivery', message: 'Choose how you would like to receive the document.' },
    ]"
  >
    <p>The other answers are kept.</p>
  </ErrorSummary>
  <RadioGroup
    id="introduction-delivery"
    label="How would you like to receive the document?"
    name="delivery"
    error="Choose how you would like to receive the document."
    :options="[
      { value: 'post', label: 'By post' },
      { value: 'branch', label: 'At a branch' },
    ]"
  />
</div>
```

```ts live example=introduction framework=angular
template: `<div class="hw-stack">
  <h2>Receiving the document</h2>
  <hw-error-summary
    id="introduction-errors"
    title="One answer is missing"
    [headingLevel]="3"
    [autoFocus]="false"
    [items]="[
      { fieldId: 'introduction-delivery', message: 'Choose how you would like to receive the document.' },
    ]"
  >
    <p>The other answers are kept.</p>
  </hw-error-summary>
  <hw-radio-group
    controlId="introduction-delivery"
    label="How would you like to receive the document?"
    name="delivery"
    error="Choose how you would like to receive the document."
    [options]="[
      { value: 'post', label: 'By post' },
      { value: 'branch', label: 'At a branch' },
    ]"
  />
</div>`
```

### Field in a closed section

A link opens the closed `details` around its field before it moves focus, so an error is also reached inside a section of [Accordion](./accordion.md) or inside a [Collapsible](./collapsible.md). The link of this example leads to the first option of a [CheckboxGroup](./checkbox-group.md).

```html live example=closed-section static
<div class="hw-stack">
  <div class="hw-error-summary" id="closed-section-errors" role="group" tabindex="-1" aria-labelledby="closed-section-errors-title" data-hw="error-summary" data-hw-auto-focus="false">
    <h2 class="hw-error-summary-title" id="closed-section-errors-title">The request was not sent</h2>
    <ul class="hw-error-summary-list">
      <li><a class="hw-link" href="#closed-section-documents">Choose at least one document.</a></li>
    </ul>
  </div>
  <div class="hw-accordion" data-hw="accordion">
    <details class="hw-accordion-item">
      <summary class="hw-accordion-trigger"><h3 class="hw-accordion-heading">Documents</h3></summary>
      <div class="hw-accordion-content">
        <fieldset class="hw-field hw-checkbox-group" id="closed-section-documents" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="closed-section-documents-error" aria-invalid="true">
          <legend class="hw-label">Which documents will you bring?</legend>
          <div class="hw-choice-list">
            <label class="hw-choice" for="closed-section-documents-0"><input class="hw-checkbox" id="closed-section-documents-0" name="documents" type="checkbox" value="identity">National ID</label>
            <label class="hw-choice" for="closed-section-documents-1"><input class="hw-checkbox" id="closed-section-documents-1" name="documents" type="checkbox" value="address">Proof of address</label>
          </div>
          <p class="hw-error" id="closed-section-documents-error">Choose at least one document.</p>
        </fieldset>
      </div>
    </details>
  </div>
</div>
```

```tsx live example=closed-section
<div className="hw-stack">
  <ErrorSummary
    id="closed-section-errors"
    title="The request was not sent"
    autoFocus={false}
    items={[
      { fieldId: 'closed-section-documents', message: 'Choose at least one document.' },
    ]}
  />
  <Accordion
    items={[
      {
        value: 'documents',
        title: 'Documents',
        content: (
          <CheckboxGroup
            id="closed-section-documents"
            label="Which documents will you bring?"
            name="documents"
            error="Choose at least one document."
            options={[
              { value: 'identity', label: 'National ID' },
              { value: 'address', label: 'Proof of address' },
            ]}
          />
        ),
      },
    ]}
  />
</div>
```

```vue live example=closed-section
<div class="hw-stack">
  <ErrorSummary
    id="closed-section-errors"
    title="The request was not sent"
    :auto-focus="false"
    :items="[
      { fieldId: 'closed-section-documents', message: 'Choose at least one document.' },
    ]"
  />
  <Accordion :items="[{ value: 'documents', title: 'Documents' }]">
    <template #content>
      <CheckboxGroup
        id="closed-section-documents"
        label="Which documents will you bring?"
        name="documents"
        error="Choose at least one document."
        :options="[
          { value: 'identity', label: 'National ID' },
          { value: 'address', label: 'Proof of address' },
        ]"
      />
    </template>
  </Accordion>
</div>
```

```ts live example=closed-section framework=angular
template: `<div class="hw-stack">
  <hw-error-summary
    id="closed-section-errors"
    title="The request was not sent"
    [autoFocus]="false"
    [items]="[
      { fieldId: 'closed-section-documents', message: 'Choose at least one document.' },
    ]"
  />
  <hw-accordion [items]="[{ value: 'documents', title: 'Documents' }]" [contentTemplate]="documents" />
  <ng-template #documents>
    <hw-checkbox-group
      controlId="closed-section-documents"
      label="Which documents will you bring?"
      name="documents"
      error="Choose at least one document."
      [options]="[
        { value: 'identity', label: 'National ID' },
        { value: 'address', label: 'Proof of address' },
      ]"
    />
  </ng-template>
</div>`
```

### After a submission

Here the application checks the form itself. Send it without answers: the summary appears and takes focus. When the reader sends the form again and errors remain, the summary is already there, so the application calls `focus()`.

The form has the attribute novalidate. Without it the browser would stop the submission first and report one field in its own words.

```html live example=submission static differences=error-summary-field-attributes
<form class="hw-stack" novalidate>
  <div class="hw-error-summary" hidden></div>
  <div class="hw-field">
    <label class="hw-label" for="submission-name" id="submission-name-label">Full name<span class="hw-required-marker" aria-hidden="true"> *</span></label>
    <input class="hw-input" id="submission-name" name="full-name" autocomplete="name" required>
  </div>
  <fieldset class="hw-field hw-radio-group" id="submission-delivery" data-hw="radio-group" data-orientation="vertical">
    <legend class="hw-label">How would you like to receive the document?<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
    <div class="hw-choice-list">
      <label class="hw-choice" for="submission-delivery-0"><input class="hw-radio" id="submission-delivery-0" name="delivery" type="radio" value="post" required>By post</label>
      <label class="hw-choice" for="submission-delivery-1"><input class="hw-radio" id="submission-delivery-1" name="delivery" type="radio" value="branch" required>At a branch</label>
    </div>
  </fieldset>
  <div class="hw-inline">
    <button class="hw-button" data-variant="primary" data-size="md" type="submit">Send the request</button>
  </div>
</form>
```

```tsx live example=submission
import { useRef, useState } from 'react';
import { Button, ErrorSummary, RadioGroup, TextField, type ErrorSummaryItem } from '@hawiyah/react';

const deliveries = [
  { value: 'post', label: 'By post' },
  { value: 'branch', label: 'At a branch' },
];

export default function RequestForm() {
  const summary = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<ErrorSummaryItem[]>([]);
  const errorOf = (fieldId: string) => errors.find((error) => error.fieldId === fieldId)?.message;

  function check(form: HTMLFormElement) {
    const answers = new FormData(form);
    const found: ErrorSummaryItem[] = [];
    if (!answers.get('full-name')) found.push({ fieldId: 'submission-name', message: 'Enter your full name.' });
    if (!answers.get('delivery')) found.push({ fieldId: 'submission-delivery', message: 'Choose how you would like to receive the document.' });
    setErrors(found);
    if (found.length > 0) summary.current?.focus();
    // Without errors, the application sends the answers here.
  }

  return (
    <form className="hw-stack" noValidate onSubmit={(event) => { event.preventDefault(); check(event.currentTarget); }}>
      <ErrorSummary ref={summary} title="The request was not sent" items={errors} />
      <TextField id="submission-name" label="Full name" name="full-name" autoComplete="name" required error={errorOf('submission-name')} />
      <RadioGroup id="submission-delivery" label="How would you like to receive the document?" name="delivery" required options={deliveries} error={errorOf('submission-delivery')} />
      <div className="hw-inline">
        <Button type="submit">Send the request</Button>
      </div>
    </form>
  );
}
```

```vue live example=submission
<script setup lang="ts">
import { ref } from 'vue';
import { Button, ErrorSummary, RadioGroup, TextField, type ErrorSummaryItem } from '@hawiyah/vue';

const deliveries = [
  { value: 'post', label: 'By post' },
  { value: 'branch', label: 'At a branch' },
];
const summary = ref<{ focus(): void } | null>(null);
const errors = ref<ErrorSummaryItem[]>([]);
const errorOf = (fieldId: string) => errors.value.find((error) => error.fieldId === fieldId)?.message;

function check(form: HTMLFormElement) {
  const answers = new FormData(form);
  const found: ErrorSummaryItem[] = [];
  if (!answers.get('full-name')) found.push({ fieldId: 'submission-name', message: 'Enter your full name.' });
  if (!answers.get('delivery')) found.push({ fieldId: 'submission-delivery', message: 'Choose how you would like to receive the document.' });
  errors.value = found;
  if (found.length > 0) summary.value?.focus();
  // Without errors, the application sends the answers here.
}
</script>

<template>
  <form class="hw-stack" novalidate @submit.prevent="check($event.currentTarget as HTMLFormElement)">
    <ErrorSummary ref="summary" title="The request was not sent" :items="errors" />
    <TextField id="submission-name" label="Full name" name="full-name" autocomplete="name" required :error="errorOf('submission-name')" />
    <RadioGroup id="submission-delivery" label="How would you like to receive the document?" name="delivery" required :options="deliveries" :error="errorOf('submission-delivery')" />
    <div class="hw-inline">
      <Button type="submit">Send the request</Button>
    </div>
  </form>
</template>
```

```ts live example=submission framework=angular
import { Component, signal, viewChild } from '@angular/core';
import { HwButtonDirective, HwErrorSummaryComponent, HwRadioGroupComponent, HwTextFieldComponent, type HwErrorSummaryItem } from '@hawiyah/angular';

@Component({
  selector: 'app-request-form',
  imports: [HwButtonDirective, HwErrorSummaryComponent, HwRadioGroupComponent, HwTextFieldComponent],
  template: `
    <form #form class="hw-stack" novalidate (submit)="$event.preventDefault(); check(form)">
      <hw-error-summary title="The request was not sent" [items]="errors()" />
      <hw-text-field controlId="submission-name" label="Full name" name="full-name" autocomplete="name" [required]="true" [error]="errorOf('submission-name')" />
      <hw-radio-group controlId="submission-delivery" label="How would you like to receive the document?" name="delivery" [required]="true" [options]="deliveries" [error]="errorOf('submission-delivery')" />
      <div class="hw-inline">
        <button hwButton type="submit">Send the request</button>
      </div>
    </form>
  `,
})
export class RequestFormComponent {
  readonly deliveries = [
    { value: 'post', label: 'By post' },
    { value: 'branch', label: 'At a branch' },
  ];
  readonly errors = signal<HwErrorSummaryItem[]>([]);
  private readonly summary = viewChild.required(HwErrorSummaryComponent);

  errorOf(fieldId: string): string {
    return this.errors().find((error) => error.fieldId === fieldId)?.message ?? '';
  }

  check(form: HTMLFormElement): void {
    const answers = new FormData(form);
    const found: HwErrorSummaryItem[] = [];
    if (!answers.get('full-name')) found.push({ fieldId: 'submission-name', message: 'Enter your full name.' });
    if (!answers.get('delivery')) found.push({ fieldId: 'submission-delivery', message: 'Choose how you would like to receive the document.' });
    this.errors.set(found);
    if (found.length > 0) this.summary().focus();
    // Without errors, the application sends the answers here.
  }
}
```

The `html` block holds no script. In vanilla markup the application creates the controller itself, and the root then carries no `data-hw`, because `enhance()` would create a second controller for it. The script also writes each message at its field, as [Field](./field.md) describes:

```ts title="request-form.ts"
import { createErrorSummary, type ErrorSummaryItem } from '@hawiyah/vanilla';

const root = document.querySelector<HTMLElement>('.hw-error-summary')!;
const form = root.closest('form')!;
const summary = createErrorSummary(root, { title: 'The request was not sent' });

/** Writes the message of a field below it, or removes it. */
function showMessage(fieldId: string, message?: string) {
  const control = document.getElementById(fieldId)!;
  const field = control.closest('.hw-field')!;
  field.querySelector('.hw-error')?.remove();
  control.removeAttribute('aria-invalid');
  control.removeAttribute('aria-describedby');
  if (!message) return;
  const text = document.createElement('p');
  text.className = 'hw-error';
  text.id = `${fieldId}-error`;
  text.textContent = message;
  field.append(text);
  control.setAttribute('aria-invalid', 'true');
  control.setAttribute('aria-describedby', text.id);
}

form.addEventListener('submit', (event) => {
  const answers = new FormData(form);
  const found: ErrorSummaryItem[] = [];
  if (!answers.get('full-name')) found.push({ fieldId: 'submission-name', message: 'Enter your full name.' });
  if (!answers.get('delivery')) found.push({ fieldId: 'submission-delivery', message: 'Choose how you would like to receive the document.' });
  for (const fieldId of ['submission-name', 'submission-delivery']) {
    showMessage(fieldId, found.find((error) => error.fieldId === fieldId)?.message);
  }
  summary.update(found);
  if (found.length > 0) {
    event.preventDefault();
    summary.focus();
  }
});
```

The fields of this form have no hint. Where a field has one, `aria-describedby` names the hint and the message.

## API

### JavaScript

Table: Options of createErrorSummary

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | `false` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | — |
| `autoFocus` | `boolean` | `false` | — |
| `items` | `readonly ErrorSummaryItem[]` | `false` | — |

`createErrorSummary(root, options)` takes an element with the class `hw-error-summary`, and `enhance()` creates the same controller for `data-hw="error-summary"`. The controller writes `role="group"` and a `tabindex` of -1 where the markup has none, and it hides the root while nothing is listed.

An element with the class `hw-error-summary-title` in the markup is the title. Without one the controller writes a heading from `title`, or from `data-hw-title`. Its level is `headingLevel`, or `data-hw-heading-level`, or 2. `autoFocus` is on unless it is `false`, or `data-hw-auto-focus="false"` stands on the root.

A page that the server renders with its errors writes the list itself, as the examples do. The links then lead to their fields without a script as well. `items` replaces that list.

The controller returns three methods. `update(items)` shows another list, and an empty one hides the root. `focus()` moves focus to the summary, and `destroy()` restores the markup. The root dispatches no event.

### React

Table: Props of ErrorSummary

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `ReactNode` | `true` | — |
| `items` | `readonly ErrorSummaryItem[]` | `true` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `autoFocus` | `boolean` | `false` | `true` |

ErrorSummary renders nothing while `items` is empty. An `ErrorSummaryItem` has a `fieldId` and a `message`. `title` and the children are renderable content.

The other attributes of a native `div`, such as `id` and `className`, and `ref` reach the root. Call `focus()` of the ref after a repeated failed submission. An `aria-label` or `aria-labelledby` names the summary in place of the title.

### Vue

Table: Props, events and slots of ErrorSummary

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `title` | prop | `string` | `true` | — |
| `items` | prop | `readonly ErrorSummaryItem[]` | `true` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `autoFocus` | prop | `boolean` | `false` | `true` |
| `default` | slot | — | `false` | — |

ErrorSummary renders nothing while `items` is empty. An `ErrorSummaryItem` has a `fieldId` and a `message`. The default slot stands between the title and the list, and attributes such as `id` and `class` reach the root. The component emits no event.

A template ref gives `focus()`, which moves focus to the summary after a repeated failed submission, as in the example under [After a submission](#after-a-submission).

### Angular

Table: Inputs, outputs and content of hw-error-summary

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `title` | input | `string` | `true` | — |
| `items` | input | `readonly HwErrorSummaryItem[]` | `true` | — |
| `headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `autoFocus` | input | `boolean` | `false` | `true` |
| `*` | content | — | `false` | — |

`HwErrorSummaryComponent` applies to `hw-error-summary`. The host is the root: it carries the class, the role and the `id` that the application writes on it, and it is `hidden` while `items` is empty. An `HwErrorSummaryItem` has a `message` and a `fieldId`, which is the `controlId` of a [TextField](./text-field.md) or of another control. The `*` row is the content between the title and the list.

The method `focus()` of the component moves focus to the summary after a repeated failed submission, as in the example under [After a submission](#after-a-submission). With Angular Forms the application fills `items` from the errors of its form model. The component has no output.

## Accessibility

The summary has `role="group"` and is named by its title. When its errors appear, focus moves to it, so a screen reader announces its title and the reader goes on to the links. It has no alert role, because the move of focus already leads the reader to it.

Table: Keyboard interaction of ErrorSummary

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus from the summary to its first link, then to the next link and on into the form. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves focus to the previous link, and from the first link out of the summary. |
| <kbd>Enter</kbd> | Follows the link that has focus: its field comes into view and its control takes focus. |

- Focus moves to the summary when `items` goes from none to some, also when the page is shown with errors. A later change of the list moves no focus, so that a reader who corrects a field is not interrupted.
- A link moves focus to the control with the id. Where the id belongs to a group or a wrapper, focus goes to its chosen radio, or else to its first available field.
- The whole field comes into view with its label, also below a sticky header. The address of the page stays as it is.
- A field on a tab that is not shown cannot be reached: the application shows the tab first.
- An item without a `message` is left out, and a link whose id is not on the page does nothing. Each of them is reported once in the console during development.
- Each link is the message itself, so it makes sense when a screen reader lists the links of the page. State what to correct, not only that something is wrong.

## RTL and localisation

ErrorSummary has no built-in text: the application writes the title, the messages and the text between them in the language of the page. The summary and the marks of its list follow the direction of the page.

- Use the words of the label in the message, so that the reader recognises the field.
- An email address or another Latin text inside an Arabic message keeps its own direction; place it where the sentence still reads correctly, for example at its end.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of ErrorSummary; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The [foundation reference](../dga-reference.md) records that the supplied form instructions describe required fields, and asks to keep the validation understandable in both languages.
- No repository note records a summary of errors in the supplied material. The [notification notes](../nic-notifications.md) describe the banner and the dialog only, so the summary, its even border and its focus are decisions of Hawiyah.
- The links use the colours and the underline that the [link notes](../nic-links.md) map.
