# Life journeys

The life journeys template gathers related services around one goal of a person and arranges them as ordered stages. It opens with an overview of the journey and gives each stage a description and a link to its service.

## Example

The page header names the journey and states what it covers. The overview states the audience and the number of stages. Each stage is a service card whose category gives its position in the journey, as in Stage 1 of 4, whose description says what the stage achieves and whose action link leads to its service. The stages stand in one column in the order the reader follows them. The services and the data are fictitious.

### Journey

Each stage is one card, and the position of the stage is written in the text of its category, so the order does not depend on the layout. The action link of each card carries a name that includes its service.

```html live example=journey differences=stack-vue-layout-attributes frame width=390
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Starting a small business</h1><p>The services to use, in order, when you start a small business as an individual.</p></div>
    </div>
  </header>
  <h2>Overview</h2>
  <dl class="hw-description-list"><div><dt>Audience</dt><dd>Individuals who start a small business</dd></div><div><dt>Stages</dt><dd>4</dd></div></dl>
  <h2>Stages of the journey</h2>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Stage 1 of 4</span><h3>Reserve a business name</h3></div></header>
    <div class="hw-card-body">
      <p>Check that the name is available and reserve it for your business.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/name-reservation">Reserve a business name</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Stage 2 of 4</span><h3>Register the business</h3></div></header>
    <div class="hw-card-body">
      <p>Register the business under the reserved name.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/business-registration">Register a business</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Stage 3 of 4</span><h3>Obtain a premises permit</h3></div></header>
    <div class="hw-card-body">
      <p>Request a permit for the premises where the business operates.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/premises-permit">Request a premises permit</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Stage 4 of 4</span><h3>Register for tax</h3></div></header>
    <div class="hw-card-body">
      <p>Register the business for tax so that it can issue invoices.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/tax-registration">Register for tax</a></footer>
  </article>
</div>
```

```tsx live example=journey
<Stack>
  <PageHeader title="Starting a small business" description="The services to use, in order, when you start a small business as an individual." />
  <h2>Overview</h2>
  <DescriptionList
    items={[
      { term: 'Audience', description: 'Individuals who start a small business' },
      { term: 'Stages', description: '4' },
    ]}
  />
  <h2>Stages of the journey</h2>
  <ServiceCard
    title="Reserve a business name"
    category="Stage 1 of 4"
    description="Check that the name is available and reserve it for your business."
    href="/services/name-reservation"
    actionLabel="Reserve a business name"
  />
  <ServiceCard
    title="Register the business"
    category="Stage 2 of 4"
    description="Register the business under the reserved name."
    href="/services/business-registration"
    actionLabel="Register a business"
  />
  <ServiceCard
    title="Obtain a premises permit"
    category="Stage 3 of 4"
    description="Request a permit for the premises where the business operates."
    href="/services/premises-permit"
    actionLabel="Request a premises permit"
  />
  <ServiceCard
    title="Register for tax"
    category="Stage 4 of 4"
    description="Register the business for tax so that it can issue invoices."
    href="/services/tax-registration"
    actionLabel="Register for tax"
  />
</Stack>
```

```vue live example=journey
<Stack>
  <PageHeader title="Starting a small business" description="The services to use, in order, when you start a small business as an individual." />
  <h2>Overview</h2>
  <DescriptionList
    :items="[
      { term: 'Audience', description: 'Individuals who start a small business' },
      { term: 'Stages', description: '4' },
    ]"
  />
  <h2>Stages of the journey</h2>
  <ServiceCard
    title="Reserve a business name"
    category="Stage 1 of 4"
    description="Check that the name is available and reserve it for your business."
    href="/services/name-reservation"
    action-label="Reserve a business name"
  />
  <ServiceCard
    title="Register the business"
    category="Stage 2 of 4"
    description="Register the business under the reserved name."
    href="/services/business-registration"
    action-label="Register a business"
  />
  <ServiceCard
    title="Obtain a premises permit"
    category="Stage 3 of 4"
    description="Request a permit for the premises where the business operates."
    href="/services/premises-permit"
    action-label="Request a premises permit"
  />
  <ServiceCard
    title="Register for tax"
    category="Stage 4 of 4"
    description="Register the business for tax so that it can issue invoices."
    href="/services/tax-registration"
    action-label="Register for tax"
  />
</Stack>
```

```ts live example=journey framework=angular
template: `<hw-stack>
  <hw-page-header title="Starting a small business" description="The services to use, in order, when you start a small business as an individual." />
  <h2>Overview</h2>
  <hw-description-list
    [items]="[
      { term: 'Audience', description: 'Individuals who start a small business' },
      { term: 'Stages', description: '4' },
    ]"
  />
  <h2>Stages of the journey</h2>
  <hw-service-card
    title="Reserve a business name"
    category="Stage 1 of 4"
    description="Check that the name is available and reserve it for your business."
    href="/services/name-reservation"
    actionLabel="Reserve a business name"
  />
  <hw-service-card
    title="Register the business"
    category="Stage 2 of 4"
    description="Register the business under the reserved name."
    href="/services/business-registration"
    actionLabel="Register a business"
  />
  <hw-service-card
    title="Obtain a premises permit"
    category="Stage 3 of 4"
    description="Request a permit for the premises where the business operates."
    href="/services/premises-permit"
    actionLabel="Request a premises permit"
  />
  <hw-service-card
    title="Register for tax"
    category="Stage 4 of 4"
    description="Register the business for tax so that it can issue invoices."
    href="/services/tax-registration"
    actionLabel="Register for tax"
  />
</hw-stack>`
```

### Stage with details

A stage can state facts of its service. The first card here adds its duration and its fee through `metadata`, which [ServiceCard](../components/service-card.md) writes as a description list in the body of the card. The other stages are written as in the first state.

```html live example=details differences=stack-vue-layout-attributes frame width=390
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Starting a small business</h1><p>The services to use, in order, when you start a small business as an individual.</p></div>
    </div>
  </header>
  <h2>Overview</h2>
  <dl class="hw-description-list"><div><dt>Audience</dt><dd>Individuals who start a small business</dd></div><div><dt>Stages</dt><dd>4</dd></div></dl>
  <h2>Stages of the journey</h2>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Stage 1 of 4</span><h3>Reserve a business name</h3></div></header>
    <div class="hw-card-body">
      <p>Check that the name is available and reserve it for your business.</p>
      <dl class="hw-description-list"><div><dt>Duration</dt><dd>1 day</dd></div><div><dt>Fee</dt><dd>Free</dd></div></dl>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/name-reservation">Reserve a business name</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Stage 2 of 4</span><h3>Register the business</h3></div></header>
    <div class="hw-card-body">
      <p>Register the business under the reserved name.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/business-registration">Register a business</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Stage 3 of 4</span><h3>Obtain a premises permit</h3></div></header>
    <div class="hw-card-body">
      <p>Request a permit for the premises where the business operates.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/premises-permit">Request a premises permit</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Stage 4 of 4</span><h3>Register for tax</h3></div></header>
    <div class="hw-card-body">
      <p>Register the business for tax so that it can issue invoices.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/tax-registration">Register for tax</a></footer>
  </article>
</div>
```

```tsx live example=details
<Stack>
  <PageHeader title="Starting a small business" description="The services to use, in order, when you start a small business as an individual." />
  <h2>Overview</h2>
  <DescriptionList
    items={[
      { term: 'Audience', description: 'Individuals who start a small business' },
      { term: 'Stages', description: '4' },
    ]}
  />
  <h2>Stages of the journey</h2>
  <ServiceCard
    title="Reserve a business name"
    category="Stage 1 of 4"
    description="Check that the name is available and reserve it for your business."
    metadata={[
      { term: 'Duration', description: '1 day' },
      { term: 'Fee', description: 'Free' },
    ]}
    href="/services/name-reservation"
    actionLabel="Reserve a business name"
  />
  <ServiceCard
    title="Register the business"
    category="Stage 2 of 4"
    description="Register the business under the reserved name."
    href="/services/business-registration"
    actionLabel="Register a business"
  />
  <ServiceCard
    title="Obtain a premises permit"
    category="Stage 3 of 4"
    description="Request a permit for the premises where the business operates."
    href="/services/premises-permit"
    actionLabel="Request a premises permit"
  />
  <ServiceCard
    title="Register for tax"
    category="Stage 4 of 4"
    description="Register the business for tax so that it can issue invoices."
    href="/services/tax-registration"
    actionLabel="Register for tax"
  />
</Stack>
```

```vue live example=details
<Stack>
  <PageHeader title="Starting a small business" description="The services to use, in order, when you start a small business as an individual." />
  <h2>Overview</h2>
  <DescriptionList
    :items="[
      { term: 'Audience', description: 'Individuals who start a small business' },
      { term: 'Stages', description: '4' },
    ]"
  />
  <h2>Stages of the journey</h2>
  <ServiceCard
    title="Reserve a business name"
    category="Stage 1 of 4"
    description="Check that the name is available and reserve it for your business."
    :metadata="[
      { term: 'Duration', description: '1 day' },
      { term: 'Fee', description: 'Free' },
    ]"
    href="/services/name-reservation"
    action-label="Reserve a business name"
  />
  <ServiceCard
    title="Register the business"
    category="Stage 2 of 4"
    description="Register the business under the reserved name."
    href="/services/business-registration"
    action-label="Register a business"
  />
  <ServiceCard
    title="Obtain a premises permit"
    category="Stage 3 of 4"
    description="Request a permit for the premises where the business operates."
    href="/services/premises-permit"
    action-label="Request a premises permit"
  />
  <ServiceCard
    title="Register for tax"
    category="Stage 4 of 4"
    description="Register the business for tax so that it can issue invoices."
    href="/services/tax-registration"
    action-label="Register for tax"
  />
</Stack>
```

```ts live example=details framework=angular
template: `<hw-stack>
  <hw-page-header title="Starting a small business" description="The services to use, in order, when you start a small business as an individual." />
  <h2>Overview</h2>
  <hw-description-list
    [items]="[
      { term: 'Audience', description: 'Individuals who start a small business' },
      { term: 'Stages', description: '4' },
    ]"
  />
  <h2>Stages of the journey</h2>
  <hw-service-card
    title="Reserve a business name"
    category="Stage 1 of 4"
    description="Check that the name is available and reserve it for your business."
    [metadata]="[
      { term: 'Duration', description: '1 day' },
      { term: 'Fee', description: 'Free' },
    ]"
    href="/services/name-reservation"
    actionLabel="Reserve a business name"
  />
  <hw-service-card
    title="Register the business"
    category="Stage 2 of 4"
    description="Register the business under the reserved name."
    href="/services/business-registration"
    actionLabel="Register a business"
  />
  <hw-service-card
    title="Obtain a premises permit"
    category="Stage 3 of 4"
    description="Request a permit for the premises where the business operates."
    href="/services/premises-permit"
    actionLabel="Request a premises permit"
  />
  <hw-service-card
    title="Register for tax"
    category="Stage 4 of 4"
    description="Register the business for tax so that it can issue invoices."
    href="/services/tax-registration"
    actionLabel="Register for tax"
  />
</hw-stack>`
```

Both states are static. The application owns the journey, its services and their destinations; a journey in which the reader has progress, such as completed stages, is a different page and is not part of this template.

## Composition

- [PageHeader](../components/page-header.md) holds the first-level heading with the name of the journey and its description.
- [DescriptionList](../components/description-list.md) states the overview of the journey, its audience and its number of stages, as terms and descriptions.
- [ServiceCard](../components/service-card.md) is one stage: its category gives the position of the stage, its description says what the stage achieves, its optional `metadata` lists facts of the service, and its action link leads to the service. Its title is a third-level heading, so the second-level heading of the stages keeps the heading order of the page.
- [Stack](../components/stack.md) places the page header, the overview and the stages in one column with equal space between them, in the order of the journey.

The order of the stages is stated in the text of each category and is the order of the elements in the document, so a reader of assistive technology meets the stages in sequence. [Timeline](../components/timeline.md) is not placed by the page, because an item of Timeline has no member for a link to a service and an Angular item holds text only. [Stepper](../components/stepper.md) is not placed either, because it shows the progress of the reader through a process, which a journey page before its start does not have.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the template; the evidence of each component is on its own page.

### Sources

- The [reference record](../dga-reference.md) lists the Life Journeys template among the supplied Platforms Code files that were decoded, and the [source inventory](../dga-source-inventory.md) records the file of that template by name, size, hash and export timestamp. The notes do not record a decoded description of the layout of that template, so this page is Hawiyah's arrangement of stages and does not claim to reproduce it.
- The [coverage notes](../coverage.md) place ServiceCard in the group Platform patterns, DescriptionList in Additional content and Stack and PageHeader in Layout. They state that template behavior has a separate evidence gate in the reference record and the roadmap.
- The [card notes](../nic-cards.md) describe Card, the structure that ServiceCard builds on. They do not name ServiceCard, and ServiceCard records no verification evidence of its own.
