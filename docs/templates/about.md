# About the portal

The about template states the purpose of a portal, its principles, the entity responsible for it and links to related pages. The application supplies every text, every address and the name of the entity.

## Example

The page has one `main` region and an `h1` that names the page. The purpose, the principles, the entity and the related pages each stand in a section with a second-level heading, so that assistive technology lists the sections as named regions and the heading order stays unbroken. Each section takes its name from the second-level heading that its `aria-labelledby` attribute points to. The entity in the example is fictitious.

The purpose is one short paragraph. The principles are a list in which each item states one commitment in a full sentence. The facts of the entity stand in a description list, and the links to the related pages (contact, sitemap and participation) stand in a list whose link texts name their destinations.

```html live example=page static differences=container-vue-layout-attributes,stack-vue-layout-attributes,section-vue-layout-attributes,page-header-angular-actions-region frame width=390
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>About the portal</h1><p>The purpose of the portal, how it is run and who is responsible for it.</p></div>
        </div>
      </header>
      <section class="hw-section" aria-labelledby="about-purpose-title">
        <h2 id="about-purpose-title">Purpose</h2>
        <p>The portal gathers the services of the entity in one place, so that a reader can find a service, understand what it requires and complete it without visiting an office.</p>
      </section>
      <section class="hw-section" aria-labelledby="about-principles-title">
        <h2 id="about-principles-title">Principles</h2>
        <ul>
          <li>Each page states its purpose in its title.</li>
          <li>Every service describes its requirements before it asks for any information.</li>
          <li>The portal is available in Arabic and in English, and each language is shown in its own reading direction.</li>
          <li>Every action can be reached and completed with the keyboard.</li>
        </ul>
      </section>
      <section class="hw-section" aria-labelledby="about-entity-title">
        <h2 id="about-entity-title">The entity responsible</h2>
        <dl class="hw-description-list">
          <div><dt>Entity</dt><dd>Example Services Authority</dd></div>
          <div><dt>Unit</dt><dd>Portal Management Office</dd></div>
          <div><dt>Last reviewed</dt><dd>January 2026</dd></div>
        </dl>
      </section>
      <section class="hw-section" aria-labelledby="about-related-title">
        <h2 id="about-related-title">Related pages</h2>
        <ul>
          <li><a class="hw-link" href="/contact">Contact the entity</a></li>
          <li><a class="hw-link" href="/sitemap">Browse the sitemap</a></li>
          <li><a class="hw-link" href="/participation">Take part in consultations and share ideas</a></li>
        </ul>
      </section>
    </div>
  </div>
</main>
```

```tsx live example=page
<main>
  <Container>
    <Stack>
      <PageHeader title="About the portal" description="The purpose of the portal, how it is run and who is responsible for it." />
      <Section aria-labelledby="about-purpose-title">
        <h2 id="about-purpose-title">Purpose</h2>
        <p>The portal gathers the services of the entity in one place, so that a reader can find a service, understand what it requires and complete it without visiting an office.</p>
      </Section>
      <Section aria-labelledby="about-principles-title">
        <h2 id="about-principles-title">Principles</h2>
        <ul>
          <li>Each page states its purpose in its title.</li>
          <li>Every service describes its requirements before it asks for any information.</li>
          <li>The portal is available in Arabic and in English, and each language is shown in its own reading direction.</li>
          <li>Every action can be reached and completed with the keyboard.</li>
        </ul>
      </Section>
      <Section aria-labelledby="about-entity-title">
        <h2 id="about-entity-title">The entity responsible</h2>
        <DescriptionList
          items={[
            { term: 'Entity', description: 'Example Services Authority' },
            { term: 'Unit', description: 'Portal Management Office' },
            { term: 'Last reviewed', description: 'January 2026' },
          ]}
        />
      </Section>
      <Section aria-labelledby="about-related-title">
        <h2 id="about-related-title">Related pages</h2>
        <ul>
          <li><Link href="/contact">Contact the entity</Link></li>
          <li><Link href="/sitemap">Browse the sitemap</Link></li>
          <li><Link href="/participation">Take part in consultations and share ideas</Link></li>
        </ul>
      </Section>
    </Stack>
  </Container>
</main>
```

```vue live example=page
<main>
  <Container>
    <Stack>
      <PageHeader title="About the portal" description="The purpose of the portal, how it is run and who is responsible for it." />
      <Section aria-labelledby="about-purpose-title">
        <h2 id="about-purpose-title">Purpose</h2>
        <p>The portal gathers the services of the entity in one place, so that a reader can find a service, understand what it requires and complete it without visiting an office.</p>
      </Section>
      <Section aria-labelledby="about-principles-title">
        <h2 id="about-principles-title">Principles</h2>
        <ul>
          <li>Each page states its purpose in its title.</li>
          <li>Every service describes its requirements before it asks for any information.</li>
          <li>The portal is available in Arabic and in English, and each language is shown in its own reading direction.</li>
          <li>Every action can be reached and completed with the keyboard.</li>
        </ul>
      </Section>
      <Section aria-labelledby="about-entity-title">
        <h2 id="about-entity-title">The entity responsible</h2>
        <DescriptionList
          :items="[
            { term: 'Entity', description: 'Example Services Authority' },
            { term: 'Unit', description: 'Portal Management Office' },
            { term: 'Last reviewed', description: 'January 2026' },
          ]"
        />
      </Section>
      <Section aria-labelledby="about-related-title">
        <h2 id="about-related-title">Related pages</h2>
        <ul>
          <li><Link href="/contact">Contact the entity</Link></li>
          <li><Link href="/sitemap">Browse the sitemap</Link></li>
          <li><Link href="/participation">Take part in consultations and share ideas</Link></li>
        </ul>
      </Section>
    </Stack>
  </Container>
</main>
```

```ts live example=page framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="About the portal" description="The purpose of the portal, how it is run and who is responsible for it." />
      <section hwSection aria-labelledby="about-purpose-title">
        <h2 id="about-purpose-title">Purpose</h2>
        <p>The portal gathers the services of the entity in one place, so that a reader can find a service, understand what it requires and complete it without visiting an office.</p>
      </section>
      <section hwSection aria-labelledby="about-principles-title">
        <h2 id="about-principles-title">Principles</h2>
        <ul>
          <li>Each page states its purpose in its title.</li>
          <li>Every service describes its requirements before it asks for any information.</li>
          <li>The portal is available in Arabic and in English, and each language is shown in its own reading direction.</li>
          <li>Every action can be reached and completed with the keyboard.</li>
        </ul>
      </section>
      <section hwSection aria-labelledby="about-entity-title">
        <h2 id="about-entity-title">The entity responsible</h2>
        <hw-description-list
          [items]="[
            { term: 'Entity', description: 'Example Services Authority' },
            { term: 'Unit', description: 'Portal Management Office' },
            { term: 'Last reviewed', description: 'January 2026' },
          ]"
        />
      </section>
      <section hwSection aria-labelledby="about-related-title">
        <h2 id="about-related-title">Related pages</h2>
        <ul>
          <li><a hwLink href="/contact">Contact the entity</a></li>
          <li><a hwLink href="/sitemap">Browse the sitemap</a></li>
          <li><a hwLink href="/participation">Take part in consultations and share ideas</a></li>
        </ul>
      </section>
    </hw-stack>
  </hw-container>
</main>`
```

## Composition

- [PageHeader](../components/page-header.md) names the page with the `h1` and states what the page holds.
- [Section](../components/section.md) groups each topic of the page and is named by the `h2` that its `aria-labelledby` attribute points to.
- [DescriptionList](../components/description-list.md) states the facts of the entity as terms and descriptions.
- [Link](../components/link.md) leads to a related page, and its text names the destination.
- [Container](../components/container.md) limits the width of the page content.
- [Stack](../components/stack.md) places the page header and the sections in one column.

Version 0.3.0 has no component for a list of principles or for the purpose statement. The template writes them with the native elements `p`, `ul` and `li`. The page has one state, shown at rest: it holds no control whose use changes the page.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the template; the evidence of each component is on its own page.

### Sources

- The [reference notes](../dga-reference.md) list the About The Entity template among the supplied Platforms Code files, and record that Hawiyah is an independent implementation of those files. The notes do not record the content of that template or a match of this template with it.
- The [source inventory](../dga-source-inventory.md) records the file of the About The Entity template, its size, its hash and its export date, and the files of the templates of the contact page and the sitemap that the related links lead to.
- The [participation notes](../dga-participation.md) list the topics of the participation page and record that the application supplies the destinations of its actions.
