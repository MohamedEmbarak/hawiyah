# Frequently asked questions

The frequently asked questions template shows questions grouped by topic with expandable answers, and a search field above them. The application filters the questions and owns every text, and the page shows an empty state when no question matches.

## Example

Each state below is the page that a reader sees at one moment of a search over the questions: the full list, a query that matches some questions, and a query that matches none. The page has one `main` region, an `h1` that names the page, and the search field above the questions, so that a reader can change the query without leaving the page. The count stands under the field and is a paragraph with `role="status"`, which assistive technology announces when the application changes its content in place; the content present when the page loads is not announced.

### Questions by topic

Each topic is a native `h2` followed by one accordion. A question is the trigger of a section and its answer is the content, so that a reader opens only the answers that matter and the headings give the page its outline. Sections of the same topic can be open at the same time, as on the [Accordion](../components/accordion.md) page. The example shows the search button without a handler; the application handles the search callback of [SearchField](../components/search-field.md) or places the field in a form, as that page describes; in vanilla the application handles the click of the button itself.

```html live example=topics static differences=container-vue-layout-attributes,stack-vue-layout-attributes,search-field-adapter-markup frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>Frequently asked questions</h1></div>
        </div>
      </header>
      <div class="hw-field hw-search-field" data-hw="search-field">
        <label class="hw-label" for="topics-query">Search the questions</label>
        <div class="hw-input-group">
          <div class="hw-search-control">
            <input class="hw-input" id="topics-query" name="query" type="search" data-hw-search-input>
            <button class="hw-button hw-search-clear" type="button" data-variant="ghost" data-size="md" aria-label="Clear search" data-hw-search-clear></button>
          </div>
          <button class="hw-button hw-search-submit" type="button" data-variant="primary" data-size="md" aria-label="Search"><span class="hw-search-submit-icon" aria-hidden="true"></span></button>
        </div>
      </div>
      <p role="status">5 questions in 2 topics</p>
      <h2>Applications</h2>
      <div class="hw-accordion" data-hw="accordion">
        <details class="hw-accordion-item" data-hw-value="who">
          <summary class="hw-accordion-trigger">Who can submit an application</summary>
          <div class="hw-accordion-content">An applicant, or a representative who holds a signed authorisation, can submit an application.</div>
        </details>
        <details class="hw-accordion-item" data-hw-value="documents">
          <summary class="hw-accordion-trigger">Which documents are needed</summary>
          <div class="hw-accordion-content">Attach a copy of the identity document and one proof of address.</div>
        </details>
        <details class="hw-accordion-item" data-hw-value="duration">
          <summary class="hw-accordion-trigger">How long a review takes</summary>
          <div class="hw-accordion-content">A review takes five working days from the date of submission.</div>
        </details>
      </div>
      <h2>Your information</h2>
      <div class="hw-accordion" data-hw="accordion">
        <details class="hw-accordion-item" data-hw-value="edit">
          <summary class="hw-accordion-trigger">How to correct a submitted detail</summary>
          <div class="hw-accordion-content">Open the application from your list of applications and select Edit before the review starts.</div>
        </details>
        <details class="hw-accordion-item" data-hw-value="retention">
          <summary class="hw-accordion-trigger">How long an application is kept</summary>
          <div class="hw-accordion-content">An application is kept for the period that the service states on its page.</div>
        </details>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=topics
<main>
  <Container>
    <Stack>
      <PageHeader title="Frequently asked questions" />
      <SearchField label="Search the questions" name="query" clearLabel="Clear search" showSearchButton searchLabel="Search" />
      <p role="status">5 questions in 2 topics</p>
      <h2>Applications</h2>
      <Accordion
        items={[
          { value: 'who', title: 'Who can submit an application', content: 'An applicant, or a representative who holds a signed authorisation, can submit an application.' },
          { value: 'documents', title: 'Which documents are needed', content: 'Attach a copy of the identity document and one proof of address.' },
          { value: 'duration', title: 'How long a review takes', content: 'A review takes five working days from the date of submission.' },
        ]}
      />
      <h2>Your information</h2>
      <Accordion
        items={[
          { value: 'edit', title: 'How to correct a submitted detail', content: 'Open the application from your list of applications and select Edit before the review starts.' },
          { value: 'retention', title: 'How long an application is kept', content: 'An application is kept for the period that the service states on its page.' },
        ]}
      />
    </Stack>
  </Container>
</main>
```

```vue live example=topics
<main>
  <Container>
    <Stack>
      <PageHeader title="Frequently asked questions" />
      <SearchField label="Search the questions" name="query" clear-label="Clear search" show-search-button search-label="Search" />
      <p role="status">5 questions in 2 topics</p>
      <h2>Applications</h2>
      <Accordion
        :items="[
          { value: 'who', title: 'Who can submit an application', content: 'An applicant, or a representative who holds a signed authorisation, can submit an application.' },
          { value: 'documents', title: 'Which documents are needed', content: 'Attach a copy of the identity document and one proof of address.' },
          { value: 'duration', title: 'How long a review takes', content: 'A review takes five working days from the date of submission.' },
        ]"
      />
      <h2>Your information</h2>
      <Accordion
        :items="[
          { value: 'edit', title: 'How to correct a submitted detail', content: 'Open the application from your list of applications and select Edit before the review starts.' },
          { value: 'retention', title: 'How long an application is kept', content: 'An application is kept for the period that the service states on its page.' },
        ]"
      />
    </Stack>
  </Container>
</main>
```

```ts live example=topics framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="Frequently asked questions" />
      <hw-search-field label="Search the questions" name="query" clearLabel="Clear search" [showSearchButton]="true" searchLabel="Search" />
      <p role="status">5 questions in 2 topics</p>
      <h2>Applications</h2>
      <hw-accordion
        [items]="[
          { value: 'who', title: 'Who can submit an application', content: 'An applicant, or a representative who holds a signed authorisation, can submit an application.' },
          { value: 'documents', title: 'Which documents are needed', content: 'Attach a copy of the identity document and one proof of address.' },
          { value: 'duration', title: 'How long a review takes', content: 'A review takes five working days from the date of submission.' },
        ]"
      />
      <h2>Your information</h2>
      <hw-accordion
        [items]="[
          { value: 'edit', title: 'How to correct a submitted detail', content: 'Open the application from your list of applications and select Edit before the review starts.' },
          { value: 'retention', title: 'How long an application is kept', content: 'An application is kept for the period that the service states on its page.' },
        ]"
      />
    </hw-stack>
  </hw-container>
</main>`
```

### Matching questions

A query that matches some questions leaves the field holding the query, the count naming it and only the matching questions in their accordions. A topic without a match is not rendered, so its `h2` is absent as well. The application decides which questions match and updates the count; the example shows the result of the query kept.

```html live example=filtered static differences=container-vue-layout-attributes,stack-vue-layout-attributes,search-field-adapter-markup frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>Frequently asked questions</h1></div>
        </div>
      </header>
      <div class="hw-field hw-search-field" data-hw="search-field">
        <label class="hw-label" for="filtered-query">Search the questions</label>
        <div class="hw-input-group">
          <div class="hw-search-control">
            <input class="hw-input" id="filtered-query" name="query" type="search" value="kept" data-hw-search-input>
            <button class="hw-button hw-search-clear" type="button" data-variant="ghost" data-size="md" aria-label="Clear search" data-hw-search-clear></button>
          </div>
          <button class="hw-button hw-search-submit" type="button" data-variant="primary" data-size="md" aria-label="Search"><span class="hw-search-submit-icon" aria-hidden="true"></span></button>
        </div>
      </div>
      <p role="status">1 question for kept</p>
      <h2>Your information</h2>
      <div class="hw-accordion" data-hw="accordion">
        <details class="hw-accordion-item" data-hw-value="retention">
          <summary class="hw-accordion-trigger">How long an application is kept</summary>
          <div class="hw-accordion-content">An application is kept for the period that the service states on its page.</div>
        </details>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=filtered
<main>
  <Container>
    <Stack>
      <PageHeader title="Frequently asked questions" />
      <SearchField label="Search the questions" name="query" defaultValue="kept" clearLabel="Clear search" showSearchButton searchLabel="Search" />
      <p role="status">1 question for kept</p>
      <h2>Your information</h2>
      <Accordion
        items={[
          { value: 'retention', title: 'How long an application is kept', content: 'An application is kept for the period that the service states on its page.' },
        ]}
      />
    </Stack>
  </Container>
</main>
```

```vue live example=filtered
<main>
  <Container>
    <Stack>
      <PageHeader title="Frequently asked questions" />
      <SearchField label="Search the questions" name="query" default-value="kept" clear-label="Clear search" show-search-button search-label="Search" />
      <p role="status">1 question for kept</p>
      <h2>Your information</h2>
      <Accordion
        :items="[
          { value: 'retention', title: 'How long an application is kept', content: 'An application is kept for the period that the service states on its page.' },
        ]"
      />
    </Stack>
  </Container>
</main>
```

```ts live example=filtered framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="Frequently asked questions" />
      <hw-search-field label="Search the questions" name="query" value="kept" clearLabel="Clear search" [showSearchButton]="true" searchLabel="Search" />
      <p role="status">1 question for kept</p>
      <h2>Your information</h2>
      <hw-accordion
        [items]="[
          { value: 'retention', title: 'How long an application is kept', content: 'An application is kept for the period that the service states on its page.' },
        ]"
      />
    </hw-stack>
  </hw-container>
</main>`
```

### No matching question

The empty state is a separate state of the page. The search field keeps the query that matched nothing, so that the reader can correct it, the count states that no question matches, and the empty state says what to do next. The topics and their accordions are not rendered; a native `h2` named Questions keeps the heading order unbroken, because the title of [EmptyState](../components/empty-state.md) is a third-level heading. The action of the empty state is shown without a handler; the application handles it by clearing the query and showing every question again. For the action to clear the field, the field is controlled as the SearchField page describes; the example sets the query only as an initial value.

```html live example=empty static differences=container-vue-layout-attributes,stack-vue-layout-attributes,search-field-adapter-markup frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>Frequently asked questions</h1></div>
        </div>
      </header>
      <div class="hw-field hw-search-field" data-hw="search-field">
        <label class="hw-label" for="empty-query">Search the questions</label>
        <div class="hw-input-group">
          <div class="hw-search-control">
            <input class="hw-input" id="empty-query" name="query" type="search" value="refund of a fee" data-hw-search-input>
            <button class="hw-button hw-search-clear" type="button" data-variant="ghost" data-size="md" aria-label="Clear search" data-hw-search-clear></button>
          </div>
          <button class="hw-button hw-search-submit" type="button" data-variant="primary" data-size="md" aria-label="Search"><span class="hw-search-submit-icon" aria-hidden="true"></span></button>
        </div>
      </div>
      <p role="status">0 questions for refund of a fee</p>
      <h2>Questions</h2>
      <div class="hw-empty">
        <span class="hw-empty-icon" aria-hidden="true"><span class="hw-icon" data-icon="search-01"></span></span>
        <h3>No matching question</h3>
        <p>No question contains the words you entered. Check the spelling, search with fewer words or show every question.</p>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">Show all questions</button>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=empty
<main>
  <Container>
    <Stack>
      <PageHeader title="Frequently asked questions" />
      <SearchField label="Search the questions" name="query" defaultValue="refund of a fee" clearLabel="Clear search" showSearchButton searchLabel="Search" />
      <p role="status">0 questions for refund of a fee</p>
      <h2>Questions</h2>
      <EmptyState
        title="No matching question"
        description="No question contains the words you entered. Check the spelling, search with fewer words or show every question."
        icon={<span className="hw-icon" data-icon="search-01" />}
        action={<Button variant="secondary">Show all questions</Button>}
      />
    </Stack>
  </Container>
</main>
```

```vue live example=empty
<main>
  <Container>
    <Stack>
      <PageHeader title="Frequently asked questions" />
      <SearchField label="Search the questions" name="query" default-value="refund of a fee" clear-label="Clear search" show-search-button search-label="Search" />
      <p role="status">0 questions for refund of a fee</p>
      <h2>Questions</h2>
      <EmptyState
        title="No matching question"
        description="No question contains the words you entered. Check the spelling, search with fewer words or show every question."
      >
        <template #icon><span class="hw-icon" data-icon="search-01"></span></template>
        <template #action><Button variant="secondary">Show all questions</Button></template>
      </EmptyState>
    </Stack>
  </Container>
</main>
```

```ts live example=empty framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="Frequently asked questions" />
      <hw-search-field label="Search the questions" name="query" value="refund of a fee" clearLabel="Clear search" [showSearchButton]="true" searchLabel="Search" />
      <p role="status">0 questions for refund of a fee</p>
      <h2>Questions</h2>
      <hw-empty-state
        title="No matching question"
        description="No question contains the words you entered. Check the spelling, search with fewer words or show every question."
      >
        <span hwEmptyIcon class="hw-icon" data-icon="search-01"></span>
        <button hwButton hwEmptyAction variant="secondary">Show all questions</button>
      </hw-empty-state>
    </hw-stack>
  </hw-container>
</main>`
```

## Composition

The template is composed of the components below, each documented on its own page.

- [PageHeader](../components/page-header.md) names the page with the `h1`.
- [SearchField](../components/search-field.md) holds the query and reports it; the application filters the questions.
- [Accordion](../components/accordion.md) shows the questions of one topic, each with its answer behind a trigger.
- [EmptyState](../components/empty-state.md) is the state of a search that matches no question.
- [Button](../components/button.md) is the action of the empty state.
- [Container](../components/container.md) limits the width of the page content.
- [Stack](../components/stack.md) places the blocks of the page in one column.

Version 0.3.0 has no component for a list of questions grouped by topic, for the count of matching questions or for a filter by topic. The template writes the topic headings and the count with the native elements `h2` and `p`, and it filters nothing: the application decides which questions an accordion holds and updates the count. A component that announces a changed count is not part of the packages.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the template; the evidence of each component is on its own page.

### Sources

- The [reference notes](../dga-reference.md) list the FAQ among the inspected files of the supplied Platforms Code files, and the [source inventory](../dga-source-inventory.md) records the supplied file with its size, hash and export time. The notes state that 2026-10-29 is the date of the export and not a release number, and that it does not establish that the supplied files are the latest guidance. They record the supplied file but not its content, so the composition of this template is not mapped from it.
- The [accordion notes](../nic-accordion.md) map the spacing, colours and indicator timing of the supplied accordion stylesheet onto the native disclosure markup, and the [motion notes](../accordion-motion.md) describe its height animation and its reduced-motion behaviour.
- The [search notes](../nic-search.md) describe the search field and its clear action, and record that the search and form events remain application-owned. The [coverage notes](../coverage.md) list EmptyState among the presentation components.
