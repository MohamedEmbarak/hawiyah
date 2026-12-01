# Digital participation

The digital participation template lists eight participation topics as cards, each with a description and a link, and shows an open consultation. The application supplies every text, destination and consultation.

## Example

Each state below is the page that a reader sees at one moment. The page has one `main` region and an `h1` that names the page. The topics stand under a second-level heading, and each topic is a card whose title is a third-level heading, so the heading order stays unbroken. The grid has one column in a narrow viewport, two columns from the `md` step and four columns from the `lg` step of [Grid](../components/grid.md). The texts, the addresses and the dates in the examples are sample values.

### Topics

Each card names one topic, describes it in one sentence and has one action link whose name refers to the topic, so that a list of links read out of context stays distinguishable. The eight topics are Consultations, Co-creation and ideas, Open data, E-participation policy, Social media, Complaints and suggestions, Beneficiary voice reports, and Portal and service performance statistics.

```html live example=topics static differences=container-vue-layout-attributes,stack-vue-layout-attributes,grid-vue-layout-attributes,service-card-angular-variant-icon frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>Digital participation</h1><p>Take part in the work of the entity and follow what it does with your contribution.</p></div>
        </div>
      </header>
      <h2>Participation topics</h2>
      <div class="hw-grid" style="--hw-layout-columns: 1; --hw-layout-columns-md: 2; --hw-layout-columns-lg: 4">
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Consultations</h3></div></header>
          <div class="hw-card-body">
            <p>Review open consultations and send comments before they close.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/consultations">Browse consultations</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Co-creation and ideas</h3></div></header>
          <div class="hw-card-body">
            <p>Propose ideas and work on proposals with other participants.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/co-creation">Share an idea or join a co-creation</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Open data</h3></div></header>
          <div class="hw-card-body">
            <p>Find datasets that the entity publishes and the terms of their reuse.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/open-data">Browse open data</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>E-participation policy</h3></div></header>
          <div class="hw-card-body">
            <p>Read how the entity collects, handles and answers contributions.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/policy">Read the e-participation policy</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Social media</h3></div></header>
          <div class="hw-card-body">
            <p>Find the channels of the entity and the rules of conduct on them.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/social-media">See social media channels</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Complaints and suggestions</h3></div></header>
          <div class="hw-card-body">
            <p>Send a complaint or a suggestion and follow its handling.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/complaints">Send a complaint or a suggestion</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Beneficiary voice reports</h3></div></header>
          <div class="hw-card-body">
            <p>Read reports that summarise what beneficiaries have said.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/voice-reports">Read beneficiary voice reports</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Portal and service performance statistics</h3></div></header>
          <div class="hw-card-body">
            <p>View statistics on the use and performance of the portal and its services.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/statistics">View performance statistics</a></footer>
        </article>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=topics
<main>
  <Container>
    <Stack>
      <PageHeader title="Digital participation" description="Take part in the work of the entity and follow what it does with your contribution." />
      <h2>Participation topics</h2>
      <Grid columns={{ base: 1, md: 2, lg: 4 }}>
        <ServiceCard title="Consultations" description="Review open consultations and send comments before they close." href="/participation/consultations" actionLabel="Browse consultations" />
        <ServiceCard title="Co-creation and ideas" description="Propose ideas and work on proposals with other participants." href="/participation/co-creation" actionLabel="Share an idea or join a co-creation" />
        <ServiceCard title="Open data" description="Find datasets that the entity publishes and the terms of their reuse." href="/participation/open-data" actionLabel="Browse open data" />
        <ServiceCard title="E-participation policy" description="Read how the entity collects, handles and answers contributions." href="/participation/policy" actionLabel="Read the e-participation policy" />
        <ServiceCard title="Social media" description="Find the channels of the entity and the rules of conduct on them." href="/participation/social-media" actionLabel="See social media channels" />
        <ServiceCard title="Complaints and suggestions" description="Send a complaint or a suggestion and follow its handling." href="/participation/complaints" actionLabel="Send a complaint or a suggestion" />
        <ServiceCard title="Beneficiary voice reports" description="Read reports that summarise what beneficiaries have said." href="/participation/voice-reports" actionLabel="Read beneficiary voice reports" />
        <ServiceCard title="Portal and service performance statistics" description="View statistics on the use and performance of the portal and its services." href="/participation/statistics" actionLabel="View performance statistics" />
      </Grid>
    </Stack>
  </Container>
</main>
```

```vue live example=topics
<main>
  <Container>
    <Stack>
      <PageHeader title="Digital participation" description="Take part in the work of the entity and follow what it does with your contribution." />
      <h2>Participation topics</h2>
      <Grid :columns="{ base: 1, md: 2, lg: 4 }">
        <ServiceCard title="Consultations" description="Review open consultations and send comments before they close." href="/participation/consultations" action-label="Browse consultations" />
        <ServiceCard title="Co-creation and ideas" description="Propose ideas and work on proposals with other participants." href="/participation/co-creation" action-label="Share an idea or join a co-creation" />
        <ServiceCard title="Open data" description="Find datasets that the entity publishes and the terms of their reuse." href="/participation/open-data" action-label="Browse open data" />
        <ServiceCard title="E-participation policy" description="Read how the entity collects, handles and answers contributions." href="/participation/policy" action-label="Read the e-participation policy" />
        <ServiceCard title="Social media" description="Find the channels of the entity and the rules of conduct on them." href="/participation/social-media" action-label="See social media channels" />
        <ServiceCard title="Complaints and suggestions" description="Send a complaint or a suggestion and follow its handling." href="/participation/complaints" action-label="Send a complaint or a suggestion" />
        <ServiceCard title="Beneficiary voice reports" description="Read reports that summarise what beneficiaries have said." href="/participation/voice-reports" action-label="Read beneficiary voice reports" />
        <ServiceCard title="Portal and service performance statistics" description="View statistics on the use and performance of the portal and its services." href="/participation/statistics" action-label="View performance statistics" />
      </Grid>
    </Stack>
  </Container>
</main>
```

```ts live example=topics framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="Digital participation" description="Take part in the work of the entity and follow what it does with your contribution." />
      <h2>Participation topics</h2>
      <hw-grid [columns]="{ base: 1, md: 2, lg: 4 }">
        <hw-service-card title="Consultations" description="Review open consultations and send comments before they close." href="/participation/consultations" actionLabel="Browse consultations" />
        <hw-service-card title="Co-creation and ideas" description="Propose ideas and work on proposals with other participants." href="/participation/co-creation" actionLabel="Share an idea or join a co-creation" />
        <hw-service-card title="Open data" description="Find datasets that the entity publishes and the terms of their reuse." href="/participation/open-data" actionLabel="Browse open data" />
        <hw-service-card title="E-participation policy" description="Read how the entity collects, handles and answers contributions." href="/participation/policy" actionLabel="Read the e-participation policy" />
        <hw-service-card title="Social media" description="Find the channels of the entity and the rules of conduct on them." href="/participation/social-media" actionLabel="See social media channels" />
        <hw-service-card title="Complaints and suggestions" description="Send a complaint or a suggestion and follow its handling." href="/participation/complaints" actionLabel="Send a complaint or a suggestion" />
        <hw-service-card title="Beneficiary voice reports" description="Read reports that summarise what beneficiaries have said." href="/participation/voice-reports" actionLabel="Read beneficiary voice reports" />
        <hw-service-card title="Portal and service performance statistics" description="View statistics on the use and performance of the portal and its services." href="/participation/statistics" actionLabel="View performance statistics" />
      </hw-grid>
    </hw-stack>
  </hw-container>
</main>`
```

### Open consultation

When a consultation is open, a card above the topics names it with a category, a short description and its status and dates as facts, and its action link names the consultation. The dates are plain text written by the application, so that it controls the calendar, the numerals and the format. The card states the status in words and not by colour.

```html live example=consultation static differences=container-vue-layout-attributes,stack-vue-layout-attributes,grid-vue-layout-attributes,service-card-angular-variant-icon frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>Digital participation</h1><p>Take part in the work of the entity and follow what it does with your contribution.</p></div>
        </div>
      </header>
      <h2>Open consultation</h2>
      <article class="hw-card hw-service-card">
        <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Consultation</span><h3>Draft service charter</h3></div></header>
        <div class="hw-card-body">
          <p>Comment on the proposed commitments for response times.</p>
          <dl class="hw-description-list"><div><dt>Status</dt><dd>Open</dd></div><div><dt>Opens</dt><dd>1 December 2026</dd></div><div><dt>Closes</dt><dd>31 January 2027</dd></div></dl>
        </div>
        <footer class="hw-card-footer"><a class="hw-link" href="/participation/consultations/service-charter">Comment on the draft service charter</a></footer>
      </article>
      <h2>Participation topics</h2>
      <div class="hw-grid" style="--hw-layout-columns: 1; --hw-layout-columns-md: 2; --hw-layout-columns-lg: 4">
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Consultations</h3></div></header>
          <div class="hw-card-body">
            <p>Review open consultations and send comments before they close.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/consultations">Browse consultations</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Co-creation and ideas</h3></div></header>
          <div class="hw-card-body">
            <p>Propose ideas and work on proposals with other participants.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/co-creation">Share an idea or join a co-creation</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Open data</h3></div></header>
          <div class="hw-card-body">
            <p>Find datasets that the entity publishes and the terms of their reuse.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/open-data">Browse open data</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>E-participation policy</h3></div></header>
          <div class="hw-card-body">
            <p>Read how the entity collects, handles and answers contributions.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/policy">Read the e-participation policy</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Social media</h3></div></header>
          <div class="hw-card-body">
            <p>Find the channels of the entity and the rules of conduct on them.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/social-media">See social media channels</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Complaints and suggestions</h3></div></header>
          <div class="hw-card-body">
            <p>Send a complaint or a suggestion and follow its handling.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/complaints">Send a complaint or a suggestion</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Beneficiary voice reports</h3></div></header>
          <div class="hw-card-body">
            <p>Read reports that summarise what beneficiaries have said.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/voice-reports">Read beneficiary voice reports</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>Portal and service performance statistics</h3></div></header>
          <div class="hw-card-body">
            <p>View statistics on the use and performance of the portal and its services.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/statistics">View performance statistics</a></footer>
        </article>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=consultation
<main>
  <Container>
    <Stack>
      <PageHeader title="Digital participation" description="Take part in the work of the entity and follow what it does with your contribution." />
      <h2>Open consultation</h2>
      <ServiceCard
        title="Draft service charter"
        category="Consultation"
        description="Comment on the proposed commitments for response times."
        metadata={[
          { term: 'Status', description: 'Open' },
          { term: 'Opens', description: '1 December 2026' },
          { term: 'Closes', description: '31 January 2027' },
        ]}
        href="/participation/consultations/service-charter"
        actionLabel="Comment on the draft service charter"
      />
      <h2>Participation topics</h2>
      <Grid columns={{ base: 1, md: 2, lg: 4 }}>
        <ServiceCard title="Consultations" description="Review open consultations and send comments before they close." href="/participation/consultations" actionLabel="Browse consultations" />
        <ServiceCard title="Co-creation and ideas" description="Propose ideas and work on proposals with other participants." href="/participation/co-creation" actionLabel="Share an idea or join a co-creation" />
        <ServiceCard title="Open data" description="Find datasets that the entity publishes and the terms of their reuse." href="/participation/open-data" actionLabel="Browse open data" />
        <ServiceCard title="E-participation policy" description="Read how the entity collects, handles and answers contributions." href="/participation/policy" actionLabel="Read the e-participation policy" />
        <ServiceCard title="Social media" description="Find the channels of the entity and the rules of conduct on them." href="/participation/social-media" actionLabel="See social media channels" />
        <ServiceCard title="Complaints and suggestions" description="Send a complaint or a suggestion and follow its handling." href="/participation/complaints" actionLabel="Send a complaint or a suggestion" />
        <ServiceCard title="Beneficiary voice reports" description="Read reports that summarise what beneficiaries have said." href="/participation/voice-reports" actionLabel="Read beneficiary voice reports" />
        <ServiceCard title="Portal and service performance statistics" description="View statistics on the use and performance of the portal and its services." href="/participation/statistics" actionLabel="View performance statistics" />
      </Grid>
    </Stack>
  </Container>
</main>
```

```vue live example=consultation
<main>
  <Container>
    <Stack>
      <PageHeader title="Digital participation" description="Take part in the work of the entity and follow what it does with your contribution." />
      <h2>Open consultation</h2>
      <ServiceCard
        title="Draft service charter"
        category="Consultation"
        description="Comment on the proposed commitments for response times."
        :metadata="[
          { term: 'Status', description: 'Open' },
          { term: 'Opens', description: '1 December 2026' },
          { term: 'Closes', description: '31 January 2027' },
        ]"
        href="/participation/consultations/service-charter"
        action-label="Comment on the draft service charter"
      />
      <h2>Participation topics</h2>
      <Grid :columns="{ base: 1, md: 2, lg: 4 }">
        <ServiceCard title="Consultations" description="Review open consultations and send comments before they close." href="/participation/consultations" action-label="Browse consultations" />
        <ServiceCard title="Co-creation and ideas" description="Propose ideas and work on proposals with other participants." href="/participation/co-creation" action-label="Share an idea or join a co-creation" />
        <ServiceCard title="Open data" description="Find datasets that the entity publishes and the terms of their reuse." href="/participation/open-data" action-label="Browse open data" />
        <ServiceCard title="E-participation policy" description="Read how the entity collects, handles and answers contributions." href="/participation/policy" action-label="Read the e-participation policy" />
        <ServiceCard title="Social media" description="Find the channels of the entity and the rules of conduct on them." href="/participation/social-media" action-label="See social media channels" />
        <ServiceCard title="Complaints and suggestions" description="Send a complaint or a suggestion and follow its handling." href="/participation/complaints" action-label="Send a complaint or a suggestion" />
        <ServiceCard title="Beneficiary voice reports" description="Read reports that summarise what beneficiaries have said." href="/participation/voice-reports" action-label="Read beneficiary voice reports" />
        <ServiceCard title="Portal and service performance statistics" description="View statistics on the use and performance of the portal and its services." href="/participation/statistics" action-label="View performance statistics" />
      </Grid>
    </Stack>
  </Container>
</main>
```

```ts live example=consultation framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="Digital participation" description="Take part in the work of the entity and follow what it does with your contribution." />
      <h2>Open consultation</h2>
      <hw-service-card
        title="Draft service charter"
        category="Consultation"
        description="Comment on the proposed commitments for response times."
        [metadata]="[
          { term: 'Status', description: 'Open' },
          { term: 'Opens', description: '1 December 2026' },
          { term: 'Closes', description: '31 January 2027' },
        ]"
        href="/participation/consultations/service-charter"
        actionLabel="Comment on the draft service charter"
      />
      <h2>Participation topics</h2>
      <hw-grid [columns]="{ base: 1, md: 2, lg: 4 }">
        <hw-service-card title="Consultations" description="Review open consultations and send comments before they close." href="/participation/consultations" actionLabel="Browse consultations" />
        <hw-service-card title="Co-creation and ideas" description="Propose ideas and work on proposals with other participants." href="/participation/co-creation" actionLabel="Share an idea or join a co-creation" />
        <hw-service-card title="Open data" description="Find datasets that the entity publishes and the terms of their reuse." href="/participation/open-data" actionLabel="Browse open data" />
        <hw-service-card title="E-participation policy" description="Read how the entity collects, handles and answers contributions." href="/participation/policy" actionLabel="Read the e-participation policy" />
        <hw-service-card title="Social media" description="Find the channels of the entity and the rules of conduct on them." href="/participation/social-media" actionLabel="See social media channels" />
        <hw-service-card title="Complaints and suggestions" description="Send a complaint or a suggestion and follow its handling." href="/participation/complaints" actionLabel="Send a complaint or a suggestion" />
        <hw-service-card title="Beneficiary voice reports" description="Read reports that summarise what beneficiaries have said." href="/participation/voice-reports" actionLabel="Read beneficiary voice reports" />
        <hw-service-card title="Portal and service performance statistics" description="View statistics on the use and performance of the portal and its services." href="/participation/statistics" actionLabel="View performance statistics" />
      </hw-grid>
    </hw-stack>
  </hw-container>
</main>`
```

## Composition

The template is composed of the components below, each documented on its own page.

- [PageHeader](../components/page-header.md) names the page with the `h1` and states its purpose.
- [ServiceCard](../components/service-card.md) is the card of each topic and the card of the open consultation, with its facts.
- [Grid](../components/grid.md) places the topic cards in columns.
- [Container](../components/container.md) limits the width of the page content.
- [Stack](../components/stack.md) places the blocks of the page in one column.

Version 0.3.0 has no component for a list of topics or for a consultation. The template uses ServiceCard for each card, which its component page describes as a summary of one service, and the card writes its title as a third-level heading. The status of the consultation is a fact in words in the card, and the category is the short label that the card itself renders as a badge. A component that follows the dates of a consultation and changes its status is not part of the packages.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the template; the evidence of each component is on its own page.

### Sources

- The [participation notes](../dga-participation.md) list the eight participation topics that the supplied e-participation template names, and record the descriptions of the earlier guide composition as illustrative copy, and record that production integrations supply their own consultation, dataset, policy, report and statistics destinations.
- The same notes record a four-column desktop grid for the eight topics in the supplied frames, and keep the existing responsive adaptation of two columns and one column on narrower viewports. They state that matching the headings does not establish complete visual equivalence or readiness of production content.
