# Sitemap

The sitemap template lists the pages of a portal in groups by purpose, as nested lists of links under a heading for each group. The application supplies every text and address and keeps the list in step with the routes of the portal.

## Example

The page has one `main` region and an `h1` that names the page. Each group of pages is a [Section](../components/section.md) named by a native `h2` through `aria-labelledby`, so that assistive technology lists the groups as regions and a reader can move from group to group by heading. Under each heading, a native `ul` holds one link for each page. A page with sub-pages is an item whose link is followed by a nested `ul`, so that assistive technology announces the number of items and the level of each list. The groups stand in a grid that has one column on a narrow viewport and two columns from the `md` step of [Grid](../components/grid.md). The addresses and the page names are fictitious.

```html live example=sitemap static differences=container-vue-layout-attributes,stack-vue-layout-attributes,grid-vue-layout-attributes,section-vue-layout-attributes frame width=390
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>Sitemap</h1><p>Find a page by its purpose.</p></div>
        </div>
      </header>
      <div class="hw-grid" style="--hw-layout-columns: 1; --hw-layout-columns-md: 2">
        <section class="hw-section" aria-labelledby="sitemap-services-title">
          <h2 id="sitemap-services-title">Services</h2>
          <ul>
            <li><a class="hw-link" href="/">Home</a></li>
            <li><a class="hw-link" href="/search">Search</a></li>
            <li><a class="hw-link" href="/services">All services</a></li>
            <li>
              <a class="hw-link" href="/services/residence">Residence</a>
              <ul>
                <li><a class="hw-link" href="/services/residence/permit">Residence permit</a></li>
                <li><a class="hw-link" href="/services/residence/renewal">Permit renewal</a></li>
              </ul>
            </li>
            <li>
              <a class="hw-link" href="/services/transport">Transport</a>
              <ul>
                <li><a class="hw-link" href="/services/transport/licence">Driving licence</a></li>
                <li><a class="hw-link" href="/services/transport/registration">Vehicle registration</a></li>
              </ul>
            </li>
          </ul>
        </section>
        <section class="hw-section" aria-labelledby="sitemap-requests-title">
          <h2 id="sitemap-requests-title">Requests and documents</h2>
          <ul>
            <li><a class="hw-link" href="/requests">My requests</a></li>
            <li><a class="hw-link" href="/documents">My documents</a></li>
            <li><a class="hw-link" href="/payments">Payments</a></li>
          </ul>
        </section>
        <section class="hw-section" aria-labelledby="sitemap-help-title">
          <h2 id="sitemap-help-title">Help and support</h2>
          <ul>
            <li><a class="hw-link" href="/help/faq">Frequently asked questions</a></li>
            <li><a class="hw-link" href="/help/contact">Contact us</a></li>
            <li><a class="hw-link" href="/help/feedback">Send feedback</a></li>
          </ul>
        </section>
        <section class="hw-section" aria-labelledby="sitemap-about-title">
          <h2 id="sitemap-about-title">About the portal</h2>
          <ul>
            <li><a class="hw-link" href="/about">About the entity</a></li>
            <li><a class="hw-link" href="/privacy">Privacy policy</a></li>
            <li><a class="hw-link" href="/terms">Terms of use</a></li>
            <li><a class="hw-link" href="/cookies">Cookie preferences</a></li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=sitemap
<main>
  <Container>
    <Stack>
      <PageHeader title="Sitemap" description="Find a page by its purpose." />
      <Grid columns={{ base: 1, md: 2 }}>
        <Section aria-labelledby="sitemap-services-title">
          <h2 id="sitemap-services-title">Services</h2>
          <ul>
            <li><Link href="/">Home</Link></li>
            <li><Link href="/search">Search</Link></li>
            <li><Link href="/services">All services</Link></li>
            <li>
              <Link href="/services/residence">Residence</Link>
              <ul>
                <li><Link href="/services/residence/permit">Residence permit</Link></li>
                <li><Link href="/services/residence/renewal">Permit renewal</Link></li>
              </ul>
            </li>
            <li>
              <Link href="/services/transport">Transport</Link>
              <ul>
                <li><Link href="/services/transport/licence">Driving licence</Link></li>
                <li><Link href="/services/transport/registration">Vehicle registration</Link></li>
              </ul>
            </li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-requests-title">
          <h2 id="sitemap-requests-title">Requests and documents</h2>
          <ul>
            <li><Link href="/requests">My requests</Link></li>
            <li><Link href="/documents">My documents</Link></li>
            <li><Link href="/payments">Payments</Link></li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-help-title">
          <h2 id="sitemap-help-title">Help and support</h2>
          <ul>
            <li><Link href="/help/faq">Frequently asked questions</Link></li>
            <li><Link href="/help/contact">Contact us</Link></li>
            <li><Link href="/help/feedback">Send feedback</Link></li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-about-title">
          <h2 id="sitemap-about-title">About the portal</h2>
          <ul>
            <li><Link href="/about">About the entity</Link></li>
            <li><Link href="/privacy">Privacy policy</Link></li>
            <li><Link href="/terms">Terms of use</Link></li>
            <li><Link href="/cookies">Cookie preferences</Link></li>
          </ul>
        </Section>
      </Grid>
    </Stack>
  </Container>
</main>
```

```vue live example=sitemap
<main>
  <Container>
    <Stack>
      <PageHeader title="Sitemap" description="Find a page by its purpose." />
      <Grid :columns="{ base: 1, md: 2 }">
        <Section aria-labelledby="sitemap-services-title">
          <h2 id="sitemap-services-title">Services</h2>
          <ul>
            <li><Link href="/">Home</Link></li>
            <li><Link href="/search">Search</Link></li>
            <li><Link href="/services">All services</Link></li>
            <li>
              <Link href="/services/residence">Residence</Link>
              <ul>
                <li><Link href="/services/residence/permit">Residence permit</Link></li>
                <li><Link href="/services/residence/renewal">Permit renewal</Link></li>
              </ul>
            </li>
            <li>
              <Link href="/services/transport">Transport</Link>
              <ul>
                <li><Link href="/services/transport/licence">Driving licence</Link></li>
                <li><Link href="/services/transport/registration">Vehicle registration</Link></li>
              </ul>
            </li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-requests-title">
          <h2 id="sitemap-requests-title">Requests and documents</h2>
          <ul>
            <li><Link href="/requests">My requests</Link></li>
            <li><Link href="/documents">My documents</Link></li>
            <li><Link href="/payments">Payments</Link></li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-help-title">
          <h2 id="sitemap-help-title">Help and support</h2>
          <ul>
            <li><Link href="/help/faq">Frequently asked questions</Link></li>
            <li><Link href="/help/contact">Contact us</Link></li>
            <li><Link href="/help/feedback">Send feedback</Link></li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-about-title">
          <h2 id="sitemap-about-title">About the portal</h2>
          <ul>
            <li><Link href="/about">About the entity</Link></li>
            <li><Link href="/privacy">Privacy policy</Link></li>
            <li><Link href="/terms">Terms of use</Link></li>
            <li><Link href="/cookies">Cookie preferences</Link></li>
          </ul>
        </Section>
      </Grid>
    </Stack>
  </Container>
</main>
```

```ts live example=sitemap framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="Sitemap" description="Find a page by its purpose." />
      <hw-grid [columns]="{ base: 1, md: 2 }">
        <section hwSection aria-labelledby="sitemap-services-title">
          <h2 id="sitemap-services-title">Services</h2>
          <ul>
            <li><a hwLink href="/">Home</a></li>
            <li><a hwLink href="/search">Search</a></li>
            <li><a hwLink href="/services">All services</a></li>
            <li>
              <a hwLink href="/services/residence">Residence</a>
              <ul>
                <li><a hwLink href="/services/residence/permit">Residence permit</a></li>
                <li><a hwLink href="/services/residence/renewal">Permit renewal</a></li>
              </ul>
            </li>
            <li>
              <a hwLink href="/services/transport">Transport</a>
              <ul>
                <li><a hwLink href="/services/transport/licence">Driving licence</a></li>
                <li><a hwLink href="/services/transport/registration">Vehicle registration</a></li>
              </ul>
            </li>
          </ul>
        </section>
        <section hwSection aria-labelledby="sitemap-requests-title">
          <h2 id="sitemap-requests-title">Requests and documents</h2>
          <ul>
            <li><a hwLink href="/requests">My requests</a></li>
            <li><a hwLink href="/documents">My documents</a></li>
            <li><a hwLink href="/payments">Payments</a></li>
          </ul>
        </section>
        <section hwSection aria-labelledby="sitemap-help-title">
          <h2 id="sitemap-help-title">Help and support</h2>
          <ul>
            <li><a hwLink href="/help/faq">Frequently asked questions</a></li>
            <li><a hwLink href="/help/contact">Contact us</a></li>
            <li><a hwLink href="/help/feedback">Send feedback</a></li>
          </ul>
        </section>
        <section hwSection aria-labelledby="sitemap-about-title">
          <h2 id="sitemap-about-title">About the portal</h2>
          <ul>
            <li><a hwLink href="/about">About the entity</a></li>
            <li><a hwLink href="/privacy">Privacy policy</a></li>
            <li><a hwLink href="/terms">Terms of use</a></li>
            <li><a hwLink href="/cookies">Cookie preferences</a></li>
          </ul>
        </section>
      </hw-grid>
    </hw-stack>
  </hw-container>
</main>`
```

## Composition

The template is composed of the components below, each documented on its own page.

- [PageHeader](../components/page-header.md) names the page with the `h1` and states its purpose.
- [Section](../components/section.md) holds one group of pages and is named by the heading of the group.
- [Link](../components/link.md) is each page in a list.
- [Grid](../components/grid.md) places the groups in columns.
- [Container](../components/container.md) limits the width of the page content.
- [Stack](../components/stack.md) places the page header and the groups in one column.

Version 0.3.0 has no component for a list of links in which a page is a link followed by a list of its sub-pages. [SecondaryNav](../components/secondary-nav.md) and [SideNavigation](../components/side-navigation.md) render lists of links, but each renders a navigation landmark, and SideNavigation renders a parent with children as a disclosure, not as a link. The template writes the lists with the native elements `ul` and `li`, and it keeps the groups and the sub-pages in the order that the application gives them. The example shows no header, footer or breadcrumb, which the page of the portal takes from [PortalLayout](../components/portal-layout.md) and [Breadcrumb](../components/breadcrumb.md).

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the sitemap template; the evidence of each component is on its own page.

### Sources

- The [reference notes](../dga-reference.md) and the [source inventory](../dga-source-inventory.md) list the Site Map template among the supplied Platforms Code files.
- The [checklist review](../dga-checklist-review.md) records rows 150 to 152 of the supplied checklist: a sitemap supports navigation and the discoverability of content, collects the main structure from the navigation elements (header, footer, breadcrumb), and is comprehensive and up to date. The application owns the list of pages; the template shows how the groups and their links are laid out. The example lists the home page and the search page, which the review records as destinations that remain discoverable.
- The same review records, for the breadcrumb in row 129, that the host hierarchy must match the sitemap and the routes. The [links notes](../nic-links.md) are the evidence that the review cites for that row.
