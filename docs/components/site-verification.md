# SiteVerification

SiteVerification is a disclosure at the top of a site that helps the reader check it: it states the domain and the secure connection and, where the application gives one, links to the registration of the site. The component has no wording of its own and verifies nothing; the application owns every text, every value and the link.

## Example

The summary line holds the name of the disclosure and a second text that says what the panel is for. The panel holds two statements, each under a heading: the domain that the reader compares with the address in the browser, and the secure connection.

The example starts open so that the panel is visible: with `defaultOpen` in React and Vue, and with `open` in Angular and in the markup. Without it the panel is closed at first.

Place the component above the header of the site, for example above [PortalHeader](./portal-header.md). The class `hw-portal-masthead` joins the two, as described under [JavaScript](#javascript).

SiteVerification is a place for the statements and the artwork of a digital stamp, not the stamp itself. The texts and the domain of the examples are placeholders; the application supplies its own and is responsible for what they state.

```html live example=basic
<aside class="hw-site-verification" aria-label="Site information">
  <details open>
    <summary><span>Site information</span><span class="hw-verification-toggle">How to check this site<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="link-04" aria-hidden="true"></span><div><h2>Domain name: <bdi>portal.example.test</bdi></h2><p>Check that the address in the browser matches this domain before you enter personal information.</p></div></section>
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>Secure connection over HTTPS</h2><p>Check that the address starts with https before you share information.</p></div></section>
      </div>
    </div>
  </details>
</aside>
```

```tsx live example=basic
<SiteVerification
  label="Site information"
  detailsLabel="How to check this site"
  domain="portal.example.test"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
  defaultOpen
/>
```

```vue live example=basic
<SiteVerification
  label="Site information"
  details-label="How to check this site"
  domain="portal.example.test"
  domain-label="Domain name:"
  domain-description="Check that the address in the browser matches this domain before you enter personal information."
  https-label="Secure connection over HTTPS"
  https-description="Check that the address starts with https before you share information."
  default-open
/>
```

```ts live example=basic framework=angular
template: `<hw-site-verification
  label="Site information"
  detailsLabel="How to check this site"
  domain="portal.example.test"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
  open
/>`
```

## Variants and states

### Collapsed without a domain

The panel is closed until the reader opens it. Without `domain` it leaves out the statement about the domain and holds the one about the secure connection alone. `domainLabel` and `domainDescription` are required in this case too.

```html live example=collapsed
<aside class="hw-site-verification" aria-label="Site information">
  <details>
    <summary><span>Site information</span><span class="hw-verification-toggle">How to check this site<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>Secure connection over HTTPS</h2><p>Check that the address starts with https before you share information.</p></div></section>
      </div>
    </div>
  </details>
</aside>
```

```tsx live example=collapsed
<SiteVerification
  label="Site information"
  detailsLabel="How to check this site"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
/>
```

```vue live example=collapsed
<SiteVerification
  label="Site information"
  details-label="How to check this site"
  domain-label="Domain name:"
  domain-description="Check that the address in the browser matches this domain before you enter personal information."
  https-label="Secure connection over HTTPS"
  https-description="Check that the address starts with https before you share information."
/>
```

```ts live example=collapsed framework=angular
template: `<hw-site-verification
  label="Site information"
  detailsLabel="How to check this site"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
/>`
```

### Registration link

`registrationHref` adds a link at the end of the panel, for example to the record of the site in a register. `registrationLabel` is its text, and `registrationNumber` follows the text. The link opens a new window unless `registrationExternal` is off. `externalLabel` tells assistive technology about the new window and is not visible.

```html live example=registration
<aside class="hw-site-verification" aria-label="Site information">
  <details open>
    <summary><span>Site information</span><span class="hw-verification-toggle">How to check this site<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="link-04" aria-hidden="true"></span><div><h2>Domain name: <bdi>portal.example.test</bdi></h2><p>Check that the address in the browser matches this domain before you enter personal information.</p></div></section>
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>Secure connection over HTTPS</h2><p>Check that the address starts with https before you share information.</p></div></section>
      </div>
      <p class="hw-verification-registration"><a href="https://register.example.test/sites/20410007" target="_blank" rel="noopener noreferrer">Record of this site in the register: <bdi>20410007</bdi><span class="hw-sr-only"> (opens in a new window)</span></a></p>
    </div>
  </details>
</aside>
```

```tsx live example=registration
<SiteVerification
  label="Site information"
  detailsLabel="How to check this site"
  domain="portal.example.test"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
  registrationHref="https://register.example.test/sites/20410007"
  registrationLabel="Record of this site in the register:"
  registrationNumber="20410007"
  externalLabel="(opens in a new window)"
  defaultOpen
/>
```

```vue live example=registration
<SiteVerification
  label="Site information"
  details-label="How to check this site"
  domain="portal.example.test"
  domain-label="Domain name:"
  domain-description="Check that the address in the browser matches this domain before you enter personal information."
  https-label="Secure connection over HTTPS"
  https-description="Check that the address starts with https before you share information."
  registration-href="https://register.example.test/sites/20410007"
  registration-label="Record of this site in the register:"
  registration-number="20410007"
  external-label="(opens in a new window)"
  default-open
/>
```

```ts live example=registration framework=angular
template: `<hw-site-verification
  label="Site information"
  detailsLabel="How to check this site"
  domain="portal.example.test"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
  registrationHref="https://register.example.test/sites/20410007"
  registrationLabel="Record of this site in the register:"
  registrationNumber="20410007"
  externalLabel="(opens in a new window)"
  open
/>`
```

### Links beside the disclosure

Up to two secondary links or buttons can stand beside the disclosure, such as links to accessibility tools or a button that shares the page. They stay visible while the panel is closed. The component does not count them: keep to two, and place further links in the header or the footer of the site.

```html live example=actions
<aside class="hw-site-verification" aria-label="Site information">
  <details>
    <summary><span>Site information</span><span class="hw-verification-toggle">How to check this site<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>Secure connection over HTTPS</h2><p>Check that the address starts with https before you share information.</p></div></section>
      </div>
    </div>
  </details>
  <div class="hw-verification-actions">
    <a class="hw-link" href="/accessibility">Accessibility tools</a>
    <a class="hw-link" href="/sign-language">Sign language</a>
  </div>
</aside>
```

```tsx live example=actions
<SiteVerification
  label="Site information"
  detailsLabel="How to check this site"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
  actions={
    <>
      <Link href="/accessibility">Accessibility tools</Link>
      <Link href="/sign-language">Sign language</Link>
    </>
  }
/>
```

```vue live example=actions
<SiteVerification
  label="Site information"
  details-label="How to check this site"
  domain-label="Domain name:"
  domain-description="Check that the address in the browser matches this domain before you enter personal information."
  https-label="Secure connection over HTTPS"
  https-description="Check that the address starts with https before you share information."
>
  <template #actions>
    <Link href="/accessibility">Accessibility tools</Link>
    <Link href="/sign-language">Sign language</Link>
  </template>
</SiteVerification>
```

```ts live example=actions framework=angular
template: `<hw-site-verification
  label="Site information"
  detailsLabel="How to check this site"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
>
  <a hwLink hwVerificationActions href="/accessibility">Accessibility tools</a>
  <a hwLink hwVerificationActions href="/sign-language">Sign language</a>
</hw-site-verification>`
```

### Mark

A mark before the label sets the disclosure apart from the rest of the page. It stands in a square of 20px, which an [Icon](./icon.md) of the medium `size` fills, as in the example; the stylesheet fits an `img` or an `svg` of the application into it. The component brings no stamp, flag or logo of its own; artwork of this kind comes from the application.

The icon here only repeats what the label says, so assistive technology skips it. An `img` that does the same takes an empty text alternative. Artwork that says more than the label needs a text alternative that says it.

```html live example=mark
<aside class="hw-site-verification" aria-label="Site information">
  <details>
    <summary><span class="hw-verification-mark"><span class="hw-icon" data-icon="information-circle" data-size="md" aria-hidden="true"></span></span><span>Site information</span><span class="hw-verification-toggle">How to check this site<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>Secure connection over HTTPS</h2><p>Check that the address starts with https before you share information.</p></div></section>
      </div>
    </div>
  </details>
</aside>
```

```tsx live example=mark
<SiteVerification
  label="Site information"
  detailsLabel="How to check this site"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
  mark={<Icon name="information-circle" size="md" />}
/>
```

```vue live example=mark
<SiteVerification
  label="Site information"
  details-label="How to check this site"
  domain-label="Domain name:"
  domain-description="Check that the address in the browser matches this domain before you enter personal information."
  https-label="Secure connection over HTTPS"
  https-description="Check that the address starts with https before you share information."
>
  <template #mark><Icon name="information-circle" size="md" /></template>
</SiteVerification>
```

```ts live example=mark framework=angular
template: `<hw-site-verification
  label="Site information"
  detailsLabel="How to check this site"
  domainLabel="Domain name:"
  domainDescription="Check that the address in the browser matches this domain before you enter personal information."
  httpsLabel="Secure connection over HTTPS"
  httpsDescription="Check that the address starts with https before you share information."
>
  <hw-icon hwVerificationMark name="information-circle" size="md" />
</hw-site-verification>`
```

## API

### JavaScript

Table: Attributes of the hw-site-verification and hw-portal-masthead elements

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `class` | `'hw-site-verification'` | `true` | — |
| `data-variant` | `'sticky'` | `false` | — |

SiteVerification has no JavaScript controller. The native `details` element opens and closes the panel without a script, and its toggle event reports the change. The markup is the API.

Write an `aside` with the class `hw-site-verification` and an `aria-label`, and in it the `details`, whose attribute `open` is the open state. The `summary` holds, in this order, an optional `span` with the class `hw-verification-mark` for the mark, a `span` with the label, and a `span` with the class `hw-verification-toggle` that holds the second text and the packaged arrow.

The panel is a `div` with the class `hw-verification-content`. In it a `div` with the class `hw-verification-checks` holds one `section` for each statement, with an icon and a `div` for the heading and its paragraph. Write the domain in a `bdi` element. A `p` with the class `hw-verification-registration` holds the link to the registration, and the number in it stands in a `bdi` element too. For a link that opens a new window, set the target attribute to _blank and the rel attribute to noopener and noreferrer, and say so at the end of its text in a `span` with the class `hw-sr-only`.

A `div` with the class `hw-verification-actions` after the `details` holds the links beside the disclosure.

To join the disclosure with a [PortalHeader](./portal-header.md), write a `div` with the class `hw-portal-masthead` around both. React, Vue and Angular have no component for this element, so write it there too. Both parts then have the same space at their sides. With `data-variant="sticky"` the `div` stays at the top of the window as long as its parent element is in view, so place it in the element that also holds the content of the page.

### React

Table: Props of SiteVerification

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | `true` | — |
| `detailsLabel` | `string` | `true` | — |
| `domain` | `string` | `false` | — |
| `domainLabel` | `string` | `true` | — |
| `domainDescription` | `string` | `true` | — |
| `httpsLabel` | `string` | `true` | — |
| `httpsDescription` | `string` | `true` | — |
| `registrationHref` | `string` | `false` | — |
| `registrationLabel` | `string` | `false` | — |
| `registrationNumber` | `string` | `false` | — |
| `registrationExternal` | `boolean` | `false` | `true` |
| `externalLabel` | `string` | `false` | — |
| `open` | `boolean` | `false` | — |
| `defaultOpen` | `boolean` | `false` | `false` |
| `onOpenChange` | `(open: boolean) => void` | `false` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | — |
| `mark` | `ReactNode` | `false` | — |
| `actions` | `ReactNode` | `false` | — |

The heading of the first statement is `domainLabel` followed by `domain`, and its paragraph is `domainDescription`. `httpsLabel` and `httpsDescription` are the second statement, which is always rendered. `headingLevel` is the level of both headings, 2 unless it is set.

The type asks for `registrationLabel` with `registrationHref`. `externalLabel` is needed while the link opens a new window. Give it here, or once for all components with `HawiyahProvider`. Where neither gives it, the console reports it in development. With `registrationExternal` set to `false` the link stays in the same window and needs no `externalLabel`.

`defaultOpen` is the first state of a panel that keeps its state itself. `open` with `onOpenChange` gives the state to the application. `onOpenChange` receives the state that the reader asks for, also when the browser opens the panel because a search in the page found a text in it. The panel shows `open` again when the application does not follow.

`mark` stands before the label and `actions` beside the disclosure. The children follow at the end of the panel, after the link to the registration. The other attributes of an `aside` reach the element, and an `aria-label` takes the place of `label` as its name.

### Vue

Table: Props, events and slots of SiteVerification

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `label` | prop | `string` | `true` | — |
| `detailsLabel` | prop | `string` | `true` | — |
| `domain` | prop | `string` | `false` | — |
| `domainLabel` | prop | `string` | `true` | — |
| `domainDescription` | prop | `string` | `true` | — |
| `httpsLabel` | prop | `string` | `true` | — |
| `httpsDescription` | prop | `string` | `true` | — |
| `registrationHref` | prop | `string` | `false` | — |
| `registrationLabel` | prop | `string` | `false` | — |
| `registrationNumber` | prop | `string` | `false` | — |
| `registrationExternal` | prop | `boolean` | `false` | `true` |
| `externalLabel` | prop | `string` | `false` | — |
| `open` | prop | `boolean` | `false` | — |
| `defaultOpen` | prop | `boolean` | `false` | `false` |
| `update:open` | event | `(open: boolean) => void` | `false` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `mark` | slot | — | `false` | — |
| `actions` | slot | — | `false` | — |
| `default` | slot | — | `false` | — |

The heading of the first statement is `domainLabel` followed by `domain`, and its paragraph is `domainDescription`. `httpsLabel` and `httpsDescription` are the second statement, which is always rendered. `headingLevel` is the level of both headings.

`registrationLabel` is needed with `registrationHref`, and `externalLabel` while the link opens a new window. Give `externalLabel` here, or once for all components with `createHawiyah` or `HawiyahProvider`. The type asks for neither; the console reports a missing one in development. With `registrationExternal` set to `false` the link stays in the same window and needs no `externalLabel`.

`defaultOpen` is the first state of a panel that keeps its state itself. `v-model` with the argument `open` gives the state to the application. `update:open` carries the state that the reader asks for, also when the browser opens the panel because a search in the page found a text in it. The panel shows `open` again when the application does not follow.

The `mark` slot stands before the label, the `actions` slot beside the disclosure, and the default slot at the end of the panel, after the link to the registration. Attributes that are not props reach the `aside`, and an `aria-label` takes the place of `label` as its name.

### Angular

Table: Inputs, outputs and content of hw-site-verification

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `label` | input | `string` | `true` | — |
| `detailsLabel` | input | `string` | `true` | — |
| `domain` | input | `string` | `false` | `''` |
| `domainLabel` | input | `string` | `true` | — |
| `domainDescription` | input | `string` | `true` | — |
| `httpsLabel` | input | `string` | `true` | — |
| `httpsDescription` | input | `string` | `true` | — |
| `registrationHref` | input | `string` | `false` | `''` |
| `registrationLabel` | input | `string` | `false` | `''` |
| `registrationNumber` | input | `string` | `false` | `''` |
| `registrationExternal` | input | `boolean` | `false` | `true` |
| `externalLabel` | input | `string` | `false` | `''` |
| `open` | input | `boolean` | `false` | `false` |
| `openChange` | output | `boolean` | `false` | — |
| `headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `[hwVerificationMark]` | content | — | `false` | — |
| `[hwVerificationActions]` | content | — | `false` | — |
| `*` | content | — | `false` | — |

`HwSiteVerificationComponent` applies to `hw-site-verification` and renders the `aside` inside it. The heading of the first statement is `domainLabel` followed by `domain`, and its paragraph is `domainDescription`. `httpsLabel` and `httpsDescription` are the second statement, which is always rendered. `headingLevel` is the level of both headings.

`registrationLabel` is needed with `registrationHref`, and `externalLabel` while the link opens a new window. Give `externalLabel` here, or once for all components with `provideHawiyah`. The compiler asks for neither; the console reports a missing one in development. With `registrationExternal` set to `false` the link stays in the same window and needs no `externalLabel`.

`[(open)]` binds the state of the panel, and a value written once, such as the attribute `open`, is the first state. `openChange` reports a change by the reader, also when the browser opens the panel because a search in the page found a text in it. It does not report a change that the application makes.

Content marked `hwVerificationMark` stands before the label. Content marked `hwVerificationActions` stands beside the disclosure; mark each link there, as in the example above. Other content follows at the end of the panel, after the link to the registration. The regions of the mark and of the links beside the disclosure are always rendered, and the stylesheet hides them while they are empty.

The name of the `aside` is always `label`. An `aria-label` on `hw-site-verification` stays on that element and does not reach the `aside`.

## Accessibility

SiteVerification is an `aside`, a landmark whose name is `label`, around a native `details` with a `summary`. The browser tells assistive technology whether the panel is open, opens and closes it with <kbd>Enter</kbd> and <kbd>Space</kbd> on the `summary`, and leaves the links of a closed panel out of the tab order.

- The name of the `summary` is `label` followed by `detailsLabel`. Both stay the same when the panel opens, so let `detailsLabel` say what the panel is for, not "Show" or "Hide".
- The arrow is hidden from assistive technology. It turns when the panel opens, and at once when the reader asks for reduced motion.
- The headings of the statements are at level 2 unless `headingLevel` sets another level. Level 2 suits the place above the header of the site, where no heading of the page stands before them. Inside the content of a page, choose the level below the heading that stands above the component.
- The links beside the disclosure follow it in the tab order. Above the header, the `summary` and these links come before the skip link of the header.
- The text of `externalLabel` ends the name of the link to the registration. The page shows no sign of the new window beside the link.
- The `summary` is at least 2.75rem high. The `summary` and the links show an outline with keyboard focus.
- With `data-variant="sticky"` the disclosure and the header cover the content that scrolls under them, and an open panel covers more of it. Check on a small screen that an element that takes focus stays in view.
- The component states only what the application writes. It does not check the domain, the connection or the registration, so write only what holds for the site.

## RTL and localisation

SiteVerification has no built-in text. The application writes every text in the language of the page, and the component takes no locale. The component follows the direction of the page: the mark, the label and the second text start at the reading start, and the links beside the disclosure stand at the reading end.

- `domain` and `registrationNumber` are values, not translated text. The component writes them from left to right in a `bdi` element, so they keep their order inside an Arabic heading or link.
- `domainLabel` stands before the domain and `registrationLabel` before the number, separated by a space. Write a colon or another sign into the text where the language needs it.
- A long domain wraps inside the panel.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of SiteVerification; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The [site verification notes](../site-verification.md) compare the structure of the supplied script, a disclosure at the top of the page with guidance on the domain and on HTTPS and a link to a registration, with the implementation, and state the confidence of each mapping. The exact styles of the stamp were not among the supplied files, and the live pages could not be read when the notes were written.
- The same notes record that the component has no text of its own, and that the application supplies its labels, domain, registration data and artwork.
- Rows 43 to 46 of the [checklist review](../dga-checklist-review.md) ask for the digital stamp at the top of the page, for a link from the number in it to the record of that number, and for at most two secondary elements beside it, such as sharing or accessibility tools. The review assesses these rows as partial: whether the number is valid depends on the site, and visual equivalence with the digital stamp is not established.
- The [foundation reference](../dga-reference.md) records that a stamp at the top of the page takes the place of the one in the footer, and that a sample must not suggest that its site is registered. The domain, the number and the link of the examples on this page are placeholders for this reason.
- SiteVerification is listed among the platform patterns of the component scope in the [coverage notes](../coverage.md).
