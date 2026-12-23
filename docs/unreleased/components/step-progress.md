# StepProgress

StepProgress shows where the reader is in a sequence of steps: as a list of the steps on wide screens, and as a ring with the current and the next step on narrow ones. The application owns the progress.

## Example

From a viewport width of 60rem the component shows the ordered list of [Stepper](./stepper.md), with the steps below each other. Below that width it shows a ring that fills with the progress, the place in the sequence in words, the current step and the next step. Only one of the two is displayed at a time. In the `html` block the texts stand on the root, and the controller fills the ring and the text beside it.

Use StepProgress with a form of several steps that readers also fill in on a phone. Use [Stepper](./stepper.md) where the whole list has room at every width, and [Progress](./progress.md) where the task has a measured length instead of steps.

The application checks and stores the answers of a step before it moves the progress, and then moves focus to the heading of the new step.

```html live example=request static differences=step-progress-adapter-markup
<div class="hw-stepper-responsive" data-hw="step-progress" data-display="responsive" data-tone="primary"
  data-hw-label="Request progress" data-hw-complete-label="Completed" data-hw-upcoming-label="Not started"
  data-hw-progress-label="Step {position} of {total}" data-hw-next-label="Next: {label}">
  <ol class="hw-stepper">
    <li class="hw-step" data-hw-value="establishment"><span>Establishment</span></li>
    <li class="hw-step" data-hw-value="documents" aria-current="step"><span>Documents</span></li>
    <li class="hw-step" data-hw-value="review"><span>Review</span></li>
    <li class="hw-step" data-hw-value="submission"><span>Submission</span></li>
  </ol>
  <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
</div>
```

```tsx live example=request
<StepProgress
  label="Request progress"
  current="documents"
  completeLabel="Completed"
  upcomingLabel="Not started"
  getProgressLabel={(position, total) => 'Step ' + position + ' of ' + total}
  getNextLabel={(item) => 'Next: ' + item.label}
  items={[
    { value: 'establishment', label: 'Establishment' },
    { value: 'documents', label: 'Documents' },
    { value: 'review', label: 'Review' },
    { value: 'submission', label: 'Submission' },
  ]}
/>
```

```vue live example=request
<StepProgress
  label="Request progress"
  current="documents"
  complete-label="Completed"
  upcoming-label="Not started"
  :get-progress-label="(position, total) => 'Step ' + position + ' of ' + total"
  :get-next-label="(item) => 'Next: ' + item.label"
  :items="[
    { value: 'establishment', label: 'Establishment' },
    { value: 'documents', label: 'Documents' },
    { value: 'review', label: 'Review' },
    { value: 'submission', label: 'Submission' },
  ]"
/>
```

```ts live example=request framework=angular
template: `<hw-step-progress
  label="Request progress"
  current="documents"
  completeLabel="Completed"
  upcomingLabel="Not started"
  [getProgressLabel]="(position, total) => 'Step ' + position + ' of ' + total"
  [getNextLabel]="(item) => 'Next: ' + item.label"
  [items]="[
    { value: 'establishment', label: 'Establishment' },
    { value: 'documents', label: 'Documents' },
    { value: 'review', label: 'Review' },
    { value: 'submission', label: 'Submission' },
  ]"
/>`
```

## Variants and states

`display` is `responsive` unless it is set. A printed page keeps the marks of the ring and of the list. A4 paper in portrait is narrower than 60rem, so `responsive` prints the view with the ring.

### Moving to the next step

The application moves the progress: it changes `current` or `activeIndex`, and both views follow. In the React, Vue and Angular examples the two buttons change `activeIndex`. The `html` block holds no script, so its buttons do nothing; the call that moves the progress follows the example.

```html live example=move static differences=step-progress-adapter-markup
<div class="hw-stack">
  <div class="hw-stepper-responsive" data-hw="step-progress" data-display="responsive" data-tone="primary"
    data-hw-label="Request progress" data-hw-complete-label="Completed" data-hw-upcoming-label="Not started"
    data-hw-progress-label="Step {position} of {total}" data-hw-next-label="Next: {label}">
    <ol class="hw-stepper">
      <li class="hw-step" data-hw-value="establishment" aria-current="step"><span>Establishment</span></li>
      <li class="hw-step" data-hw-value="documents"><span>Documents</span></li>
      <li class="hw-step" data-hw-value="review"><span>Review</span></li>
    </ol>
    <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
  </div>
  <div class="hw-inline">
    <button type="button" class="hw-button" data-variant="secondary" data-size="md">Back</button>
    <button type="button" class="hw-button" data-variant="primary" data-size="md">Continue</button>
  </div>
</div>
```

```tsx live example=move
import { useState } from 'react';
import { Button, StepProgress } from '@hawiyah/react';

const steps = [
  { value: 'establishment', label: 'Establishment' },
  { value: 'documents', label: 'Documents' },
  { value: 'review', label: 'Review' },
];

export default function Example() {
  const [index, setIndex] = useState(0);
  return (
    <div className="hw-stack">
      <StepProgress
        label="Request progress"
        activeIndex={index}
        items={steps}
        completeLabel="Completed"
        upcomingLabel="Not started"
        getProgressLabel={(position, total) => `Step ${position} of ${total}`}
        getNextLabel={(item) => `Next: ${item.label}`}
      />
      <div className="hw-inline">
        <Button variant="secondary" onClick={() => setIndex((current) => Math.max(0, current - 1))}>Back</Button>
        <Button onClick={() => setIndex((current) => Math.min(steps.length - 1, current + 1))}>Continue</Button>
      </div>
    </div>
  );
}
```

```vue live example=move
<script setup lang="ts">
import { ref } from 'vue';
import { Button, StepProgress } from '@hawiyah/vue';

const steps = [
  { value: 'establishment', label: 'Establishment' },
  { value: 'documents', label: 'Documents' },
  { value: 'review', label: 'Review' },
];
const index = ref(0);
</script>

<template>
  <div class="hw-stack">
    <StepProgress
      label="Request progress"
      :active-index="index"
      :items="steps"
      complete-label="Completed"
      upcoming-label="Not started"
      :get-progress-label="(position, total) => `Step ${position} of ${total}`"
      :get-next-label="(item) => `Next: ${item.label}`"
    />
    <div class="hw-inline">
      <Button variant="secondary" @click="index = Math.max(0, index - 1)">Back</Button>
      <Button @click="index = Math.min(steps.length - 1, index + 1)">Continue</Button>
    </div>
  </div>
</template>
```

```ts live example=move framework=angular
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwStepProgressComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwButtonDirective, HwStepProgressComponent],
  template: `
    <div class="hw-stack">
      <hw-step-progress
        label="Request progress"
        [activeIndex]="index()"
        [items]="steps"
        completeLabel="Completed"
        upcomingLabel="Not started"
        [getProgressLabel]="progressLabel"
        [getNextLabel]="nextLabel"
      />
      <div class="hw-inline">
        <button hwButton variant="secondary" (click)="move(-1)">Back</button>
        <button hwButton (click)="move(1)">Continue</button>
      </div>
    </div>
  `,
})
export class ExampleComponent {
  readonly steps = [
    { value: 'establishment', label: 'Establishment' },
    { value: 'documents', label: 'Documents' },
    { value: 'review', label: 'Review' },
  ];
  readonly index = signal(0);

  readonly progressLabel = (position: number, total: number): string => `Step ${position} of ${total}`;
  readonly nextLabel = (item: { label: string }): string => `Next: ${item.label}`;

  move(by: number): void {
    this.index.update((current) => Math.min(this.steps.length - 1, Math.max(0, current + by)));
  }
}
```

In vanilla markup, an application that moves the progress creates the controller itself. The root then carries no `data-hw`, because `enhance()` would create a second controller for it:

```ts
import { createStepProgress } from '@hawiyah/vanilla';

const progress = createStepProgress(document.querySelector<HTMLElement>('.hw-stepper-responsive')!);
// Once the answers of the step are checked and stored:
progress.setActiveIndex(progress.activeIndex + 1);
```

### Ring at every width

`display="radial"` shows the ring at every width. Use it where the container is narrow on a wide screen too, such as a side panel or a card.

```html live example=radial static differences=step-progress-adapter-markup
<div class="hw-stepper-responsive" data-hw="step-progress" data-display="radial" data-tone="primary"
  data-hw-label="Request progress" data-hw-complete-label="Completed" data-hw-upcoming-label="Not started"
  data-hw-progress-label="Step {position} of {total}" data-hw-next-label="Next: {label}">
  <ol class="hw-stepper">
    <li class="hw-step" data-hw-value="establishment"><span>Establishment</span></li>
    <li class="hw-step" data-hw-value="documents"><span>Documents</span></li>
    <li class="hw-step" data-hw-value="review" aria-current="step"><span>Review</span></li>
    <li class="hw-step" data-hw-value="submission"><span>Submission</span></li>
  </ol>
  <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
</div>
```

```tsx live example=radial
<StepProgress
  display="radial"
  label="Request progress"
  current="review"
  completeLabel="Completed"
  upcomingLabel="Not started"
  getProgressLabel={(position, total) => 'Step ' + position + ' of ' + total}
  getNextLabel={(item) => 'Next: ' + item.label}
  items={[
    { value: 'establishment', label: 'Establishment' },
    { value: 'documents', label: 'Documents' },
    { value: 'review', label: 'Review' },
    { value: 'submission', label: 'Submission' },
  ]}
/>
```

```vue live example=radial
<StepProgress
  display="radial"
  label="Request progress"
  current="review"
  complete-label="Completed"
  upcoming-label="Not started"
  :get-progress-label="(position, total) => 'Step ' + position + ' of ' + total"
  :get-next-label="(item) => 'Next: ' + item.label"
  :items="[
    { value: 'establishment', label: 'Establishment' },
    { value: 'documents', label: 'Documents' },
    { value: 'review', label: 'Review' },
    { value: 'submission', label: 'Submission' },
  ]"
/>
```

```ts live example=radial framework=angular
template: `<hw-step-progress
  display="radial"
  label="Request progress"
  current="review"
  completeLabel="Completed"
  upcomingLabel="Not started"
  [getProgressLabel]="(position, total) => 'Step ' + position + ' of ' + total"
  [getNextLabel]="(item) => 'Next: ' + item.label"
  [items]="[
    { value: 'establishment', label: 'Establishment' },
    { value: 'documents', label: 'Documents' },
    { value: 'review', label: 'Review' },
    { value: 'submission', label: 'Submission' },
  ]"
/>`
```

### List at every width

`display="list"` shows the list at every width, also on a phone. The `description` of a step stands below its label. The ring shows the description of the current step only.

```html live example=list static differences=step-progress-adapter-markup
<div class="hw-stepper-responsive" data-hw="step-progress" data-display="list" data-tone="primary"
  data-hw-label="Request progress" data-hw-complete-label="Completed" data-hw-upcoming-label="Not started"
  data-hw-progress-label="Step {position} of {total}">
  <ol class="hw-stepper">
    <li class="hw-step" data-hw-value="establishment"><span>Establishment</span><p class="hw-hint">Name and registration</p></li>
    <li class="hw-step" data-hw-value="documents" aria-current="step"><span>Documents</span><p class="hw-hint">Contract and plan</p></li>
    <li class="hw-step" data-hw-value="review"><span>Review</span><p class="hw-hint">Check the answers</p></li>
  </ol>
  <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
</div>
```

```tsx live example=list
<StepProgress
  display="list"
  label="Request progress"
  current="documents"
  completeLabel="Completed"
  upcomingLabel="Not started"
  getProgressLabel={(position, total) => 'Step ' + position + ' of ' + total}
  items={[
    { value: 'establishment', label: 'Establishment', description: 'Name and registration' },
    { value: 'documents', label: 'Documents', description: 'Contract and plan' },
    { value: 'review', label: 'Review', description: 'Check the answers' },
  ]}
/>
```

```vue live example=list
<StepProgress
  display="list"
  label="Request progress"
  current="documents"
  complete-label="Completed"
  upcoming-label="Not started"
  :get-progress-label="(position, total) => 'Step ' + position + ' of ' + total"
  :items="[
    { value: 'establishment', label: 'Establishment', description: 'Name and registration' },
    { value: 'documents', label: 'Documents', description: 'Contract and plan' },
    { value: 'review', label: 'Review', description: 'Check the answers' },
  ]"
/>
```

```ts live example=list framework=angular
template: `<hw-step-progress
  display="list"
  label="Request progress"
  current="documents"
  completeLabel="Completed"
  upcomingLabel="Not started"
  [getProgressLabel]="(position, total) => 'Step ' + position + ' of ' + total"
  [items]="[
    { value: 'establishment', label: 'Establishment', description: 'Name and registration' },
    { value: 'documents', label: 'Documents', description: 'Contract and plan' },
    { value: 'review', label: 'Review', description: 'Check the answers' },
  ]"
/>`
```

### Before the first step and after the last

An `activeIndex` of -1 means that the sequence has not started, and an `activeIndex` equal to the number of items means that every step is complete; no step is current then. The position that `getProgressLabel` receives is 0 before the first step. It equals the total on the last step and also once every step is complete. The third argument, `complete`, is true only then, so the application can return another text for the end; in the markup `data-hw-progress-complete-label` holds it. The examples use the neutral `tone`, which replaces the brand colour of the ring and of the marks.

```html live example=ends static differences=step-progress-adapter-markup
<div class="hw-stack">
  <div class="hw-stepper-responsive" data-hw="step-progress" data-display="radial" data-tone="neutral"
    data-hw-label="Progress of request HW-2026-004512" data-hw-complete-label="Completed" data-hw-upcoming-label="Not started"
    data-hw-progress-label="Not started yet" data-hw-next-label="Next: {label}">
    <ol class="hw-stepper" data-active-index="-1">
      <li class="hw-step" data-hw-value="establishment"><span>Establishment</span></li>
      <li class="hw-step" data-hw-value="documents"><span>Documents</span></li>
    </ol>
    <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
  </div>
  <div class="hw-stepper-responsive" data-hw="step-progress" data-display="radial" data-tone="neutral"
    data-hw-label="Progress of request HW-2026-004513" data-hw-complete-label="Completed" data-hw-upcoming-label="Not started"
    data-hw-progress-label="All steps are complete">
    <ol class="hw-stepper" data-active-index="2">
      <li class="hw-step" data-hw-value="establishment"><span>Establishment</span></li>
      <li class="hw-step" data-hw-value="documents"><span>Documents</span></li>
    </ol>
    <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
  </div>
</div>
```

```tsx live example=ends
<div className="hw-stack">
  <StepProgress
    display="radial"
    tone="neutral"
    label="Progress of request HW-2026-004512"
    activeIndex={-1}
    completeLabel="Completed"
    upcomingLabel="Not started"
    getProgressLabel={() => 'Not started yet'}
    getNextLabel={(item) => 'Next: ' + item.label}
    items={[
      { value: 'establishment', label: 'Establishment' },
      { value: 'documents', label: 'Documents' },
    ]}
  />
  <StepProgress
    display="radial"
    tone="neutral"
    label="Progress of request HW-2026-004513"
    activeIndex={2}
    completeLabel="Completed"
    upcomingLabel="Not started"
    getProgressLabel={() => 'All steps are complete'}
    items={[
      { value: 'establishment', label: 'Establishment' },
      { value: 'documents', label: 'Documents' },
    ]}
  />
</div>
```

```vue live example=ends
<div class="hw-stack">
  <StepProgress
    display="radial"
    tone="neutral"
    label="Progress of request HW-2026-004512"
    :active-index="-1"
    complete-label="Completed"
    upcoming-label="Not started"
    :get-progress-label="() => 'Not started yet'"
    :get-next-label="(item) => 'Next: ' + item.label"
    :items="[
      { value: 'establishment', label: 'Establishment' },
      { value: 'documents', label: 'Documents' },
    ]"
  />
  <StepProgress
    display="radial"
    tone="neutral"
    label="Progress of request HW-2026-004513"
    :active-index="2"
    complete-label="Completed"
    upcoming-label="Not started"
    :get-progress-label="() => 'All steps are complete'"
    :items="[
      { value: 'establishment', label: 'Establishment' },
      { value: 'documents', label: 'Documents' },
    ]"
  />
</div>
```

```ts live example=ends framework=angular
template: `<div class="hw-stack">
  <hw-step-progress
    display="radial"
    tone="neutral"
    label="Progress of request HW-2026-004512"
    [activeIndex]="-1"
    completeLabel="Completed"
    upcomingLabel="Not started"
    [getProgressLabel]="() => 'Not started yet'"
    [getNextLabel]="(item) => 'Next: ' + item.label"
    [items]="[
      { value: 'establishment', label: 'Establishment' },
      { value: 'documents', label: 'Documents' },
    ]"
  />
  <hw-step-progress
    display="radial"
    tone="neutral"
    label="Progress of request HW-2026-004513"
    [activeIndex]="2"
    completeLabel="Completed"
    upcomingLabel="Not started"
    [getProgressLabel]="() => 'All steps are complete'"
    [items]="[
      { value: 'establishment', label: 'Establishment' },
      { value: 'documents', label: 'Documents' },
    ]"
  />
</div>`
```

## API

### JavaScript

Table: Options of createStepProgress

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `current` | `string` | `false` | — |
| `activeIndex` | `number` | `false` | — |
| `label` | `string` | `false` | — |
| `completeLabel` | `string` | `false` | — |
| `upcomingLabel` | `string` | `false` | — |
| `errorLabel` | `string` | `false` | — |
| `getProgressLabel` | `(position: number, total: number, complete: boolean) => string` | `false` | — |
| `getPreviousLabel` | `(item: StepProgressStep) => string` | `false` | — |
| `getNextLabel` | `(item: StepProgressStep) => string` | `false` | — |
| `formatValue` | `(value: number) => string` | `false` | — |
| `onStepSelect` | `(value: string) => void` | `false` | — |

Write a `div` with the class `hw-stepper-responsive`, `data-display` and `data-tone`. It holds the `ol` with the class `hw-stepper`, whose steps are `li` elements with the class `hw-step`, and a `div` with the class `hw-stepper-mobile`, which holds a `span` with the class `hw-stepper-ring` and a `div` with the class `hw-stepper-summary`. The stylesheet reads `data-display` and `data-tone`; the controller writes neither.

The ring and the summary may be empty, as in the examples, because the controller fills them. A page that is rendered on the server can write both views in full, so that they are right before the script runs. The controller then takes over the elements that it finds:

```html
<div class="hw-stepper-responsive" data-hw="step-progress" data-display="responsive" data-tone="primary"
  data-hw-label="Request progress" data-hw-complete-label="Completed" data-hw-upcoming-label="Not started"
  data-hw-progress-label="Step {position} of {total}" data-hw-next-label="Next: {label}">
  <ol class="hw-stepper" aria-label="Request progress">
    <li class="hw-step" data-hw-value="establishment" data-state="complete"><span>Establishment</span><span class="hw-sr-only" data-hw-step-status> Completed</span></li>
    <li class="hw-step" data-hw-value="documents" data-state="current" aria-current="step"><span>Documents</span></li>
    <li class="hw-step" data-hw-value="review" data-state="upcoming"><span>Review</span><span class="hw-sr-only" data-hw-step-status> Not started</span></li>
    <li class="hw-step" data-hw-value="submission" data-state="upcoming"><span>Submission</span><span class="hw-sr-only" data-hw-step-status> Not started</span></li>
  </ol>
  <div class="hw-stepper-mobile" role="group" aria-label="Request progress">
    <span class="hw-stepper-ring" aria-hidden="true" style="--hw-step-progress: 50%">2/4</span>
    <div class="hw-stepper-summary">
      <p class="hw-stepper-position">Step 2 of 4</p>
      <strong>Documents</strong>
      <p class="hw-stepper-next">Next: Review</p>
    </div>
  </div>
</div>
```

`createStepProgress(root, options)` keeps the two views on the same step, and `enhance()` creates it for a root with `data-hw="step-progress"`. A step holds its label in a `span` and, where needed, its description in a `p` with the class `hw-hint`. It carries its value in `data-hw-value` and may carry an explicit state in `data-status`, which takes precedence. The controller writes the state of each step as `createStepper` of [Stepper](./stepper.md) does, the progress of the ring in `--hw-step-progress`, its numbers, and the texts beside it. `activeIndex` overrides `current`; without either, the index in `data-active-index` of the list or the step with `aria-current="step"` is current.

`label`, `completeLabel`, `upcomingLabel` and `getProgressLabel` are required, and `errorLabel` as soon as a step has the state error. Each text is an option or an attribute of the root, as the `html` blocks of this page write them. The text of `getProgressLabel` is then a template with {position} and {total}, and the texts of `getPreviousLabel` and `getNextLabel`, in `data-hw-previous-label` and `data-hw-next-label`, are templates with {label} and {value}. `formatValue` is an option only. A list or a group that has a name in the markup keeps it. The returned controller has `current`, the value of the current step, and `activeIndex`, `setCurrent(value)`, `setActiveIndex(index)`, `refresh()` and `destroy()`. `setCurrent` with a value that no step has means that the sequence has not started. Call `refresh()` after the steps in the markup changed: the current step stays current, also at another place.

The label of a step can be a link, `a` with the class `hw-step-trigger` and its `href`, or a button: with `onStepSelect` the controller makes the buttons itself, without the option write `button` with the same class. The complete steps, the steps with an error and the current one are controls, an upcoming step only with `data-hw-selectable="true"`, and `data-hw-selectable="false"` keeps the label of a step plain text. A choice reaches `onStepSelect(value)` and the event `hw:change` with `detail.stepSelect`, and the application answers with `setCurrent(value)`.

### React

Table: Props of StepProgress

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly Item[]` | `true` | — |
| `current` | `string` | `false` | — |
| `activeIndex` | `number` | `false` | — |
| `completeLabel` | `string` | `true` | — |
| `upcomingLabel` | `string` | `true` | — |
| `errorLabel` | `string` | `false` | — |
| `getProgressLabel` | `(position: number, total: number, complete: boolean) => string` | `true` | — |
| `getPreviousLabel` | `(item: Item) => string` | `false` | — |
| `getNextLabel` | `(item: Item) => string` | `false` | — |
| `formatValue` | `(value: number) => string` | `false` | — |
| `onStepSelect` | `(value: string) => void` | `false` | — |
| `display` | `'responsive' \| 'radial' \| 'list'` | `false` | `'responsive'` |
| `tone` | `'primary' \| 'neutral'` | `false` | `'primary'` |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `label` | `string` | `false` | — |

`items` holds the steps. Each of them is a `StepItem`, or a type that extends it: an object with a `value`, a `label` and, where needed, a description, a status, which is one of current, complete, upcoming and error, an `href` and `selectable`. A step with the status error needs `errorLabel`; it is not complete, and at the place of the reader it is still the current step. `current` is the `value` of the current step. `activeIndex` is zero-based and overrides `current`, and an explicit status of an item takes precedence over both. An index outside the range from -1 to the number of items means that the sequence has not started. `getProgressLabel` returns the visible text of the place in the sequence, and `getPreviousLabel` and `getNextLabel` the texts for the steps before and after the current one; neither is called where there is no such step, and without the function no text stands there. `formatValue` prints the numbers in the ring and in the marks of the list, which are otherwise in Latin digits. One of `label`, `aria-label` and `aria-labelledby` is required and names both views. The label of the current step stands in both views, so give it no `id` when it is a node. The other props of a native `div` reach the root.

With an `href` the label of a step in the list is a link, and with `onStepSelect` a button, which reports the `value` of the step; the application answers with the next `current`. The complete steps, the steps with an error and the current one are controls, an upcoming step only with `selectable: true`, and `selectable: false` keeps a label plain text. The labels beside the ring are always text.

### Vue

Table: Props, events and slots of StepProgress

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `items` | prop | `readonly StepItem[]` | `true` | — |
| `current` | prop | `string` | `false` | — |
| `activeIndex` | prop | `number` | `false` | — |
| `label` | prop | `string` | `false` | — |
| `completeLabel` | prop | `string` | `true` | — |
| `upcomingLabel` | prop | `string` | `true` | — |
| `errorLabel` | prop | `string` | `false` | — |
| `getProgressLabel` | prop | `(position: number, total: number, complete: boolean) => string` | `true` | — |
| `getPreviousLabel` | prop | `(item: StepItem) => string` | `false` | — |
| `getNextLabel` | prop | `(item: StepItem) => string` | `false` | — |
| `formatValue` | prop | `(value: number) => string` | `false` | — |
| `display` | prop | `'responsive' \| 'radial' \| 'list'` | `false` | `'responsive'` |
| `tone` | prop | `'primary' \| 'neutral'` | `false` | `'primary'` |
| `stepSelect` | event | `(value: string) => void` | `false` | — |

The props behave as in React; the `label` and the `description` of an item are strings. An `aria-label` or `aria-labelledby` attribute names both views in place of `label`, and other attributes reach the root. The component has no slot. The labels of the steps are buttons only while the event `stepSelect` has a listener.

### Angular

Table: Inputs, outputs and content of hw-step-progress

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `label` | input | `string` | `false` | `''` |
| `items` | input | `readonly HwStepItem[]` | `true` | — |
| `current` | input | `string` | `false` | — |
| `activeIndex` | input | `number` | `false` | — |
| `completeLabel` | input | `string` | `true` | — |
| `upcomingLabel` | input | `string` | `true` | — |
| `errorLabel` | input | `string` | `false` | — |
| `getProgressLabel` | input | `(position: number, total: number, complete: boolean) => string` | `true` | — |
| `getPreviousLabel` | input | `(item: HwStepItem) => string` | `false` | — |
| `getNextLabel` | input | `(item: HwStepItem) => string` | `false` | — |
| `formatValue` | input | `(value: number) => string` | `false` | — |
| `display` | input | `'responsive' \| 'radial' \| 'list'` | `false` | `'responsive'` |
| `tone` | input | `'primary' \| 'neutral'` | `false` | `'primary'` |
| `stepSelected` | output | `string` | `false` | — |

`HwStepProgressComponent` applies to `hw-step-progress`, and the host element is the root: it carries the class `hw-stepper-responsive`, `data-display` and `data-tone`. The inputs behave as in React; the `label` and the `description` of an `HwStepItem` are strings. An `aria-label`, `aria-labelledby` or `aria-describedby` written on the host reaches the list and the group of the ring, and the host keeps none of them. The labels of the steps are buttons only while the output `stepSelected` is bound.

## Accessibility

The list is a native ordered list in which the current step has `aria-current="step"` and every other step has its state as visually hidden text. The view with the ring is a group. Both have the name that the application gives, and since one of them is displayed at a time, assistive technology exposes the progress once.

Table: Keyboard interaction of StepProgress

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus to the next step that is a link or a button, and from the last of them past the progress. Without such steps the progress is no tab stop. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves focus to the previous step that is a link or a button, or to the previous control of the page. |
| <kbd>Enter</kbd> | Follows the link of a step, or reports the choice of a step that is a button. |
| <kbd>Space</kbd> | Reports the choice of a step that is a button. |

- The ring and the numbers in it are hidden from assistive technology. `getProgressLabel` states the same in words beside the ring, so return a full text, such as "Step 2 of 4".
- The view with the ring names the current step and, with `getPreviousLabel` and `getNextLabel`, the steps beside it, all as text; a button that leads back belongs to the application.
- The state text of a step is part of the name of its link or button, such as "Establishment Completed".
- A change of the step is not announced. The application moves focus to the heading of the new step, so that the reader continues there. Give that heading a `tabindex` of -1 and focus it once the step is rendered, as [ConfirmationPanel](./confirmation-panel.md) shows for its own heading.
- With text of twice the size the labels and the descriptions of the list wrap, and the text beside the ring moves below it when the space is too small.

## RTL and localisation

StepProgress has no built-in text. The name, the labels and the descriptions of the steps, the state texts and the texts of `getProgressLabel`, `getPreviousLabel` and `getNextLabel` are written by the application in the language of the page. The list and the summary follow the direction of the page, and the ring fills clockwise from the top in both directions.

- `getProgressLabel`, `getPreviousLabel` and `getNextLabel` return the whole text, so that each language can order the numbers and the words as it needs.
- `formatValue` prints the numbers in the ring and in the marks of the list, for example in Arabic-Indic digits; the component does not choose digits from the language of the page. Use the same digits in `getProgressLabel`.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of StepProgress; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The [foundation reference](../dga-reference.md) records that the Form template describes a radial stepper for mobile and small screens, and derives from it the current progress, the context of the steps around it and an equivalent in text. It establishes no fixed breakpoint; the width of 60rem is a choice of Hawiyah.
- The [stepper notes](../stepper-states.md) describe the list, its states, the hidden state texts and the precedence of `activeIndex`, `current` and an explicit status, which StepProgress shares with Stepper.
- StepProgress is listed among the new content and status components in the [roadmap](../roadmap.md).
