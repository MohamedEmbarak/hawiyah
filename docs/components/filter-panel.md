# FilterPanel

FilterPanel is a form around the filters of a list; below a viewport width of 48rem, one button opens and closes it. FilterGroup folds the controls of one filter, and AppliedFilters shows the filters in use as chips that the reader can remove.

## Example

The panel holds the filters in groups, the button that applies them and a button that clears them. From a viewport width of 48rem all of these always show. Below that width the panel starts closed, and one button opens and closes it and states how many filters are in use, so the list stays near the top of a narrow page. The handlers in the React, Vue and Angular examples are placeholders that do nothing; the `html` block has none, so the browser submits its form.

Use FilterPanel when the reader narrows a list by several criteria and applies them together. The list itself, with its count, its order and its pages, belongs in a [ResultsView](./results-view.md). The panel is a part of the page and stands beside or above the list; for filters in a modal panel over the page, use [Drawer](./drawer.md). For one free text that searches a list, use [SearchField](./search-field.md); to fold sections of text, use [Accordion](./accordion.md).

The application supplies the controls and does the filtering. It reads the values, loads the list, states the number of results and stores the filters in use, for example in the address of the page, so that the reader can return to the same list. The panel must not stand inside another form.

```html live example=basic static differences=filter-panel-adapter-attributes
<form class="hw-filter-panel" data-hw="filter-panel" aria-label="Filter requests" method="get">
  <button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>Filter <span class="hw-filter-panel-count">2 applied</span></button>
  <div class="hw-filter-panel-content">
    <details class="hw-filter-group" open>
      <summary class="hw-filter-group-summary">Status</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field"><label class="hw-choice" for="basic-review"><input class="hw-checkbox" id="basic-review" name="status" value="review" type="checkbox" checked>Under review</label></div>
        <div class="hw-field"><label class="hw-choice" for="basic-documents"><input class="hw-checkbox" id="basic-documents" name="status" value="documents" type="checkbox" checked>Awaiting documents</label></div>
        <div class="hw-field"><label class="hw-choice" for="basic-completed"><input class="hw-checkbox" id="basic-completed" name="status" value="completed" type="checkbox">Completed</label></div>
      </div>
    </details>
    <details class="hw-filter-group" open>
      <summary class="hw-filter-group-summary">Location</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field">
          <label class="hw-label" for="basic-region" id="basic-region-label">Region</label>
          <select class="hw-select" id="basic-region" name="region">
            <option value="">All regions</option>
            <option value="riyadh">Riyadh</option>
            <option value="makkah">Makkah</option>
            <option value="eastern">Eastern Province</option>
          </select>
        </div>
      </div>
    </details>
    <div class="hw-filter-panel-actions">
      <button type="submit" class="hw-button" data-variant="primary" data-size="md">Apply filters</button>
      <button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-clear>Clear all</button>
    </div>
  </div>
</form>
```

```tsx live example=basic
<FilterPanel
  label="Filter requests"
  filterLabel="Filter"
  activeCount={2}
  getActiveMessage={(count) => count + ' applied'}
  applyLabel="Apply filters"
  clearLabel="Clear all"
  onApply={() => undefined}
  onClear={() => undefined}
>
  <FilterGroup label="Status">
    <Checkbox label="Under review" name="status" value="review" defaultChecked />
    <Checkbox label="Awaiting documents" name="status" value="documents" defaultChecked />
    <Checkbox label="Completed" name="status" value="completed" />
  </FilterGroup>
  <FilterGroup label="Location">
    <Select
      label="Region"
      name="region"
      placeholder="All regions"
      options={[
        { value: 'riyadh', label: 'Riyadh' },
        { value: 'makkah', label: 'Makkah' },
        { value: 'eastern', label: 'Eastern Province' },
      ]}
    />
  </FilterGroup>
</FilterPanel>
```

```vue live example=basic
<FilterPanel
  label="Filter requests"
  filter-label="Filter"
  :active-count="2"
  :get-active-message="(count) => count + ' applied'"
  apply-label="Apply filters"
  clear-label="Clear all"
  @apply="() => undefined"
  @clear="() => undefined"
>
  <FilterGroup label="Status">
    <Checkbox label="Under review" name="status" value="review" :default-value="true" />
    <Checkbox label="Awaiting documents" name="status" value="documents" :default-value="true" />
    <Checkbox label="Completed" name="status" value="completed" />
  </FilterGroup>
  <FilterGroup label="Location">
    <Select
      label="Region"
      name="region"
      placeholder="All regions"
      :options="[
        { value: 'riyadh', label: 'Riyadh' },
        { value: 'makkah', label: 'Makkah' },
        { value: 'eastern', label: 'Eastern Province' },
      ]"
    />
  </FilterGroup>
</FilterPanel>
```

```ts live example=basic framework=angular
template: `<hw-filter-panel
  label="Filter requests"
  filterLabel="Filter"
  [activeCount]="2"
  [getActiveMessage]="(count) => count + ' applied'"
  applyLabel="Apply filters"
  clearLabel="Clear all"
  (applied)="null"
  (cleared)="null"
>
  <hw-filter-group label="Status">
    <hw-checkbox label="Under review" name="status" submitValue="review" [value]="true" />
    <hw-checkbox label="Awaiting documents" name="status" submitValue="documents" [value]="true" />
    <hw-checkbox label="Completed" name="status" submitValue="completed" />
  </hw-filter-group>
  <hw-filter-group label="Location">
    <hw-select
      label="Region"
      name="region"
      placeholder="All regions"
      [options]="[
        { value: 'riyadh', label: 'Riyadh' },
        { value: 'makkah', label: 'Makkah' },
        { value: 'eastern', label: 'Eastern Province' },
      ]"
    />
  </hw-filter-group>
</hw-filter-panel>`
```

## Variants and states

The width that counts is that of the viewport, not that of the column that holds the panel, and the limit grows with the text size that the reader has set in the browser. In a layout with two columns, place the panel in the first area of a [Sidebar](./sidebar.md), and the chips and the list in the second:

```html
<div class="hw-sidebar">
  <form class="hw-filter-panel" data-hw="filter-panel">…</form>
  <div class="hw-stack">
    <div class="hw-applied-filters" data-hw="applied-filters">…</div>
    <section class="hw-results" data-hw="results-view">…</section>
  </div>
</div>
```

Unless the Sidebar is given another breakpoint, its areas stand below each other at the widths at which the button of the panel shows.

### Open from the start

Below 48rem a panel starts closed, while a group starts open at every width. A panel starts open with `data-open="true"` in vanilla markup, with `defaultOpen` in React and Vue and with `open` in Angular. A group starts closed when its `details` element has no `open` attribute in vanilla markup, when `defaultOpen` is false in React and Vue, and when `open` is false in Angular. A closed group keeps a long panel short. Its controls are submitted with the others, so leave a group open while it holds a filter in use.

```html live example=open static differences=filter-panel-adapter-attributes
<form class="hw-filter-panel" data-hw="filter-panel" aria-label="Filter requests" method="get" data-open="true">
  <button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>Filter</button>
  <div class="hw-filter-panel-content">
    <details class="hw-filter-group" open>
      <summary class="hw-filter-group-summary">Status</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field"><label class="hw-choice" for="open-review"><input class="hw-checkbox" id="open-review" name="status" value="review" type="checkbox">Under review</label></div>
        <div class="hw-field"><label class="hw-choice" for="open-documents"><input class="hw-checkbox" id="open-documents" name="status" value="documents" type="checkbox">Awaiting documents</label></div>
      </div>
    </details>
    <details class="hw-filter-group">
      <summary class="hw-filter-group-summary">Submission</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field"><label class="hw-choice" for="open-online"><input class="hw-checkbox" id="open-online" name="channel" value="online" type="checkbox">Sent online</label></div>
        <div class="hw-field"><label class="hw-choice" for="open-centre"><input class="hw-checkbox" id="open-centre" name="channel" value="centre" type="checkbox">Handed in at a service centre</label></div>
      </div>
    </details>
    <div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">Apply filters</button></div>
  </div>
</form>
```

```tsx live example=open
<FilterPanel label="Filter requests" filterLabel="Filter" applyLabel="Apply filters" defaultOpen onApply={() => undefined}>
  <FilterGroup label="Status">
    <Checkbox label="Under review" name="status" value="review" />
    <Checkbox label="Awaiting documents" name="status" value="documents" />
  </FilterGroup>
  <FilterGroup label="Submission" defaultOpen={false}>
    <Checkbox label="Sent online" name="channel" value="online" />
    <Checkbox label="Handed in at a service centre" name="channel" value="centre" />
  </FilterGroup>
</FilterPanel>
```

```vue live example=open
<FilterPanel label="Filter requests" filter-label="Filter" apply-label="Apply filters" default-open @apply="() => undefined">
  <FilterGroup label="Status">
    <Checkbox label="Under review" name="status" value="review" />
    <Checkbox label="Awaiting documents" name="status" value="documents" />
  </FilterGroup>
  <FilterGroup label="Submission" :default-open="false">
    <Checkbox label="Sent online" name="channel" value="online" />
    <Checkbox label="Handed in at a service centre" name="channel" value="centre" />
  </FilterGroup>
</FilterPanel>
```

```ts live example=open framework=angular
template: `<hw-filter-panel label="Filter requests" filterLabel="Filter" applyLabel="Apply filters" open (applied)="null">
  <hw-filter-group label="Status">
    <hw-checkbox label="Under review" name="status" submitValue="review" />
    <hw-checkbox label="Awaiting documents" name="status" submitValue="documents" />
  </hw-filter-group>
  <hw-filter-group label="Submission" [open]="false">
    <hw-checkbox label="Sent online" name="channel" submitValue="online" />
    <hw-checkbox label="Handed in at a service centre" name="channel" submitValue="centre" />
  </hw-filter-group>
</hw-filter-panel>`
```

### Applied filters

AppliedFilters shows the filters in use as chips in a named group. Each entry of `items` has an `id`, which the application receives when the filter is removed, and a `label`, the text of the chip. For a text field or a select, let the label name the field and its value, such as "Region: Riyadh". Place the chips between the panel and the list, so that the reader meets them after applying the filters. A chip has a remove button while the application listens for the removal; otherwise it is plain text.

The remove button takes no filter away by itself, and the clear button empties no control, because the initial values of the form may be filters that are in use already. In the React, Vue and Angular examples the application keeps the chosen and the applied filters in its own state, and the handlers change both. The `html` block holds no script, so its remove buttons and its clear button change nothing; the script for it follows the examples.

```html live example=applied static differences=filter-panel-adapter-attributes
<div class="hw-stack">
  <form class="hw-filter-panel" data-hw="filter-panel" aria-label="Filter requests" method="get">
    <button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>Filter <span class="hw-filter-panel-count">2 applied</span></button>
    <div class="hw-filter-panel-content">
      <details class="hw-filter-group" open>
        <summary class="hw-filter-group-summary">Status</summary>
        <div class="hw-filter-group-content">
          <div class="hw-field"><label class="hw-choice" for="applied-review"><input class="hw-checkbox" id="applied-review" name="status" value="review" type="checkbox" checked>Under review</label></div>
          <div class="hw-field"><label class="hw-choice" for="applied-documents"><input class="hw-checkbox" id="applied-documents" name="status" value="documents" type="checkbox" checked>Awaiting documents</label></div>
          <div class="hw-field"><label class="hw-choice" for="applied-completed"><input class="hw-checkbox" id="applied-completed" name="status" value="completed" type="checkbox">Completed</label></div>
        </div>
      </details>
      <div class="hw-filter-panel-actions">
        <button type="submit" class="hw-button" data-variant="primary" data-size="md">Apply filters</button>
        <button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-clear>Clear all</button>
      </div>
    </div>
  </form>
  <div class="hw-applied-filters" data-hw="applied-filters" role="group" aria-label="Applied filters">
    <ul role="list">
      <li data-hw-value="review"><span class="hw-chip" data-tone="neutral">Under review<button type="button" aria-label="Remove the filter (Under review)"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></span></li>
      <li data-hw-value="documents"><span class="hw-chip" data-tone="neutral">Awaiting documents<button type="button" aria-label="Remove the filter (Awaiting documents)"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></span></li>
    </ul>
  </div>
</div>
```

```tsx live example=applied
import { useState } from 'react';
import { AppliedFilters, Checkbox, FilterGroup, FilterPanel } from '@hawiyah/react';

const statuses = [
  { label: 'Under review', id: 'review' },
  { label: 'Awaiting documents', id: 'documents' },
  { label: 'Completed', id: 'completed' },
];

export default function Example() {
  const [chosen, setChosen] = useState(['review', 'documents']);
  const [applied, setApplied] = useState(chosen);

  const choose = (id: string, on: boolean) => setChosen((ids) => (on ? [...ids, id] : ids.filter((other) => other !== id)));
  const apply = (data: FormData) => setApplied(data.getAll('status').map(String));
  const remove = (id: string) => {
    choose(id, false);
    setApplied((ids) => ids.filter((other) => other !== id));
  };
  const clear = () => {
    setChosen([]);
    setApplied([]);
  };

  return (
    <div className="hw-stack">
      <FilterPanel
        label="Filter requests"
        filterLabel="Filter"
        activeCount={applied.length}
        getActiveMessage={(count) => `${count} applied`}
        applyLabel="Apply filters"
        clearLabel="Clear all"
        onApply={apply}
        onClear={clear}
      >
        <FilterGroup label="Status">
          {statuses.map(({ id, label }) => (
            <Checkbox key={id} label={label} name="status" value={id} checked={chosen.includes(id)} onChange={(event) => choose(id, event.currentTarget.checked)} />
          ))}
        </FilterGroup>
      </FilterPanel>
      <AppliedFilters
        label="Applied filters"
        items={statuses.filter(({ id }) => applied.includes(id))}
        getRemoveLabel={({ label }) => `Remove the filter (${label})`}
        onRemove={remove}
      />
    </div>
  );
}
```

```vue live example=applied
<script setup lang="ts">
import { computed, ref } from 'vue';
import { AppliedFilters, Checkbox, FilterGroup, FilterPanel } from '@hawiyah/vue';

const statuses = [
  { label: 'Under review', id: 'review' },
  { label: 'Awaiting documents', id: 'documents' },
  { label: 'Completed', id: 'completed' },
];
const chosen = ref(['review', 'documents']);
const applied = ref(chosen.value);
const items = computed(() => statuses.filter(({ id }) => applied.value.includes(id)));

function choose(id: string, on: boolean) {
  chosen.value = on ? [...chosen.value, id] : chosen.value.filter((other) => other !== id);
}

function apply(data: FormData) {
  applied.value = data.getAll('status').map(String);
}

function remove(id: string) {
  choose(id, false);
  applied.value = applied.value.filter((other) => other !== id);
}

function clear() {
  chosen.value = [];
  applied.value = [];
}
</script>

<template>
  <div class="hw-stack">
    <FilterPanel
      label="Filter requests"
      filter-label="Filter"
      :active-count="applied.length"
      :get-active-message="(count) => `${count} applied`"
      apply-label="Apply filters"
      clear-label="Clear all"
      @apply="apply"
      @clear="clear"
    >
      <FilterGroup label="Status">
        <Checkbox
          v-for="status in statuses"
          :key="status.id"
          :label="status.label"
          name="status"
          :value="status.id"
          :model-value="chosen.includes(status.id)"
          @update:model-value="(on) => choose(status.id, on)"
        />
      </FilterGroup>
    </FilterPanel>
    <AppliedFilters
      label="Applied filters"
      :items="items"
      :get-remove-label="({ label }) => `Remove the filter (${label})`"
      @remove="remove"
    />
  </div>
</template>
```

```ts live example=applied framework=angular
import { Component, computed, signal } from '@angular/core';
import { HwAppliedFiltersComponent, HwCheckboxComponent, HwFilterGroupComponent, HwFilterPanelComponent, type HwAppliedFilterItem } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwAppliedFiltersComponent, HwCheckboxComponent, HwFilterGroupComponent, HwFilterPanelComponent],
  template: `
    <div class="hw-stack">
      <hw-filter-panel
        label="Filter requests"
        filterLabel="Filter"
        [activeCount]="applied().length"
        [getActiveMessage]="activeMessage"
        applyLabel="Apply filters"
        clearLabel="Clear all"
        (applied)="apply($event)"
        (cleared)="clear()"
      >
        <hw-filter-group label="Status">
          @for (status of statuses; track status.id) {
            <hw-checkbox
              [label]="status.label"
              name="status"
              [submitValue]="status.id"
              [value]="chosen().includes(status.id)"
              (valueChange)="choose(status.id, $event)"
            />
          }
        </hw-filter-group>
      </hw-filter-panel>
      <hw-applied-filters label="Applied filters" [items]="items()" [getRemoveLabel]="removeLabel" (removed)="remove($event)" />
    </div>
  `,
})
export class ExampleComponent {
  readonly statuses: HwAppliedFilterItem[] = [
    { label: 'Under review', id: 'review' },
    { label: 'Awaiting documents', id: 'documents' },
    { label: 'Completed', id: 'completed' },
  ];
  readonly chosen = signal(['review', 'documents']);
  readonly applied = signal(this.chosen());
  readonly items = computed(() => this.statuses.filter(({ id }) => this.applied().includes(id)));

  readonly activeMessage = (count: number): string => `${count} applied`;
  readonly removeLabel = ({ label }: HwAppliedFilterItem): string => `Remove the filter (${label})`;

  choose(id: string, on: boolean): void {
    this.chosen.update((ids) => (on ? [...ids, id] : ids.filter((other) => other !== id)));
  }

  apply(data: FormData): void {
    this.applied.set(data.getAll('status').map(String));
  }

  remove(id: string): void {
    this.choose(id, false);
    this.applied.update((ids) => ids.filter((other) => other !== id));
  }

  clear(): void {
    this.chosen.set([]);
    this.applied.set([]);
  }
}
```

In vanilla markup the application creates both controllers itself. The form and the group of chips then carry no `data-hw`, because `enhance()` would create a second controller for each of them:

```ts
import { createAppliedFilters, createFilterPanel } from '@hawiyah/vanilla';

const form = document.querySelector<HTMLFormElement>('.hw-filter-panel')!;
const boxes = [...form.querySelectorAll<HTMLInputElement>('input[name="status"]')];

const panel = createFilterPanel(form, {
  getActiveMessage: (count) => `${count} applied`,
  onApply: (data) => show(data.getAll('status').map(String)),
  onClear: () => {
    for (const box of boxes) box.checked = false;
    show([]);
  },
});
const chips = createAppliedFilters(document.querySelector<HTMLElement>('.hw-applied-filters')!, {
  getRemoveLabel: ({ label }) => `Remove the filter (${label})`,
  onRemove: (id) => {
    boxes.find((box) => box.value === id)!.checked = false;
    show(applied.filter((other) => other !== id));
  },
});

let applied = ['review', 'documents'];

function show(ids: string[]) {
  applied = ids;
  panel.setActiveCount(ids.length);
  chips.setItems(boxes.filter((box) => ids.includes(box.value)).map((box) => ({ id: box.value, label: box.labels![0]!.textContent!.trim() })));
}
```

Where the application only listens for `hw:change`, attributes of the markup take the place of the options. The markup below gives the names, the number of filters in use and the texts that hold {count} and {label}, and the controller writes the count and the names of the remove buttons:

```html
<form class="hw-filter-panel" data-hw="filter-panel" data-hw-label="Filter requests" data-hw-active-count="2" data-hw-active-message="{count} applied" action="/requests" method="get">…</form>
<div class="hw-applied-filters" data-hw="applied-filters" data-hw-label="Applied filters" data-hw-remove-label="Remove the filter ({label})">…</div>
```

### Values that the browser checks

The browser checks the controls before it submits the form. When it finds an invalid control, the panel and the group around that control open, so that the browser can focus the control and show its message, and the filters are not applied. In the examples the button that applies the filters opens the closed group, because the request number has the wrong form.

```html live example=check static differences=filter-panel-adapter-attributes
<form class="hw-filter-panel" data-hw="filter-panel" aria-label="Filter requests" method="get" data-open="true">
  <button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>Filter</button>
  <div class="hw-filter-panel-content">
    <details class="hw-filter-group">
      <summary class="hw-filter-group-summary">Request details</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field">
          <label class="hw-label" for="check-number" id="check-number-label">Request number</label>
          <input class="hw-input" id="check-number" name="number" value="1042" pattern="REQ-[0-9]{4}" aria-describedby="check-number-hint">
          <p class="hw-hint" id="check-number-hint">For example, REQ-1042.</p>
        </div>
      </div>
    </details>
    <div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">Apply filters</button></div>
  </div>
</form>
```

```tsx live example=check
<FilterPanel label="Filter requests" filterLabel="Filter" applyLabel="Apply filters" defaultOpen onApply={() => undefined}>
  <FilterGroup label="Request details" defaultOpen={false}>
    <TextField label="Request number" hint="For example, REQ-1042." name="number" defaultValue="1042" pattern="REQ-[0-9]{4}" />
  </FilterGroup>
</FilterPanel>
```

```vue live example=check
<FilterPanel label="Filter requests" filter-label="Filter" apply-label="Apply filters" default-open @apply="() => undefined">
  <FilterGroup label="Request details" :default-open="false">
    <TextField label="Request number" hint="For example, REQ-1042." name="number" default-value="1042" pattern="REQ-[0-9]{4}" />
  </FilterGroup>
</FilterPanel>
```

```ts live example=check framework=angular
template: `<hw-filter-panel label="Filter requests" filterLabel="Filter" applyLabel="Apply filters" open (applied)="null">
  <hw-filter-group label="Request details" [open]="false">
    <hw-text-field label="Request number" hint="For example, REQ-1042." name="number" value="1042" pattern="REQ-[0-9]{4}" />
  </hw-filter-group>
</hw-filter-panel>`
```

An application that checks the values itself prevents the submission of the form. The filters are then not applied and the panel stays open, so the application can show its message at the control and move focus there. In React `onSubmit` is called before `onApply`, and in Vue a listener for the native submit event is called before the one for the apply event. In vanilla markup the listener has to be added to the form before the controller is created, or in the capture phase. In Angular a listener for the submit event on `hw-filter-panel` is called after `applied` and cannot prevent it, so the application listens in the capture phase, before the component does:

```ts
import { afterNextRender, Component, ElementRef, signal, viewChild } from '@angular/core';
import { HwFilterPanelComponent, HwTextFieldComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-request-filters',
  imports: [HwFilterPanelComponent, HwTextFieldComponent],
  template: `
    <hw-filter-panel #panel label="Filter requests" filterLabel="Filter" applyLabel="Apply filters" (applied)="load($event)">
      <hw-text-field label="Request number" name="number" [error]="error()" />
    </hw-filter-panel>
  `,
})
export class RequestFiltersComponent {
  private readonly panel = viewChild.required('panel', { read: ElementRef });
  readonly error = signal('');

  constructor() {
    afterNextRender(() => {
      this.panel().nativeElement.addEventListener('submit', (event: Event) => {
        const number = String(new FormData(event.target as HTMLFormElement).get('number'));
        const wrong = number !== '' && !number.startsWith('REQ-');
        this.error.set(wrong ? 'Start the number with REQ-.' : '');
        if (wrong) event.preventDefault();
      }, true);
    });
  }

  load(data: FormData): void {
    // The application loads the list.
  }
}
```

Without a handler that applies the filters, the browser submits the form to the address in `action`, with the values in that address while `method` is `get`, and the answer is a new page. Vanilla markup without `data-open` also works before a script runs: it shows the filters at every width and leaves out the button that opens them. React, Vue and Angular write the state into the markup that a server renders, so below 48rem a closed panel opens only once their script runs.

```tsx
<FilterPanel label="Filter requests" filterLabel="Filter" applyLabel="Apply filters" action="/requests" method="get">
  <FilterGroup label="Status">
    <Checkbox label="Under review" name="status" value="review" />
  </FilterGroup>
</FilterPanel>
```

## API

### JavaScript

Table: Options of createFilterPanel and createAppliedFilters

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | `false` | — |
| `getActiveMessage` | `(count: number) => string` | `false` | — |
| `activeCount` | `number` | `false` | — |
| `open` | `boolean` | `false` | — |
| `onOpenChange` | `(open: boolean) => void` | `false` | — |
| `onApply` | `(data: FormData) => void` | `false` | — |
| `onClear` | `() => void` | `false` | — |
| `createAppliedFilters label` | `string` | `false` | — |
| `createAppliedFilters items` | `readonly AppliedFilterItem[]` | `false` | — |
| `createAppliedFilters getRemoveLabel` | `(item: AppliedFilterItem) => string` | `false` | — |
| `createAppliedFilters onRemove` | `(id: string) => void` | `false` | — |

FilterPanel is authored markup. Write a `form` with the class `hw-filter-panel`. It holds a button with the classes `hw-button` and `hw-filter-panel-toggle`, which may contain an icon before its text, and after it a `div` with the class `hw-filter-panel-content`. That element holds the controls and, last, a `div` with the class `hw-filter-panel-actions` for the submit button and an optional clear button, which carries `data-hw-clear`. A FilterGroup is a `details` element with the class `hw-filter-group`; it holds a `summary` with the class `hw-filter-group-summary` and a `div` with the class `hw-filter-group-content`. The number of filters in use stands in a `span` with the class `hw-filter-panel-count` inside the button that opens the panel.

`createFilterPanel(form, options)` binds a panel, and `enhance()` does so for a `form` with `data-hw="filter-panel"`. It throws an error when the button or the content is missing. The controller keeps the state in `data-open` on the form and writes `aria-expanded` and `aria-controls` on the button. `label` names the form and is required unless the markup has an `aria-label` or `aria-labelledby`; each group takes its name from its `summary` unless the markup names it. `open` is the state below 48rem; without it the authored `data-open` counts, and otherwise the panel is closed. `onOpenChange` receives each change of it. While `activeCount` is above 0, the button shows the text of `getActiveMessage`, which is then required; without `activeCount` an authored count stays as it is. `onApply` receives the data of the submitted form as a FormData object; without it the browser submits the form itself. `onClear` is called when the clear button is activated. The controller has the property `open`, the methods `setOpen(open)` and `setActiveCount(count)`, and `destroy()`, which restores the markup.

`createAppliedFilters(root, options)` binds a `div` with the class `hw-applied-filters`, and `enhance()` does so for one with `data-hw="applied-filters"`. `items` are the filters in use, and `setItems(items)` of the controller replaces them later. Without `items` the authored entries count: a `ul` with an `li` for each filter, the `id` in its `data-hw-value`, and a [Chip](./chip.md) in it. `label` names the group and is required unless the markup names it. `getRemoveLabel` names each remove button that has neither a name nor a text, and is required while there is such a button. `onRemove` receives the `id` of the filter. Chips that the controller renders have a remove button when `onRemove` is given or when an authored chip has one. An application that authors the entries takes the `li` out of the document itself. The controller hides the group while it is empty; `destroy()` restores the markup.

Both controllers also dispatch `hw:change`, the panel on the form and the chips on their group. The `detail` of the event is an object with one field. For the panel it is open with the new state, apply with the form data, or clear with the value true; apply is reported only while `onApply` is given. For the chips it is remove with the `id` of the filter.

### React

Table: Props of FilterPanel, FilterGroup and AppliedFilters

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `filterLabel` | `string` | `true` | — |
| `applyLabel` | `string` | `true` | — |
| `action` | `string` | `false` | — |
| `method` | `'get' \| 'post'` | `false` | `'get'` |
| `open` | `boolean` | `false` | — |
| `defaultOpen` | `boolean` | `false` | `false` |
| `onOpenChange` | `(open: boolean) => void` | `false` | — |
| `onApply` | `(data: FormData) => void` | `false` | — |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `label` | `string` | `false` | — |
| `activeCount` | `number` | `false` | `0` |
| `getActiveMessage` | `(count: number) => string` | `false` | — |
| `onClear` | `() => void` | `false` | — |
| `clearLabel` | `string` | `false` | — |
| `FilterGroup label` | `string` | `true` | — |
| `FilterGroup open` | `boolean` | `false` | — |
| `FilterGroup defaultOpen` | `boolean` | `false` | `true` |
| `FilterGroup onOpenChange` | `(open: boolean) => void` | `false` | — |
| `AppliedFilters items` | `readonly AppliedFilterItem[]` | `true` | — |
| `AppliedFilters aria-label` | `string` | `false` | — |
| `AppliedFilters aria-labelledby` | `string` | `false` | — |
| `AppliedFilters label` | `string` | `false` | — |
| `AppliedFilters onRemove` | `(id: string) => void` | `false` | — |
| `AppliedFilters getRemoveLabel` | `(item: AppliedFilterItem) => string` | `false` | — |

One of `label`, `aria-label` and `aria-labelledby` names the form, and it is required. `filterLabel` is the text of the button that opens the panel, and `applyLabel` the text of the submit button. While `activeCount` is above 0, the first button also shows the text of `getActiveMessage`, which is required together with `activeCount`. `onApply` receives the data of the submitted form as a FormData object, and while it is given the browser does not submit the form; without it the form is submitted to `action` with `method`. `onClear` renders the clear button, and `clearLabel`, which is then required, is its text. `open` with `onOpenChange` controls the state below 48rem, and `defaultOpen` sets its start. The other props of a native `form` reach the element, and so does `ref`.

FilterGroup takes `label` as the text of its `summary`, and its children are the controls. `open` with `onOpenChange` controls it, or `defaultOpen` sets its start. The `summary` names the group unless an `aria-label` or `aria-labelledby` does. The other props of a native `details` element and `ref` reach it.

An `AppliedFilterItem` has an `id`, which only one entry of `items` may have, and a `label`, the text of the chip. AppliedFilters needs one of the three names, like the panel. `onRemove` renders a button in each chip and receives the `id` of its item, and `getRemoveLabel`, which is then required, returns the accessible name of the button for an item. Without items the component renders nothing. The other props of a native `div` and `ref` reach the group.

### Vue

Table: Props, events and slots of FilterPanel, FilterGroup and AppliedFilters

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `label` | prop | `string` | `false` | — |
| `filterLabel` | prop | `string` | `true` | — |
| `getActiveMessage` | prop | `(count: number) => string` | `false` | — |
| `activeCount` | prop | `number` | `false` | `0` |
| `applyLabel` | prop | `string` | `true` | — |
| `clearLabel` | prop | `string` | `false` | — |
| `action` | prop | `string` | `false` | — |
| `method` | prop | `'get' \| 'post'` | `false` | `'get'` |
| `open` | prop | `boolean` | `false` | — |
| `defaultOpen` | prop | `boolean` | `false` | `false` |
| `onApply` | prop | `((data: FormData) => void) \| ((data: FormData) => void)[]` | `false` | — |
| `onClear` | prop | `(() => void) \| (() => void)[]` | `false` | — |
| `update:open` | event | `(open: boolean) => void` | `false` | — |
| `default` | slot | — | `false` | — |
| `FilterGroup label` | prop | `string` | `true` | — |
| `FilterGroup open` | prop | `boolean` | `false` | — |
| `FilterGroup defaultOpen` | prop | `boolean` | `false` | `true` |
| `FilterGroup update:open` | event | `(open: boolean) => void` | `false` | — |
| `FilterGroup default` | slot | — | `false` | — |
| `AppliedFilters label` | prop | `string` | `false` | — |
| `AppliedFilters items` | prop | `readonly AppliedFilterItem[]` | `true` | — |
| `AppliedFilters getRemoveLabel` | prop | `(item: AppliedFilterItem) => string` | `false` | — |
| `AppliedFilters onRemove` | prop | `((id: string) => void) \| ((id: string) => void)[]` | `false` | — |

The props behave as in React. `onApply` and `onClear` are the listeners for the apply and the clear event, written @apply and @clear in a template: the browser submits the form while no apply listener is bound, and the clear button is rendered while a clear listener is bound. Bind the state below 48rem with v-model on `open`, or set its start with `defaultOpen`. The default slot holds the controls. One of `label`, `aria-label` and `aria-labelledby` names the form. Other attributes and listeners reach the `form`.

FilterGroup takes `label`, `open` with `update:open` or `defaultOpen`, and the controls in its default slot. Other attributes reach its `details` element, where an `aria-label` or `aria-labelledby` replaces the name that the `summary` gives.

AppliedFilters takes `items` and a name in the same way as the panel. `onRemove` is the listener for the remove event, written @remove in a template: while it is bound, each chip has a button, and the listener receives the `id` of the item; `getRemoveLabel`, which is then required, names the button. Without items the component renders nothing, and other attributes reach the group.

### Angular

Table: Inputs, outputs and content of hw-filter-panel, hw-filter-group and hw-applied-filters

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `label` | input | `string` | `false` | `''` |
| `filterLabel` | input | `string` | `true` | — |
| `getActiveMessage` | input | `(count: number) => string` | `false` | — |
| `activeCount` | input | `number` | `false` | `0` |
| `applyLabel` | input | `string` | `true` | — |
| `clearLabel` | input | `string` | `false` | `''` |
| `action` | input | `string` | `false` | `''` |
| `method` | input | `'get' \| 'post'` | `false` | `'get'` |
| `open` | input | `boolean` | `false` | `false` |
| `openChange` | output | `boolean` | `false` | — |
| `applied` | output | `FormData` | `false` | — |
| `cleared` | output | `void` | `false` | — |
| `*` | content | — | `false` | — |
| `hw-filter-group aria-label` | input | `string \| null` | `false` | `null` |
| `hw-filter-group aria-labelledby` | input | `string \| null` | `false` | `null` |
| `hw-filter-group aria-describedby` | input | `string \| null` | `false` | `null` |
| `hw-filter-group label` | input | `string` | `true` | — |
| `hw-filter-group open` | input | `boolean` | `false` | `true` |
| `hw-filter-group openChange` | output | `boolean` | `false` | — |
| `hw-filter-group *` | content | — | `false` | — |
| `hw-applied-filters label` | input | `string` | `false` | `''` |
| `hw-applied-filters items` | input | `readonly HwAppliedFilterItem[]` | `true` | — |
| `hw-applied-filters getRemoveLabel` | input | `(item: HwAppliedFilterItem) => string` | `false` | — |
| `hw-applied-filters removed` | output | `string` | `false` | — |

`HwFilterPanelComponent` (`hw-filter-panel`) renders the `form` inside its host element and projects its content before the buttons. The inputs behave as the props of React. `label`, or an `aria-label` or `aria-labelledby` on the host, names the form; the three ARIA inputs reach the form, and the host keeps none of them, while an `id` or a class stays on the host. `applied` emits the data of the submitted form as a FormData object, and while a listener is bound the browser does not submit the form; without one the form is submitted to `action` with `method`. The clear button is rendered while a listener is bound to `cleared`, and `clearLabel`, which is then required, is its text. `[(open)]` binds the state below 48rem.

`HwFilterGroupComponent` (`hw-filter-group`) renders the `details` element inside its host. It takes `label`, and `[(open)]` binds its state. The `summary` names the group unless an `aria-label` or `aria-labelledby` on the host does.

`HwAppliedFiltersComponent` (`hw-applied-filters`) is itself the group: while `items` holds entries, the host has the role, the name and the class of the group, and otherwise it is hidden. `label` names it unless the host has an `aria-label` or `aria-labelledby`. While a listener is bound to `removed`, each chip has a button, and the output emits the `id` of the item; `getRemoveLabel`, which is then required, names the button. `HwAppliedFilterItem` is the type of an entry.

## Accessibility

The panel is a native form with a name, which assistive technology lists among the landmarks of the page. A group is a native `details` element with the name of its filter, so a reader hears to which filter a control belongs. The button of the panel states whether the panel is open, and the number of filters in use is a part of its name.

Table: Keyboard interaction of FilterPanel

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus to the next control, and past the controls of a closed panel or a closed group. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves focus to the previous control in the same way. |
| <kbd>Enter</kbd> | Opens or closes the panel or the group on its button or summary, applies the filters from a text field or the apply button, and activates the clear button or the remove button of a chip. |
| <kbd>Space</kbd> | Opens or closes the panel or the group on its button or summary, changes a checkbox and activates a button. |

The Escape key does not close the panel, which is a part of the page and covers nothing.

### Focus after applying and clearing

- Below 48rem, applying the filters closes the panel and moves focus to its button before the application is told, so a focus move of the application comes last. From 48rem, focus stays where it is.
- Focus that is outside the panel stays there, for example on a submit button elsewhere in the page.
- After clearing, the panel stays open and focus stays on the clear button. In React and Vue, focus moves to the submit button when the clear button disappears with its handler.
- An application that closes the panel itself places the focus, for example on the button of the panel, because a control with focus disappears with the content.
- When the window becomes narrower than 48rem, or the reader enlarges the text, a closed panel opens if focus is on a control in it.

### Focus after a filter is removed

- When the application takes the item away, focus moves to the remove button of the next chip, otherwise to that of the previous one. After the last chip it moves to the button of the nearest panel and, from 48rem, to the first control of that panel.
- The item may leave later than the activation, for example once the server has answered. Focus that the reader or the application has placed elsewhere by then stays there.
- Without a FilterPanel in the page, the application places the focus after the last chip.
- Safari does not focus a button that is clicked with the mouse. There, focus moves on only after a removal with the keyboard.

### Names and messages

- Let `getActiveMessage` return words and not only a number, because the text follows the text of the button in its name.
- Let `getRemoveLabel` name the filter that is removed. A reader who goes through the buttons alone has only the name to tell them apart.
- Give the fields inside a group labels of their own; the name of the group adds the filter to which they belong.
- The components announce neither the number of results nor the removal of a filter. A [ResultsView](./results-view.md) announces the number of results, or the application states it in a live region of its own.

## RTL and localisation

FilterPanel, FilterGroup and AppliedFilters have no built-in text. The application writes the texts of the buttons, the names and the labels in the language of the page. The layout follows the direction of the page: the arrow of a group stands at the reading end of its summary, and the chips run from the reading start.

- `getActiveMessage` and `getRemoveLabel` return the whole text, so that each language can order its words and choose the form that goes with the number. Arabic has several plural forms, which a text with {count} in the markup cannot choose between.
- Write the number in `getActiveMessage` in the digits that the page uses.
- The labels of the chips and the buttons wrap, so a long name of a filter is not cut off.
- The components format no date and no number. Write the value of a filter in the label of its chip as the application shows it elsewhere.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of FilterPanel; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The [audit follow-up](../dga-audit-followup.md) records what the search page of the supplied files asks of a list of results: it keeps the query, and the reader can reset the filters and remove them. FilterPanel holds the filters and the button that clears them, and AppliedFilters removes a single one.
- The [checklist review](../dga-checklist-review.md) records the criterion that readers can filter results by selectable criteria.
- FilterPanel is listed among the new form components in the [roadmap](../roadmap.md). The notes record no mapping of a supplied Platforms Code file to it.
