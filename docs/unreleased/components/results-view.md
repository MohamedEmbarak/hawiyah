# ResultsView

ResultsView is the frame around a list of results: its heading, the number of results, the controls for the order and the number of entries on a page, and the pages of the list. It also tells the reader when the list is loading, when nothing matches and when a request has failed.

## Example

The heading names the region, and the text beside it states the number of results. The select for the order and the one for the number of entries on a page are rendered when their options are given. The list is content of the application, here a [Table](./table.md), and so is the [Pagination](./pagination.md) below it. The controls of this example have no handlers, so the entries stay as they are.

Use ResultsView around a list that the application loads in parts, such as the requests of an applicant or the results of a search, and place a [FilterPanel](./filter-panel.md) beside it when the reader narrows the list. For a table whose rows are all in the page and are only sorted, use [DataTable](./data-table.md). A short list that is always complete needs a heading alone.

The component loads, sorts and counts nothing. It reports the chosen order and page size; the application loads the entries, states their number and chooses the state that shows. It also stores the order, the page size and the page, for example in the address of the page, so that the reader can return to the same part of the list.

```html live example=basic static differences=results-view-adapter-attributes
<section class="hw-results" data-hw="results-view">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">My requests</h2>
    <p class="hw-results-status" role="status">8 requests</p>
    <div class="hw-results-controls">
      <div class="hw-results-control">
        <div class="hw-field">
          <label class="hw-label" for="basic-sort" id="basic-sort-label">Sort by</label>
          <select class="hw-select" id="basic-sort" data-hw-results-sort>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>
      <div class="hw-results-control">
        <div class="hw-field">
          <label class="hw-label" for="basic-page-size" id="basic-page-size-label">Per page</label>
          <select class="hw-select" id="basic-page-size" data-hw-results-page-size>
            <option value="3">3</option>
            <option value="10">10</option>
          </select>
        </div>
      </div>
    </div>
  </div>
  <div class="hw-results-content">
    <div class="hw-table-wrap" tabindex="0" role="region" aria-labelledby="basic-caption">
      <table class="hw-table">
        <caption id="basic-caption">Service requests</caption>
        <thead><tr><th scope="col">Reference</th><th scope="col">Service</th><th scope="col">Status</th></tr></thead>
        <tbody>
          <tr><th scope="row">REQ-1048</th><td>Copy of a document</td><td>Under review</td></tr>
          <tr><th scope="row">REQ-1047</th><td>Change of address</td><td>Completed</td></tr>
          <tr><th scope="row">REQ-1046</th><td>Update of a profile</td><td>Awaiting documents</td></tr>
        </tbody>
      </table>
    </div>
  </div>
  <div class="hw-results-pagination">
    <nav class="hw-pagination" data-hw="pagination" aria-label="Pages of my requests" data-hw-total="3" data-hw-current="1">
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous type="button" aria-label="Previous page"></button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="1" type="button" aria-label="Page 1">1</button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="2" type="button" aria-label="Page 2">2</button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="3" type="button" aria-label="Page 3">3</button>
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next type="button" aria-label="Next page"></button>
    </nav>
  </div>
</section>
```

```tsx live example=basic
<ResultsView
  title="My requests"
  resultsMessage="8 requests"
  sortLabel="Sort by"
  sortOptions={[
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
  ]}
  pageSizeLabel="Per page"
  pageSizeOptions={[3, 10]}
  pagination={
    <Pagination
      label="Pages of my requests"
      totalPages={3}
      previousLabel="Previous page"
      nextLabel="Next page"
      getPageLabel={(page) => `Page ${page}`}
      getGapLabel={(start, end) => `Pages ${start} to ${end}`}
      jumpLabel="Page number"
      goLabel="Go"
    />
  }
>
  <Table
    caption="Service requests"
    emptyMessage="No service requests."
    columns={[
      { key: 'reference', label: 'Reference', rowHeader: true },
      { key: 'service', label: 'Service' },
      { key: 'status', label: 'Status' },
    ]}
    rows={[
      { reference: 'REQ-1048', service: 'Copy of a document', status: 'Under review' },
      { reference: 'REQ-1047', service: 'Change of address', status: 'Completed' },
      { reference: 'REQ-1046', service: 'Update of a profile', status: 'Awaiting documents' },
    ]}
  />
</ResultsView>
```

```vue live example=basic
<ResultsView
  title="My requests"
  results-message="8 requests"
  sort-label="Sort by"
  :sort-options="[
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
  ]"
  page-size-label="Per page"
  :page-size-options="[3, 10]"
>
  <Table
    caption="Service requests"
    empty-message="No service requests."
    :columns="[
      { key: 'reference', label: 'Reference', rowHeader: true },
      { key: 'service', label: 'Service' },
      { key: 'status', label: 'Status' },
    ]"
    :rows="[
      { reference: 'REQ-1048', service: 'Copy of a document', status: 'Under review' },
      { reference: 'REQ-1047', service: 'Change of address', status: 'Completed' },
      { reference: 'REQ-1046', service: 'Update of a profile', status: 'Awaiting documents' },
    ]"
  />
  <template #pagination>
    <Pagination
      label="Pages of my requests"
      :total-pages="3"
      previous-label="Previous page"
      next-label="Next page"
      :get-page-label="(page) => `Page ${page}`"
      :get-gap-label="(start, end) => `Pages ${start} to ${end}`"
      jump-label="Page number"
      go-label="Go"
    />
  </template>
</ResultsView>
```

```ts live example=basic framework=angular
template: `<hw-results-view
  title="My requests"
  resultsMessage="8 requests"
  sortLabel="Sort by"
  [sortOptions]="[
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
  ]"
  pageSizeLabel="Per page"
  [pageSizeOptions]="[3, 10]"
>
  <hw-table
    caption="Service requests"
    emptyMessage="No service requests."
    [columns]="[
      { key: 'reference', label: 'Reference', rowHeader: true },
      { key: 'service', label: 'Service' },
      { key: 'status', label: 'Status' },
    ]"
    [rows]="[
      { reference: 'REQ-1048', service: 'Copy of a document', status: 'Under review' },
      { reference: 'REQ-1047', service: 'Change of address', status: 'Completed' },
      { reference: 'REQ-1046', service: 'Update of a profile', status: 'Awaiting documents' },
    ]"
  />
  <hw-pagination
    hwResultsPagination
    label="Pages of my requests"
    [totalPages]="3"
    previousLabel="Previous page"
    nextLabel="Next page"
    [getPageLabel]="(page) => 'Page ' + page"
    [getGapLabel]="(start, end) => 'Pages ' + start + ' to ' + end"
    jumpLabel="Page number"
    goLabel="Go"
  />
</hw-results-view>`
```

## Variants and states

The heading and the controls stay in place in every state. The text beside the heading is one live region that never leaves the page, so that assistive technology announces each change of it. The application sets the state in `status`:

Table: States of ResultsView

| State | Text beside the heading | List and pages |
| --- | --- | --- |
| `ready` | `resultsMessage`, with the number of results. | Both show. |
| `loading` | `loadingMessage`. | Both stay, and the list is marked as busy. |
| `empty` | `emptyTitle`, for assistive technology only. | Both are hidden, and the empty message shows in their place. |
| `error` | No text; the alert above the list announces `errorMessage`. | Both stay. |

### Order, page size and pages

In the React, Vue and Angular examples the application keeps the order, the page size and the page in its own state and shows the entries that belong to them. A new order or a new page size leads back to the first page, and focus stays on the select. After a change of page the application calls `focus()` of the component, which moves focus to the heading, so that a reader starts at the top of the new entries. The examples sort and divide a short list in the browser. Where a server does so, the same handlers send a request: the application sets `status` to `loading`, and then to the state that belongs to the answer. The `html` block holds no script, so its controls leave the entries as they are; the script after the examples takes these steps for it.

```html live example=pages static differences=results-view-adapter-attributes
<section class="hw-results" data-hw="results-view">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">My requests</h2>
    <p class="hw-results-status" role="status">5 requests</p>
    <div class="hw-results-controls">
      <div class="hw-results-control">
        <div class="hw-field">
          <label class="hw-label" for="pages-sort" id="pages-sort-label">Sort by</label>
          <select class="hw-select" id="pages-sort" data-hw-results-sort>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>
      <div class="hw-results-control">
        <div class="hw-field">
          <label class="hw-label" for="pages-page-size" id="pages-page-size-label">Per page</label>
          <select class="hw-select" id="pages-page-size" data-hw-results-page-size>
            <option value="2">2</option>
            <option value="5">5</option>
          </select>
        </div>
      </div>
    </div>
  </div>
  <div class="hw-results-content">
    <ul>
      <li>REQ-1048: Copy of a document</li>
      <li>REQ-1047: Change of address</li>
    </ul>
  </div>
  <div class="hw-results-pagination">
    <nav class="hw-pagination" data-hw="pagination" aria-label="Pages of my requests" data-hw-total="3" data-hw-current="1">
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous type="button" aria-label="Previous page"></button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="1" type="button" aria-label="Page 1">1</button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="2" type="button" aria-label="Page 2">2</button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="3" type="button" aria-label="Page 3">3</button>
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next type="button" aria-label="Next page"></button>
    </nav>
  </div>
</section>
```

```tsx live example=pages
import { useRef, useState } from 'react';
import { Pagination, ResultsView } from '@hawiyah/react';

const requests = [
  'REQ-1048: Copy of a document',
  'REQ-1047: Change of address',
  'REQ-1046: Update of a profile',
  'REQ-1045: Renewal of a licence',
  'REQ-1044: Copy of a certificate',
];

export default function Example() {
  const results = useRef<HTMLElement>(null);
  const [sort, setSort] = useState('newest');
  const [pageSize, setPageSize] = useState(2);
  const [page, setPage] = useState(1);
  const sorted = sort === 'oldest' ? [...requests].reverse() : requests;

  return (
    <ResultsView
      ref={results}
      title="My requests"
      resultsMessage={`${requests.length} requests`}
      sortLabel="Sort by"
      sortOptions={[
        { value: 'newest', label: 'Newest first' },
        { value: 'oldest', label: 'Oldest first' },
      ]}
      sort={sort}
      onSortChange={(value) => {
        setSort(value);
        setPage(1);
      }}
      pageSizeLabel="Per page"
      pageSizeOptions={[2, 5]}
      pageSize={pageSize}
      onPageSizeChange={(value) => {
        setPageSize(value);
        setPage(1);
      }}
      pagination={
        <Pagination
          label="Pages of my requests"
          page={page}
          totalPages={Math.ceil(requests.length / pageSize)}
          onPageChange={(value) => {
            setPage(value);
            results.current?.focus();
          }}
          previousLabel="Previous page"
          nextLabel="Next page"
          getPageLabel={(value) => `Page ${value}`}
          getGapLabel={(start, end) => `Pages ${start} to ${end}`}
          jumpLabel="Page number"
          goLabel="Go"
        />
      }
    >
      <ul>
        {sorted.slice((page - 1) * pageSize, page * pageSize).map((request) => (
          <li key={request}>{request}</li>
        ))}
      </ul>
    </ResultsView>
  );
}
```

```vue live example=pages
<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { Pagination, ResultsView } from '@hawiyah/vue';

const requests = [
  'REQ-1048: Copy of a document',
  'REQ-1047: Change of address',
  'REQ-1046: Update of a profile',
  'REQ-1045: Renewal of a licence',
  'REQ-1044: Copy of a certificate',
];
const results = useTemplateRef<{ focus(): void }>('results');
const sort = ref('newest');
const pageSize = ref(2);
const page = ref(1);
const shown = computed(() => {
  const sorted = sort.value === 'oldest' ? [...requests].reverse() : requests;
  return sorted.slice((page.value - 1) * pageSize.value, page.value * pageSize.value);
});

function sortBy(value: string) {
  sort.value = value;
  page.value = 1;
}

function resize(value: number) {
  pageSize.value = value;
  page.value = 1;
}

function turnTo(value: number) {
  page.value = value;
  results.value?.focus();
}
</script>

<template>
  <ResultsView
    ref="results"
    title="My requests"
    :results-message="`${requests.length} requests`"
    sort-label="Sort by"
    :sort-options="[
      { value: 'newest', label: 'Newest first' },
      { value: 'oldest', label: 'Oldest first' },
    ]"
    :sort="sort"
    page-size-label="Per page"
    :page-size-options="[2, 5]"
    :page-size="pageSize"
    @update:sort="sortBy"
    @update:page-size="resize"
  >
    <ul>
      <li v-for="request in shown" :key="request">{{ request }}</li>
    </ul>
    <template #pagination>
      <Pagination
        label="Pages of my requests"
        :page="page"
        :total-pages="Math.ceil(requests.length / pageSize)"
        previous-label="Previous page"
        next-label="Next page"
        :get-page-label="(value) => `Page ${value}`"
        :get-gap-label="(start, end) => `Pages ${start} to ${end}`"
        jump-label="Page number"
        go-label="Go"
        @update:page="turnTo"
      />
    </template>
  </ResultsView>
</template>
```

```ts live example=pages framework=angular
import { Component, computed, signal, viewChild } from '@angular/core';
import { HwPaginationComponent, HwResultsViewComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwPaginationComponent, HwResultsViewComponent],
  template: `
    <hw-results-view
      title="My requests"
      [resultsMessage]="requests.length + ' requests'"
      sortLabel="Sort by"
      [sortOptions]="sortOptions"
      [sort]="sort()"
      (sortChange)="sortBy($event)"
      pageSizeLabel="Per page"
      [pageSizeOptions]="pageSizeOptions"
      [pageSize]="pageSize()"
      (pageSizeChange)="resize($event)"
    >
      <ul>
        @for (request of shown(); track request) {
          <li>{{ request }}</li>
        }
      </ul>
      <hw-pagination
        hwResultsPagination
        label="Pages of my requests"
        [page]="page()"
        [totalPages]="totalPages()"
        (pageChange)="turnTo($event)"
        previousLabel="Previous page"
        nextLabel="Next page"
        [getPageLabel]="pageLabel"
        [getGapLabel]="gapLabel"
        jumpLabel="Page number"
        goLabel="Go"
      />
    </hw-results-view>
  `,
})
export class ExampleComponent {
  private readonly results = viewChild.required(HwResultsViewComponent);
  readonly requests = [
    'REQ-1048: Copy of a document',
    'REQ-1047: Change of address',
    'REQ-1046: Update of a profile',
    'REQ-1045: Renewal of a licence',
    'REQ-1044: Copy of a certificate',
  ];
  readonly sortOptions = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
  ];
  readonly pageSizeOptions = [2, 5];
  readonly sort = signal('newest');
  readonly pageSize = signal(2);
  readonly page = signal(1);
  readonly totalPages = computed(() => Math.ceil(this.requests.length / this.pageSize()));
  readonly shown = computed(() => {
    const sorted = this.sort() === 'oldest' ? [...this.requests].reverse() : this.requests;
    return sorted.slice((this.page() - 1) * this.pageSize(), this.page() * this.pageSize());
  });

  readonly pageLabel = (page: number): string => `Page ${page}`;
  readonly gapLabel = (start: number, end: number): string => `Pages ${start} to ${end}`;

  sortBy(sort: string): void {
    this.sort.set(sort);
    this.page.set(1);
  }

  resize(pageSize: number): void {
    this.pageSize.set(pageSize);
    this.page.set(1);
  }

  turnTo(page: number): void {
    this.page.set(page);
    this.results().focus();
  }
}
```

In vanilla markup the application creates the controller itself, and the section then carries no `data-hw`, because `enhance()` would create a second controller for it. In the script, loadRequests, showEntries and showPages stand for functions of the application: the first asks its server, and the others write the entries and create the [Pagination](./pagination.md) for the new number of pages. The last line loads the first page. The markup also holds the alert and the message that [A failed request](#a-failed-request) shows:

```ts
import { createResultsView } from '@hawiyah/vanilla';

const results = createResultsView(document.querySelector<HTMLElement>('.hw-results')!, {
  onSortChange: () => load(1),
  onPageSizeChange: () => load(1),
  onRetry: () => load(page),
});
let page = 1;
let latest = 0;

async function load(next: number) {
  const request = ++latest;
  page = next;
  results.setStatus('loading', 'Loading the requests');
  try {
    const answer = await loadRequests({ sort: results.sort, pageSize: results.pageSize, page });
    if (request !== latest) return;
    showEntries(answer.entries);
    showPages(page, answer.pages, (chosen) => {
      results.focus();
      load(chosen);
    });
    if (answer.total) results.setStatus('ready', `${answer.total} requests`);
    else results.setStatus('empty');
  } catch {
    if (request === latest) results.setStatus('error');
  }
}

load(page);
```

### Controls beside the selects

`toolbar` places further controls after the two selects, such as a button that exports the list or a [ToggleGroup](./toggle-group.md) that changes its view. In Vue it is a slot, in Angular an element with the attribute `hwResultsToolbar`, and in vanilla markup the controls stand in the element that holds the selects.

```html live example=toolbar static
<section class="hw-results" data-hw="results-view">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">My requests</h2>
    <p class="hw-results-status" role="status">2 requests</p>
    <div class="hw-results-controls"><button type="button" class="hw-button" data-variant="secondary" data-size="md">Export the list</button></div>
  </div>
  <div class="hw-results-content">
    <ul>
      <li>REQ-1048: Copy of a document</li>
      <li>REQ-1047: Change of address</li>
    </ul>
  </div>
</section>
```

```tsx live example=toolbar
<ResultsView title="My requests" resultsMessage="2 requests" toolbar={<Button variant="secondary">Export the list</Button>}>
  <ul>
    <li>REQ-1048: Copy of a document</li>
    <li>REQ-1047: Change of address</li>
  </ul>
</ResultsView>
```

```vue live example=toolbar
<ResultsView title="My requests" results-message="2 requests">
  <template #toolbar><Button variant="secondary">Export the list</Button></template>
  <ul>
    <li>REQ-1048: Copy of a document</li>
    <li>REQ-1047: Change of address</li>
  </ul>
</ResultsView>
```

```ts live example=toolbar framework=angular
template: `<hw-results-view title="My requests" resultsMessage="2 requests">
  <button hwButton hwResultsToolbar variant="secondary">Export the list</button>
  <ul>
    <li>REQ-1048: Copy of a document</li>
    <li>REQ-1047: Change of address</li>
  </ul>
</hw-results-view>`
```

### Loading

While the first entries load, the application places a [Skeleton](./skeleton.md) or another placeholder in the list. Later it leaves the entries of the last answer in place, so that the page keeps its height and the reader keeps the place in it. The text of `loadingMessage` is announced, and the list carries `aria-busy` until the state changes.

```html live example=loading static differences=results-view-adapter-attributes
<section class="hw-results" data-hw="results-view" data-status="loading">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">My requests</h2>
    <p class="hw-results-status" role="status">Loading the requests</p>
  </div>
  <div class="hw-results-content" aria-busy="true">
    <div class="hw-stack">
      <span class="hw-skeleton" aria-hidden="true"></span>
      <span class="hw-skeleton" aria-hidden="true"></span>
      <span class="hw-skeleton" aria-hidden="true"></span>
    </div>
  </div>
</section>
```

```tsx live example=loading
<ResultsView title="My requests" status="loading" loadingMessage="Loading the requests">
  <div className="hw-stack">
    <Skeleton />
    <Skeleton />
    <Skeleton />
  </div>
</ResultsView>
```

```vue live example=loading
<ResultsView title="My requests" status="loading" loading-message="Loading the requests">
  <div class="hw-stack">
    <Skeleton />
    <Skeleton />
    <Skeleton />
  </div>
</ResultsView>
```

```ts live example=loading framework=angular
template: `<hw-results-view title="My requests" status="loading" loadingMessage="Loading the requests">
  <div class="hw-stack">
    <hw-skeleton />
    <hw-skeleton />
    <hw-skeleton />
  </div>
</hw-results-view>`
```

### No results

The message states in `emptyTitle` that nothing matches, and `emptyDescription` says what the reader can do. Its heading is one level below the heading of the component. The list and the pages are hidden but stay in the page, so they show again as soon as the state changes.

```html live example=empty static
<section class="hw-results" data-hw="results-view" data-status="empty">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">My requests</h2>
    <p class="hw-results-status" role="status">No request matches the filters</p>
  </div>
  <div class="hw-empty">
    <h3>No request matches the filters</h3>
    <p>Remove a filter, or choose another status or region.</p>
  </div>
  <div class="hw-results-content" hidden></div>
</section>
```

```tsx live example=empty
<ResultsView
  title="My requests"
  status="empty"
  emptyTitle="No request matches the filters"
  emptyDescription="Remove a filter, or choose another status or region."
/>
```

```vue live example=empty
<ResultsView
  title="My requests"
  status="empty"
  empty-title="No request matches the filters"
  empty-description="Remove a filter, or choose another status or region."
/>
```

```ts live example=empty framework=angular
template: `<hw-results-view
  title="My requests"
  status="empty"
  emptyTitle="No request matches the filters"
  emptyDescription="Remove a filter, or choose another status or region."
/>`
```

### An empty message with an action

`empty` replaces the default message, for example with an [EmptyState](./empty-state.md) that carries an icon and a button. `emptyTitle` is still required, because it is the text that is announced; give the message the same title. An EmptyState has a heading of the third level, which follows the heading of the component at its default level; its own `headingLevel` sets another.

In vanilla markup the message is authored in any case, so the icon and the button stand in it; an element of another kind takes its place when it carries `data-hw-results-empty`.

```html live example=empty-action static
<section class="hw-results" data-hw="results-view" data-status="empty">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">My requests</h2>
    <p class="hw-results-status" role="status">No request matches the filters</p>
  </div>
  <div class="hw-empty">
    <span class="hw-empty-icon" aria-hidden="true"><span class="hw-icon" data-icon="search-01"></span></span>
    <h3>No request matches the filters</h3>
    <p>The list shows all requests again when the filters are cleared.</p>
    <button class="hw-button" type="button" data-variant="secondary" data-size="md">Clear all filters</button>
  </div>
  <div class="hw-results-content" hidden></div>
</section>
```

```tsx live example=empty-action
<ResultsView
  title="My requests"
  status="empty"
  emptyTitle="No request matches the filters"
  empty={
    <EmptyState
      title="No request matches the filters"
      description="The list shows all requests again when the filters are cleared."
      icon={<span className="hw-icon" data-icon="search-01" />}
      action={<Button variant="secondary">Clear all filters</Button>}
    />
  }
/>
```

```vue live example=empty-action
<ResultsView title="My requests" status="empty" empty-title="No request matches the filters">
  <template #empty>
    <EmptyState title="No request matches the filters" description="The list shows all requests again when the filters are cleared.">
      <template #icon><span class="hw-icon" data-icon="search-01"></span></template>
      <template #action><Button variant="secondary">Clear all filters</Button></template>
    </EmptyState>
  </template>
</ResultsView>
```

```ts live example=empty-action framework=angular
template: `<hw-results-view title="My requests" status="empty" emptyTitle="No request matches the filters">
  <hw-empty-state
    hwResultsEmpty
    title="No request matches the filters"
    description="The list shows all requests again when the filters are cleared."
  >
    <span hwEmptyIcon class="hw-icon" data-icon="search-01"></span>
    <button hwButton hwEmptyAction variant="secondary">Clear all filters</button>
  </hw-empty-state>
</hw-results-view>`
```

### A failed request

The alert states in `errorMessage` what failed and what the reader can do. Its button, with the text of `retryLabel`, is rendered while the application listens for it; the handler sends the request again and sets the state to `loading`. The entries of the last answer stay below the alert; when the first request fails there are none, and the application takes its placeholders out of the list. The handler in the React, Vue and Angular examples is a placeholder that does nothing.

```html live example=error static
<section class="hw-results" data-hw="results-view" data-status="error">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">My requests</h2>
    <p class="hw-results-status" role="status"></p>
  </div>
  <div class="hw-alert" data-tone="danger" role="alert">
    <div class="hw-alert-content">
      <p>The requests could not be loaded. Check your connection and try again.</p>
      <button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-results-retry>Try again</button>
    </div>
  </div>
  <div class="hw-results-content">
    <ul>
      <li>REQ-1048: Copy of a document</li>
      <li>REQ-1047: Change of address</li>
    </ul>
  </div>
</section>
```

```tsx live example=error
<ResultsView
  title="My requests"
  status="error"
  errorMessage="The requests could not be loaded. Check your connection and try again."
  retryLabel="Try again"
  onRetry={() => undefined}
>
  <ul>
    <li>REQ-1048: Copy of a document</li>
    <li>REQ-1047: Change of address</li>
  </ul>
</ResultsView>
```

```vue live example=error
<ResultsView
  title="My requests"
  status="error"
  error-message="The requests could not be loaded. Check your connection and try again."
  retry-label="Try again"
  @retry="() => undefined"
>
  <ul>
    <li>REQ-1048: Copy of a document</li>
    <li>REQ-1047: Change of address</li>
  </ul>
</ResultsView>
```

```ts live example=error framework=angular
template: `<hw-results-view
  title="My requests"
  status="error"
  errorMessage="The requests could not be loaded. Check your connection and try again."
  retryLabel="Try again"
  (retried)="null"
>
  <ul>
    <li>REQ-1048: Copy of a document</li>
    <li>REQ-1047: Change of address</li>
  </ul>
</hw-results-view>`
```

Vanilla markup holds the parts of every state that the application uses, and the controller shows those that belong to the state. The texts can stand in the parts or in attributes of the section, from which the controller writes them into the alert, the heading of the message and the text beside the title:

```html
<section
  class="hw-results"
  data-hw="results-view"
  data-hw-results-message="8 requests"
  data-hw-loading-message="Loading the requests"
  data-hw-empty-title="No request matches the filters"
  data-hw-error-message="The requests could not be loaded. Check your connection and try again."
>
  <div class="hw-results-header hw-toolbar">…</div>
  <div class="hw-alert" data-tone="danger" role="alert" hidden>
    <div class="hw-alert-content">
      <p></p>
      <button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-results-retry>Try again</button>
    </div>
  </div>
  <div class="hw-empty" hidden>
    <h3></h3>
    <p>Remove a filter, or choose another status or region.</p>
  </div>
  <div class="hw-results-content">…</div>
</section>
```

## API

### JavaScript

Table: Options of createResultsView

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `status` | `'ready' \| 'loading' \| 'empty' \| 'error'` | `false` | — |
| `resultsMessage` | `string` | `false` | — |
| `loadingMessage` | `string` | `false` | — |
| `emptyTitle` | `string` | `false` | — |
| `errorMessage` | `string` | `false` | — |
| `sort` | `string` | `false` | — |
| `onSortChange` | `(sort: string) => void` | `false` | — |
| `pageSize` | `number` | `false` | — |
| `onPageSizeChange` | `(pageSize: number) => void` | `false` | — |
| `onRetry` | `() => void` | `false` | — |

ResultsView is authored markup. Write a `section` with the class `hw-results`. Its first child is a `div` with the classes `hw-results-header` and `hw-toolbar`, which holds a heading with the class `hw-results-title`, a paragraph with the class `hw-results-status` and, where needed, a `div` with the class `hw-results-controls`. In that element each select stands with its label in a `div` with the class `hw-field`, inside one with the class `hw-results-control`; the select for the order carries `data-hw-results-sort`, and the one for the page size `data-hw-results-page-size`. The other children of the section are a `div` with the class `hw-results-content` for the list and, after it, an optional `div` with the class `hw-results-pagination` for the pages. Before the list stand the optional parts of the other states: an [Alert](./alert.md) with `data-hw-results-retry` on its button, and either an element with the class `hw-empty` or one with `data-hw-results-empty`, whose text the controller does not change. Without either of the two, the text for no results shows beside the heading.

`createResultsView(root, options)` binds the section, and `enhance()` does so for one with `data-hw="results-view"`. It throws an error when the heading, the status or the list is missing. `status` is the state at the start; without it the authored `data-status` counts, and otherwise it is `ready`. Each state needs its text, which comes from `resultsMessage`, `loadingMessage`, `emptyTitle` or `errorMessage`, then from the attributes of the section that [A failed request](#a-failed-request) shows, then from the parts in the markup. `sort` and `pageSize` select an option at the start; a reset of a form around the section returns to it and reports the change. `onSortChange`, `onPageSizeChange` and `onRetry` report what the reader does. `hw:change` on the section reports the same; its `detail` is an object with one field: `sort`, `pageSize` or, for the button of the alert, retry with the value true.

`setStatus(status, message)` of the controller shows a state and reports nothing; a `message` replaces the text of that state from then on. `status`, `sort` and `pageSize` hold the current values. `setSort(sort)` and `setPageSize(pageSize)` change the selects and report the change like one of the reader; a value without an option changes nothing. `focus()` moves focus to the heading, and `destroy()` restores the markup.

### React

Table: Props of ResultsView

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | `true` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `status` | `'ready' \| 'loading' \| 'empty' \| 'error'` | `false` | `'ready'` |
| `resultsMessage` | `string` | `false` | — |
| `loadingMessage` | `string` | `false` | — |
| `emptyTitle` | `string` | `false` | — |
| `emptyDescription` | `string` | `false` | — |
| `errorMessage` | `string` | `false` | — |
| `sortLabel` | `string` | `false` | — |
| `sortOptions` | `readonly Option[]` | `false` | — |
| `sort` | `string` | `false` | — |
| `defaultSort` | `string` | `false` | — |
| `onSortChange` | `(sort: string) => void` | `false` | — |
| `pageSizeLabel` | `string` | `false` | — |
| `pageSizeOptions` | `readonly number[]` | `false` | — |
| `formatPageSize` | `(pageSize: number) => string` | `false` | — |
| `pageSize` | `number` | `false` | — |
| `defaultPageSize` | `number` | `false` | — |
| `onPageSizeChange` | `(pageSize: number) => void` | `false` | — |
| `toolbar` | `ReactNode` | `false` | — |
| `empty` | `ReactNode` | `false` | — |
| `pagination` | `ReactNode` | `false` | — |
| `onRetry` | `() => void` | `false` | — |
| `retryLabel` | `string` | `false` | — |

`title` is the text of the heading, which names the section unless an `aria-label` or `aria-labelledby` does; `headingLevel` is its level. The text of the current `status` is required: `resultsMessage`, `loadingMessage`, `emptyTitle` or `errorMessage`. `onRetry` renders the button of the alert, and `retryLabel`, which is then required, is its text.

`sortOptions` holds the options of the first select, each an `Option` with a `value`, a `label` and an optional `disabled`, and `pageSizeOptions` the numbers of the second. `formatPageSize` returns the text of such a number and defaults to the function String. Each select is rendered when it has options and its label, `sortLabel` or `pageSizeLabel`. `sort` with `onSortChange` and `pageSize` with `onPageSizeChange` control them; `defaultSort` and `defaultPageSize` set their start, which is otherwise the first option that is not disabled. A value without an option also shows that option. The selects have no name, so a form around the component does not submit them. A reset of that form returns them to `defaultSort` and `defaultPageSize`, or without these to the first option, and reports the change.

`toolbar`, `empty` and `pagination` are rendered at their places, and the children are the list. While `empty` is null or false, the default message shows. The other props of a native `section` reach the element. `ref` receives the section, whose `focus()` moves focus to the heading.

### Vue

Table: Props, events and slots of ResultsView

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `title` | prop | `string` | `true` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `status` | prop | `'ready' \| 'loading' \| 'empty' \| 'error'` | `false` | `'ready'` |
| `resultsMessage` | prop | `string` | `false` | — |
| `loadingMessage` | prop | `string` | `false` | — |
| `emptyTitle` | prop | `string` | `false` | — |
| `emptyDescription` | prop | `string` | `false` | — |
| `errorMessage` | prop | `string` | `false` | — |
| `retryLabel` | prop | `string` | `false` | — |
| `sortLabel` | prop | `string` | `false` | — |
| `sortOptions` | prop | `readonly Option[]` | `false` | — |
| `sort` | prop | `string` | `false` | — |
| `defaultSort` | prop | `string` | `false` | — |
| `pageSizeLabel` | prop | `string` | `false` | — |
| `pageSizeOptions` | prop | `readonly number[]` | `false` | — |
| `formatPageSize` | prop | `(pageSize: number) => string` | `false` | — |
| `pageSize` | prop | `number` | `false` | — |
| `defaultPageSize` | prop | `number` | `false` | — |
| `onRetry` | prop | `(() => void) \| (() => void)[]` | `false` | — |
| `update:sort` | event | `(sort: string) => void` | `false` | — |
| `update:pageSize` | event | `(pageSize: number) => void` | `false` | — |
| `toolbar` | slot | — | `false` | — |
| `empty` | slot | — | `false` | — |
| `default` | slot | — | `false` | — |
| `pagination` | slot | — | `false` | — |

The props behave as in React. Bind the two selects with v-model on `sort` and on `pageSize`, or set their start with `defaultSort` and `defaultPageSize`. `onRetry` is the listener for the retry event, written @retry in a template, and the button of the alert is rendered while it is bound. The default slot holds the list, `toolbar` the controls after the selects and `pagination` the pages. `empty` replaces the default message, which shows again while a v-if leaves that slot without content. Other attributes reach the `section`.

The component exposes `focus()`, which moves focus to the heading. A template ref reaches it, as in the example under [Order, page size and pages](#order-page-size-and-pages).

### Angular

Table: Inputs, outputs and content of hw-results-view

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `title` | input | `string` | `true` | — |
| `headingLevel` | input | `number` | `false` | `2` |
| `status` | input | `'ready' \| 'loading' \| 'empty' \| 'error'` | `false` | `'ready'` |
| `resultsMessage` | input | `string` | `false` | `''` |
| `loadingMessage` | input | `string` | `false` | `''` |
| `emptyTitle` | input | `string` | `false` | `''` |
| `emptyDescription` | input | `string` | `false` | `''` |
| `errorMessage` | input | `string` | `false` | `''` |
| `retryLabel` | input | `string` | `false` | `''` |
| `sortLabel` | input | `string` | `false` | `''` |
| `sortOptions` | input | `readonly Option[]` | `false` | `[]` |
| `sort` | input | `string` | `false` | `''` |
| `pageSizeLabel` | input | `string` | `false` | `''` |
| `pageSizeOptions` | input | `readonly number[]` | `false` | — |
| `formatPageSize` | input | `(pageSize: number) => string` | `false` | — |
| `pageSize` | input | `number` | `false` | — |
| `sortChange` | output | `string` | `false` | — |
| `pageSizeChange` | output | `number` | `false` | — |
| `retried` | output | `void` | `false` | — |
| `[hwResultsToolbar]` | content | — | `false` | — |
| `[hwResultsEmpty]` | content | — | `false` | — |
| `*` | content | — | `false` | — |
| `[hwResultsPagination]` | content | — | `false` | — |

`HwResultsViewComponent` (`hw-results-view`) renders the `section` inside its host element. The inputs behave as the props of React. `[(sort)]` and `[(pageSize)]` bind the two selects; a value set at the start is also the one to which a reset of a surrounding form returns. The button of the alert is rendered while a listener is bound to `retried`. The content without an attribute is the list; an element with `hwResultsToolbar` goes to the controls, one with `hwResultsEmpty` replaces the default message, and one with `hwResultsPagination` holds the pages. While an @if block around an element with `hwResultsEmpty` renders nothing, no message shows in its place, and the text of `emptyTitle` shows beside the heading; an @else block with a message of its own prevents this. The elements for the controls and for the pages are always rendered, and the stylesheet hides them while they are empty.

The component has the method `focus()`, which moves focus to the heading; read the component with viewChild to call it. An `aria-label`, `aria-labelledby` or `aria-describedby` on the host reaches the `section`, and the host keeps none of them; an `id` or a class stays on the host. `HwResultsStatus` is the type of `status`.

## Accessibility

ResultsView is a section that its heading names, so assistive technology lists it as a region. The selects are native and have visible labels, and the buttons are native buttons.

Table: Keyboard interaction of ResultsView

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus to the next control: the selects, the controls after them, the button of an error, the list and the pages. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves focus to the previous control in the same order. |
| <kbd>Down Arrow</kbd>, <kbd>Up Arrow</kbd> | Moves to the next or the previous option of the focused select. |
| <kbd>Enter</kbd> | Activates the focused button or link. |
| <kbd>Space</kbd> | Activates the focused button or opens the options of the focused select. |

### Announcements

- The text beside the heading is a live region that stays in the page. A new number of results, the start of loading and an empty result are announced without a move of focus.
- An error is announced by its alert, and the live region is empty then, so nothing is announced twice.
- Write the number together with its noun, such as "8 requests", because the text is announced alone.
- On some systems the arrow keys choose an option at once, and each choice is reported. An application that sends a request for each one ignores the answer to an earlier request.

### Focus

- After a change of page, call `focus()`: the button that the reader activated stands below the list, and the new entries follow the heading. The heading takes focus from a script alone and is not a stop of the Tab key.
- After a new order or a new page size, focus stays on the select.
- When the button of the alert disappears because the list loads again, focus that was on it moves to the heading. In React and Vue it also does so when the button disappears with its handler.
- When the application replaces the entry that has focus, or the list and the pages are hidden while focus is in them, the application places the focus, for example with `focus()`.

### Headings

- Set `headingLevel` to the level that follows the headings of the page around the list.
- The default message for no results has a heading one level below, at most of level 6.

## RTL and localisation

ResultsView has no built-in text. The heading, the labels, the messages and the options are written by the application in the language of the page. The heading stands at the reading start of the header and the controls at the reading end; the controls move below the heading where the space is narrow.

- `resultsMessage` is the whole text with its number, so the application chooses the form that goes with the number. Arabic has several plural forms.
- In React, Vue and Angular `formatPageSize` formats the numbers of `pageSizeOptions`, so an application may show Arabic-Indic digits; without it the digits are Latin.
- In vanilla markup the application writes the options of both selects, so it chooses their digits too.
- The space of the text beside the heading does not depend on its length, so the controls stay in place when the text changes.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of ResultsView; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The [audit follow-up](../dga-audit-followup.md) records what the search page of the supplied files asks of a list of results: the number of results, the order, the pages, and states for loading, for no results and for an error. ResultsView provides these parts.
- The [design principles](../design-principles.md) ask that lists have useful empty and error states.
- ResultsView is listed among the new content and status components in the [roadmap](../roadmap.md). The notes record no mapping of a supplied Platforms Code file to it.
