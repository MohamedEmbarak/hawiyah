# Content policy

A content security policy is a response header with which a site tells the browser what a page may load and run. This guide gives the smallest policy under which every component works, and names each value that the packages write into a page.

## The header

The header below is enough when the stylesheet, the script, the icons and the fonts come from the site of the page. It needs no nonce and no hash, because the packages create no script and no style element, run no code from text and load no address that holds data.

```text title="Response header"
Content-Security-Policy: default-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'
```

Table: What each directive is for

| Directive | What it covers |
| --- | --- |
| default-src with the value 'self' | Scripts, icons and fonts. The icons are images that the stylesheet uses as masks, so img-src applies to them, and font-src applies to the fonts. Both take this value when the header does not name them. |
| style-src with the value 'self' | The stylesheet as a file. A `style` element in the page stays refused. |
| style-src-attr with the value 'unsafe-inline' | The custom properties that a server writes into `style` attributes, which a later section lists. The value reaches attributes only. |

The application adds what its own parts need, such as the address of a service in connect-src. The directives base-uri, form-action and frame-ancestors do not take the value of default-src. No component needs them, so the application sets them as strictly as its pages allow.

The header describes the built application. The development servers of the frameworks add scripts and `style` elements of their own, so they run without it. A framework that renders on the server can also write scripts of its own into the page, for example to hand over the state of the page. The documentation of that framework says which nonce or hash it needs; the components add nothing to it.

## Files from another host

When the files come from another host, the policy of the page names that host.

```text title="Response header of the page"
Content-Security-Policy: default-src 'self' https://static.example.sa; style-src 'self' https://static.example.sa; style-src-attr 'unsafe-inline'
```

By their specifications, a font and an image that is used as a mask are loaded from another host only with the permission of that host. The answers with the files therefore name the address of the site.

```text title="Response header of the files"
Access-Control-Allow-Origin: https://www.example.sa
```

## What the components write

A component hands its stylesheet a number or a size through a CSS custom property. On the server that is a `style` attribute, and it holds custom properties only, never a property of CSS itself. In the browser the packages set every value through the style object of the element, which a content security policy does not restrict. A `style` that the application passes to a component is written as it is.

Table: Components with a style attribute in the markup of the server

| Component | Custom properties |
| --- | --- |
| The layout components, such as [Grid](../components/grid.md), [Stack](../components/stack.md) and [Container](../components/container.md), and the [App shell](../components/app-shell.md) and the [Page header](../components/page-header.md) | `--hw-layout-align`, `--hw-layout-columns`, `--hw-layout-gap`, `--hw-layout-justify`, `--hw-layout-max-width`, `--hw-layout-min-item`, `--hw-layout-padding`, `--hw-layout-ratio`, `--hw-layout-sidebar-width`, `--hw-layout-wrap` |
| [Carousel](../components/carousel.md) | `--hw-carousel-index`, the position of the item that is shown |
| [Rating](../components/rating.md), when it only shows a score | `--hw-rating-fill`, the filled part of each star |
| [Step progress](../components/step-progress.md) | `--hw-step-progress`, the filled part of the ring |
| [Tree view](../components/tree-view.md) | `--hw-tree-depth`, the depth of an item |

The name of a layout value for one breakpoint ends with that breakpoint, as in `--hw-layout-columns-md`.

The variables that the function createThemeVariables of `@hawiyah/tokens` returns are custom properties as well, so the same header allows them in a `style` attribute. [Themes and typography](../guides/theming.md) shows how an application writes them into its stylesheet instead.

## Without style attributes

A site that refuses attributes too leaves style-src-attr out of the header. A page that is made in the browser is then complete. A page that the server has rendered shows all of its text and controls, and the values of the table above are missing until its script has started. The carousel, the ring and the tree set their values again at that moment. In React, Vue and Angular the stars do so as well, and in Angular the layout components. The other values stay missing: React and Vue keep the layout elements of the server as they are, and on a page without a framework the stars and the layout elements are markup without a controller.

The application writes those values into its own stylesheet, on a class that it passes to the component. A class is enough, because the layout properties of the library have no specificity.

```css title="src/requests.css"
.request-cards {
  --hw-layout-columns: 3;
  --hw-layout-gap: var(--hw-space-6);
}
```

```html title="requests.html"
<div class="hw-grid request-cards">…</div>
```

The class sets both properties, so the page has no `style` attribute. A component in React, Vue or Angular receives the class in the same way as every element of that framework.

An older browser that does not know the directive style-src-attr applies style-src to attributes, so it shows a page of the server in the same way, also with the first header.

## Checking a page

A site that has no policy yet can send the same value in a header that only reports. The browser then names what the policy would refuse, and refuses nothing.

```text title="Response header"
Content-Security-Policy-Report-Only: default-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'
```

With either header the document receives an event for each refusal.

```js title="scripts/policy-report.js"
document.addEventListener('securitypolicyviolation', event => {
  console.warn(event.effectiveDirective, event.blockedURI, event.target);
});
```

## Sources

The statements of this guide are checked in a browser on the same page in each way of use, once with the first header and once without style-src-attr. The rule that the packages follow is part of the contract of the repository, and the values of the table are read from the sources of the packages.
