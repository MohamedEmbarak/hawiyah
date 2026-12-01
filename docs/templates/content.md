# Content page

The content page template is a page of guidance with an in-page navigation, headings, paragraphs, lists, a note and the date of the last update. The application supplies every text and every section.

## Example

The page header names the page and holds the breadcrumb. Below it, the in-page navigation stands beside the text in a wide viewport and above it in a narrow one, and the text follows in sections, each opened by a second-level heading whose `id` is the target of one entry of the navigation. The first section is current at rest. A note stands inside the section it concerns, and the date of the last update closes the text. Every text is written by the application in the language of the page; the sample content and the date are fictitious.

### Page with navigation

The navigation is named On this page, and its entries follow the order of the sections. The text of each section is a paragraph or a list. A section is its heading and the elements that follow it, up to the next heading. The note is an [Alert](../components/alert.md) of the warning tone, which assistive technology announces as a status. The text stands in an `article` with the `hw-prose` class, which styles the class-less headings, paragraphs and list inside it. The date of the last update is a native `time` element whose datetime attribute holds the ISO date; it is the date on which the content was last maintained, written by the application, not the date of the visit. The group is also compared at 390 px, where the navigation stands above the text.

```html live example=page static differences=container-vue-layout-attributes,stack-vue-layout-attributes,sidebar-adapter-layout-attributes,page-header-angular-actions-region frame width=390
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <nav class="hw-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/help">Help</a></li><li><span aria-current="page">Preparing a request</span></li></ol></nav>
        <div class="hw-page-header-main">
          <div><h1>Preparing a request</h1><p>What to prepare before you start a request in the example portal.</p></div>
        </div>
      </header>
      <div class="hw-sidebar">
        <nav class="hw-content-nav" data-hw="content-navigation" data-sticky="true" aria-label="On this page">
          <h2 class="hw-content-nav-heading">On this page</h2>
          <ul class="hw-content-nav-list"><li><a class="hw-content-nav-link" href="#content-start" data-hw-section="content-start"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">Before you start</span></a></li><li><a class="hw-content-nav-link" href="#content-documents" data-hw-section="content-documents"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">Documents</span></a></li><li><a class="hw-content-nav-link" href="#content-review" data-hw-section="content-review"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">After you submit</span></a></li></ul>
        </nav>
        <article class="hw-prose">
          <h2 id="content-start">Before you start</h2>
          <p>A request takes about ten minutes to complete. You can leave the request and return to it, because each answer is saved when you move to the next step.</p>
          <p>Have the following ready:</p>
          <ul>
            <li>Your contact details</li>
            <li>The reference number of an earlier request, if there is one</li>
            <li>The documents listed in the next section</li>
          </ul>
          <h2 id="content-documents">Documents</h2>
          <p>Attach each document as a file in PDF format. Each file is at most 5 MB.</p>
          <div class="hw-alert" data-tone="warning" role="status">
            <div class="hw-alert-content"><strong>Check the format.</strong><p>A file in another format is not accepted and the request cannot be submitted until it is replaced.</p></div>
          </div>
          <h2 id="content-review">After you submit</h2>
          <p>The request is reviewed in the order in which it is received. The result is sent to the email address that you gave in the request.</p>
          <p>Last updated: <time datetime="2026-09-15">15 September 2026</time></p>
        </article>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=page
<main>
  <Container>
    <Stack>
      <PageHeader
        title="Preparing a request"
        description="What to prepare before you start a request in the example portal."
        breadcrumb={
          <Breadcrumb
            label="Breadcrumb"
            items={[
              { label: 'Home', href: '/' },
              { label: 'Help', href: '/help' },
              { label: 'Preparing a request' },
            ]}
          />
        }
      />
      <Sidebar>
        <ContentNavigation
          label="On this page"
          sticky
          items={[
            { id: 'content-start', label: 'Before you start' },
            { id: 'content-documents', label: 'Documents' },
            { id: 'content-review', label: 'After you submit' },
          ]}
        />
        <article className="hw-prose">
          <h2 id="content-start">Before you start</h2>
          <p>A request takes about ten minutes to complete. You can leave the request and return to it, because each answer is saved when you move to the next step.</p>
          <p>Have the following ready:</p>
          <ul>
            <li>Your contact details</li>
            <li>The reference number of an earlier request, if there is one</li>
            <li>The documents listed in the next section</li>
          </ul>
          <h2 id="content-documents">Documents</h2>
          <p>Attach each document as a file in PDF format. Each file is at most 5 MB.</p>
          <Alert tone="warning" title="Check the format.">
            <p>A file in another format is not accepted and the request cannot be submitted until it is replaced.</p>
          </Alert>
          <h2 id="content-review">After you submit</h2>
          <p>The request is reviewed in the order in which it is received. The result is sent to the email address that you gave in the request.</p>
          <p>Last updated: <time dateTime="2026-09-15">15 September 2026</time></p>
        </article>
      </Sidebar>
    </Stack>
  </Container>
</main>
```

```vue live example=page
<main>
  <Container>
    <Stack>
      <PageHeader title="Preparing a request" description="What to prepare before you start a request in the example portal.">
        <template #breadcrumb>
          <Breadcrumb
            label="Breadcrumb"
            :items="[
              { label: 'Home', href: '/' },
              { label: 'Help', href: '/help' },
              { label: 'Preparing a request' },
            ]"
          />
        </template>
      </PageHeader>
      <Sidebar>
        <ContentNavigation
          label="On this page"
          sticky
          :items="[
            { id: 'content-start', label: 'Before you start' },
            { id: 'content-documents', label: 'Documents' },
            { id: 'content-review', label: 'After you submit' },
          ]"
        />
        <article class="hw-prose">
          <h2 id="content-start">Before you start</h2>
          <p>A request takes about ten minutes to complete. You can leave the request and return to it, because each answer is saved when you move to the next step.</p>
          <p>Have the following ready:</p>
          <ul>
            <li>Your contact details</li>
            <li>The reference number of an earlier request, if there is one</li>
            <li>The documents listed in the next section</li>
          </ul>
          <h2 id="content-documents">Documents</h2>
          <p>Attach each document as a file in PDF format. Each file is at most 5 MB.</p>
          <Alert tone="warning" title="Check the format.">
            <p>A file in another format is not accepted and the request cannot be submitted until it is replaced.</p>
          </Alert>
          <h2 id="content-review">After you submit</h2>
          <p>The request is reviewed in the order in which it is received. The result is sent to the email address that you gave in the request.</p>
          <p>Last updated: <time datetime="2026-09-15">15 September 2026</time></p>
        </article>
      </Sidebar>
    </Stack>
  </Container>
</main>
```

```ts live example=page framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="Preparing a request" description="What to prepare before you start a request in the example portal.">
        <hw-breadcrumb
          hwBreadcrumb
          label="Breadcrumb"
          [items]="[
            { label: 'Home', href: '/' },
            { label: 'Help', href: '/help' },
            { label: 'Preparing a request' },
          ]"
        />
      </hw-page-header>
      <hw-sidebar>
        <hw-content-navigation
          hwSidebar
          label="On this page"
          [sticky]="true"
          [items]="[
            { id: 'content-start', label: 'Before you start' },
            { id: 'content-documents', label: 'Documents' },
            { id: 'content-review', label: 'After you submit' },
          ]"
        />
        <article class="hw-prose">
          <h2 id="content-start">Before you start</h2>
          <p>A request takes about ten minutes to complete. You can leave the request and return to it, because each answer is saved when you move to the next step.</p>
          <p>Have the following ready:</p>
          <ul>
            <li>Your contact details</li>
            <li>The reference number of an earlier request, if there is one</li>
            <li>The documents listed in the next section</li>
          </ul>
          <h2 id="content-documents">Documents</h2>
          <p>Attach each document as a file in PDF format. Each file is at most 5 MB.</p>
          <hw-alert tone="warning" title="Check the format.">
            <p>A file in another format is not accepted and the request cannot be submitted until it is replaced.</p>
          </hw-alert>
          <h2 id="content-review">After you submit</h2>
          <p>The request is reviewed in the order in which it is received. The result is sent to the email address that you gave in the request.</p>
          <p>Last updated: <time datetime="2026-09-15">15 September 2026</time></p>
        </article>
      </hw-sidebar>
    </hw-stack>
  </hw-container>
</main>`
```

## Composition

The template is composed of the components below, each documented on its own page.

- [PageHeader](../components/page-header.md) names the page with the `h1` and holds its description and the breadcrumb.
- [Breadcrumb](../components/breadcrumb.md) names the pages above the content page and marks it as the current page.
- [ContentNavigation](../components/content-navigation.md) lists the sections of the page, marks the current one and scrolls to the section that the reader chooses.
- [Sidebar](../components/sidebar.md) places the navigation beside the text and stacks the two in one column in a narrow viewport, with the navigation first.
- [Alert](../components/alert.md) shows the note inside the section it concerns.
- [Container](../components/container.md) limits the width of the page content.
- [Stack](../components/stack.md) places the page header and the content in one column.

Version 0.3.0 has no component for the text itself. The headings, the paragraphs, the list and the date of the last update are the native elements `h2`, `p`, `ul`, `li` and `time`, and the `hw-prose` class of the stylesheet sets the typography of the long text inside the `article`. The template has no Feedback after the date of the last update; the notes of the supplied Platforms Code files do not record a feedback block in the Content Page, and an application that asks whether the page was useful adds [Feedback](../components/feedback.md) and wires its handling. The group sets no `scrollRoot` on [ContentNavigation](../components/content-navigation.md), so the navigation tracks the scroll of the window; the result of the group does not scroll and shows the first section as current. The [ContentNavigation](../components/content-navigation.md) is pinned on wide screens with `sticky`, so that it stays in view while a long page scrolls.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the template; the evidence of each component is on its own page.

### Sources

- The [reference notes](../dga-reference.md) list the Content Page among the pages of the supplied Platforms Code files, record that the date of a page communicates freshness and is a content-maintenance date, not the current date on every render, and the [source inventory](../dga-source-inventory.md) records the file of the Content Page template with its size, hash and export date. The notes state that the files are an export of a snapshot date and that components embedded in templates do not establish exhaustive component coverage.
- The [content navigation notes](../nic-content-navigation.md) describe the in-page navigation, its marker on the current section and the adaptations of the source, and record that the sections, their identifiers and routing remain with the application.
- The [coverage notes](../coverage.md) place ContentNavigation in the group Additional interaction, Breadcrumb in Initial interaction/navigation, Alert in Initial presentation, and PageHeader, Container, Stack and Sidebar in Layout. They state that template behavior has a separate evidence gate in the reference record and the roadmap.
