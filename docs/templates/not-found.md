# Page not found

The page not found template tells the reader that an address does not exist and offers the home page, the search and the sitemap as ways to continue. The application supplies every text and every address, and the server answers the request with the HTTP status 404.

## Example

The page has one `main` region and an `h1` that states that the page was not found, so that a reader who arrives by a link, a bookmark or a typed address knows at once what happened. The description under the title gives the likely reasons without blaming the reader, and a second-level heading introduces the three links that lead on. Each link names its destination: the [home page](../templates/home.md) for a reader who wants to start again, the [search](../templates/search.md) for a reader who knows what to look for, and the sitemap for a reader who wants to see how the site is organised. The template shows one state, because the page has no input and no result to wait for. The links are plain links, and the application writes the three addresses and makes them lead to pages that exist.

```html live example=default static differences=container-vue-layout-attributes,stack-vue-layout-attributes frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>Page not found</h1><p>This address does not match a page. It may be mistyped, or the page may have moved or been removed.</p></div>
        </div>
      </header>
      <h2>Where to go next</h2>
      <ul>
        <li><a class="hw-link" href="/">Go to the home page</a></li>
        <li><a class="hw-link" href="/search">Search the services</a></li>
        <li><a class="hw-link" href="/sitemap">View the sitemap</a></li>
      </ul>
    </div>
  </div>
</main>
```

```tsx live example=default
<main>
  <Container>
    <Stack>
      <PageHeader
        title="Page not found"
        description="This address does not match a page. It may be mistyped, or the page may have moved or been removed."
      />
      <h2>Where to go next</h2>
      <ul>
        <li><Link href="/">Go to the home page</Link></li>
        <li><Link href="/search">Search the services</Link></li>
        <li><Link href="/sitemap">View the sitemap</Link></li>
      </ul>
    </Stack>
  </Container>
</main>
```

```vue live example=default
<main>
  <Container>
    <Stack>
      <PageHeader
        title="Page not found"
        description="This address does not match a page. It may be mistyped, or the page may have moved or been removed."
      />
      <h2>Where to go next</h2>
      <ul>
        <li><Link href="/">Go to the home page</Link></li>
        <li><Link href="/search">Search the services</Link></li>
        <li><Link href="/sitemap">View the sitemap</Link></li>
      </ul>
    </Stack>
  </Container>
</main>
```

```ts live example=default framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header
        title="Page not found"
        description="This address does not match a page. It may be mistyped, or the page may have moved or been removed."
      />
      <h2>Where to go next</h2>
      <ul>
        <li><a hwLink href="/">Go to the home page</a></li>
        <li><a hwLink href="/search">Search the services</a></li>
        <li><a hwLink href="/sitemap">View the sitemap</a></li>
      </ul>
    </hw-stack>
  </hw-container>
</main>`
```

## Composition

The template is composed of the components below, each documented on its own page.

- [PageHeader](../components/page-header.md) names the page with the `h1` and holds the explanation.
- [Link](../components/link.md) leads to the home page, the search and the sitemap.
- [Container](../components/container.md) limits the width of the page content.
- [Stack](../components/stack.md) places the blocks of the page in one column.

Version 0.3.0 has no component for an error page. The template writes the second-level heading and the list of links with the native elements `h2`, `ul` and `li`. The packages do not set the status of the response or the title of the document, and they leave focus, announcements and scroll position after a navigation to the application; the application owns each of them.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the template; the evidence of each component is on its own page.

### Sources

- The [reference notes](../dga-reference.md) list the Page Not Found template among the supplied Platforms Code files that were decoded, and the [source inventory](../dga-source-inventory.md) records its file name, size, hash and export date.
- Neither note maps the content of that template to components, so the composition on this page is Hawiyah's own and the notes support no statement about the layout of the supplied template.
