# Cookie preferences

The template of a cookie preferences page: necessary cookies that cannot be switched off and optional categories that the reader switches on or off. It is shown with the choices and with the confirmation after saving.

## Example

The page header names the page and a paragraph states the rule: optional cookies are off until the reader switches them on, and the cookie policy lists what each category sets. Two groups follow, each under a second-level heading: the necessary cookies, then the optional categories. Each category is a switch with a visible label and a description. The actions stand at the end of the form: save the preferences, accept all optional cookies and reject all optional cookies, the last two with the same emphasis. Every text is written by the application in the language of the page; the categories and the policy address are fictional, and the page stores nothing and sets no cookie.

### Choices

The page as the reader first sees it. The necessary cookies are one switch that is on and disabled, and its description says that these cookies cannot be switched off. A disabled switch is dimmed and leaves the tab order. Its hint is a visible paragraph associated with the switch, so a reader who does not reach it with Tab still reads why it cannot be changed; the heading above it introduces the category. Both optional categories are off. Each description says what the category does, in a paragraph after its label that is associated with the switch.

```html live example=choices static differences=switch-adapter-attributes,stack-vue-layout-attributes,inline-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Cookie preferences</h1><p>Choose which cookies this service may set on your device. Necessary cookies are always on.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <p>Optional cookies are off until you switch them on. The <a class="hw-link" href="/cookie-policy">cookie policy</a> lists the cookies of each category.</p>
      <h2>Necessary cookies</h2>
      <div class="hw-field">
        <label class="hw-choice" for="choices-necessary">
          <input class="hw-switch" id="choices-necessary" type="checkbox" role="switch" checked disabled aria-describedby="choices-necessary-hint">Necessary cookies
        </label>
        <p class="hw-hint" id="choices-necessary-hint">Always on. These cookies keep you signed in and remember your cookie choices, and they cannot be switched off.</p>
      </div>
      <h2>Optional cookies</h2>
      <div class="hw-field">
        <label class="hw-choice" for="choices-analytics">
          <input class="hw-switch" id="choices-analytics" name="analytics" type="checkbox" role="switch" aria-describedby="choices-analytics-hint">Analytics cookies
        </label>
        <p class="hw-hint" id="choices-analytics-hint">Count visits and show which pages are used, so that the service can be improved.</p>
      </div>
      <div class="hw-field">
        <label class="hw-choice" for="choices-preferences">
          <input class="hw-switch" id="choices-preferences" name="preferences" type="checkbox" role="switch" aria-describedby="choices-preferences-hint">Preference cookies
        </label>
        <p class="hw-hint" id="choices-preferences-hint">Remember your language and display settings on your next visit.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">Save preferences</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">Accept all optional cookies</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">Reject all optional cookies</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=choices
<Stack>
  <PageHeader
    title="Cookie preferences"
    description="Choose which cookies this service may set on your device. Necessary cookies are always on."
  />
  <form noValidate>
    <Stack>
      <p>Optional cookies are off until you switch them on. The <Link href="/cookie-policy">cookie policy</Link> lists the cookies of each category.</p>
      <h2>Necessary cookies</h2>
      <Switch id="choices-necessary" label="Necessary cookies" defaultChecked disabled hint="Always on. These cookies keep you signed in and remember your cookie choices, and they cannot be switched off." />
      <h2>Optional cookies</h2>
      <Switch id="choices-analytics" label="Analytics cookies" name="analytics" hint="Count visits and show which pages are used, so that the service can be improved." />
      <Switch id="choices-preferences" label="Preference cookies" name="preferences" hint="Remember your language and display settings on your next visit." />
      <Inline>
        <Button variant="primary" type="submit">Save preferences</Button>
        <Button variant="secondary" type="button">Accept all optional cookies</Button>
        <Button variant="secondary" type="button">Reject all optional cookies</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=choices
<Stack>
  <PageHeader title="Cookie preferences" description="Choose which cookies this service may set on your device. Necessary cookies are always on." />
  <form novalidate>
    <Stack>
      <p>Optional cookies are off until you switch them on. The <Link href="/cookie-policy">cookie policy</Link> lists the cookies of each category.</p>
      <h2>Necessary cookies</h2>
      <Switch id="choices-necessary" label="Necessary cookies" :default-value="true" disabled hint="Always on. These cookies keep you signed in and remember your cookie choices, and they cannot be switched off." />
      <h2>Optional cookies</h2>
      <Switch id="choices-analytics" label="Analytics cookies" name="analytics" hint="Count visits and show which pages are used, so that the service can be improved." />
      <Switch id="choices-preferences" label="Preference cookies" name="preferences" hint="Remember your language and display settings on your next visit." />
      <Inline>
        <Button variant="primary" type="submit">Save preferences</Button>
        <Button variant="secondary" type="button">Accept all optional cookies</Button>
        <Button variant="secondary" type="button">Reject all optional cookies</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=choices framework=angular
template: `<hw-stack>
  <hw-page-header title="Cookie preferences" description="Choose which cookies this service may set on your device. Necessary cookies are always on." />
  <form novalidate>
    <hw-stack>
      <p>Optional cookies are off until you switch them on. The <a hwLink href="/cookie-policy">cookie policy</a> lists the cookies of each category.</p>
      <h2>Necessary cookies</h2>
      <hw-switch controlId="choices-necessary" label="Necessary cookies" [value]="true" [disabled]="true" hint="Always on. These cookies keep you signed in and remember your cookie choices, and they cannot be switched off." />
      <h2>Optional cookies</h2>
      <hw-switch controlId="choices-analytics" label="Analytics cookies" name="analytics" hint="Count visits and show which pages are used, so that the service can be improved." />
      <hw-switch controlId="choices-preferences" label="Preference cookies" name="preferences" hint="Remember your language and display settings on your next visit." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">Save preferences</button>
        <button hwButton variant="secondary" type="button">Accept all optional cookies</button>
        <button hwButton variant="secondary" type="button">Reject all optional cookies</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### Confirmation after saving

The application has stored the choices. A success Alert stands at the start of the form and states what was saved, and the switches show the saved values: here the preference cookies are on and the analytics cookies are off. The success tone has the status role by default in the React, Vue and Angular adapters, so those groups do not write it, and the vanilla markup writes it as the adapters render it. An application that confirms after the reader activates Save keeps this region in the page and changes its text, so that assistive technology can announce the change politely, and adds no movement of focus. The form stays on the page, so the reader can change the choices again.

```html live example=saved static differences=switch-adapter-attributes,stack-vue-layout-attributes,inline-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Cookie preferences</h1><p>Choose which cookies this service may set on your device. Necessary cookies are always on.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <div class="hw-alert" data-tone="success" role="status">
        <div class="hw-alert-content"><strong>Your cookie preferences are saved.</strong><p>Preference cookies are on and analytics cookies are off. You can change these choices on this page at any time.</p></div>
      </div>
      <p>Optional cookies are off until you switch them on. The <a class="hw-link" href="/cookie-policy">cookie policy</a> lists the cookies of each category.</p>
      <h2>Necessary cookies</h2>
      <div class="hw-field">
        <label class="hw-choice" for="saved-necessary">
          <input class="hw-switch" id="saved-necessary" type="checkbox" role="switch" checked disabled aria-describedby="saved-necessary-hint">Necessary cookies
        </label>
        <p class="hw-hint" id="saved-necessary-hint">Always on. These cookies keep you signed in and remember your cookie choices, and they cannot be switched off.</p>
      </div>
      <h2>Optional cookies</h2>
      <div class="hw-field">
        <label class="hw-choice" for="saved-analytics">
          <input class="hw-switch" id="saved-analytics" name="analytics" type="checkbox" role="switch" aria-describedby="saved-analytics-hint">Analytics cookies
        </label>
        <p class="hw-hint" id="saved-analytics-hint">Count visits and show which pages are used, so that the service can be improved.</p>
      </div>
      <div class="hw-field">
        <label class="hw-choice" for="saved-preferences">
          <input class="hw-switch" id="saved-preferences" name="preferences" type="checkbox" role="switch" checked aria-describedby="saved-preferences-hint">Preference cookies
        </label>
        <p class="hw-hint" id="saved-preferences-hint">Remember your language and display settings on your next visit.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">Save preferences</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">Accept all optional cookies</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">Reject all optional cookies</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=saved
<Stack>
  <PageHeader
    title="Cookie preferences"
    description="Choose which cookies this service may set on your device. Necessary cookies are always on."
  />
  <form noValidate>
    <Stack>
      <Alert tone="success" title="Your cookie preferences are saved.">
        <p>Preference cookies are on and analytics cookies are off. You can change these choices on this page at any time.</p>
      </Alert>
      <p>Optional cookies are off until you switch them on. The <Link href="/cookie-policy">cookie policy</Link> lists the cookies of each category.</p>
      <h2>Necessary cookies</h2>
      <Switch id="saved-necessary" label="Necessary cookies" defaultChecked disabled hint="Always on. These cookies keep you signed in and remember your cookie choices, and they cannot be switched off." />
      <h2>Optional cookies</h2>
      <Switch id="saved-analytics" label="Analytics cookies" name="analytics" hint="Count visits and show which pages are used, so that the service can be improved." />
      <Switch id="saved-preferences" label="Preference cookies" name="preferences" defaultChecked hint="Remember your language and display settings on your next visit." />
      <Inline>
        <Button variant="primary" type="submit">Save preferences</Button>
        <Button variant="secondary" type="button">Accept all optional cookies</Button>
        <Button variant="secondary" type="button">Reject all optional cookies</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=saved
<Stack>
  <PageHeader title="Cookie preferences" description="Choose which cookies this service may set on your device. Necessary cookies are always on." />
  <form novalidate>
    <Stack>
      <Alert tone="success" title="Your cookie preferences are saved.">
        <p>Preference cookies are on and analytics cookies are off. You can change these choices on this page at any time.</p>
      </Alert>
      <p>Optional cookies are off until you switch them on. The <Link href="/cookie-policy">cookie policy</Link> lists the cookies of each category.</p>
      <h2>Necessary cookies</h2>
      <Switch id="saved-necessary" label="Necessary cookies" :default-value="true" disabled hint="Always on. These cookies keep you signed in and remember your cookie choices, and they cannot be switched off." />
      <h2>Optional cookies</h2>
      <Switch id="saved-analytics" label="Analytics cookies" name="analytics" hint="Count visits and show which pages are used, so that the service can be improved." />
      <Switch id="saved-preferences" label="Preference cookies" name="preferences" :default-value="true" hint="Remember your language and display settings on your next visit." />
      <Inline>
        <Button variant="primary" type="submit">Save preferences</Button>
        <Button variant="secondary" type="button">Accept all optional cookies</Button>
        <Button variant="secondary" type="button">Reject all optional cookies</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=saved framework=angular
template: `<hw-stack>
  <hw-page-header title="Cookie preferences" description="Choose which cookies this service may set on your device. Necessary cookies are always on." />
  <form novalidate>
    <hw-stack>
      <hw-alert tone="success" title="Your cookie preferences are saved.">
        <p>Preference cookies are on and analytics cookies are off. You can change these choices on this page at any time.</p>
      </hw-alert>
      <p>Optional cookies are off until you switch them on. The <a hwLink href="/cookie-policy">cookie policy</a> lists the cookies of each category.</p>
      <h2>Necessary cookies</h2>
      <hw-switch controlId="saved-necessary" label="Necessary cookies" [value]="true" [disabled]="true" hint="Always on. These cookies keep you signed in and remember your cookie choices, and they cannot be switched off." />
      <h2>Optional cookies</h2>
      <hw-switch controlId="saved-analytics" label="Analytics cookies" name="analytics" hint="Count visits and show which pages are used, so that the service can be improved." />
      <hw-switch controlId="saved-preferences" label="Preference cookies" name="preferences" [value]="true" hint="Remember your language and display settings on your next visit." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">Save preferences</button>
        <button hwButton variant="secondary" type="button">Accept all optional cookies</button>
        <button hwButton variant="secondary" type="button">Reject all optional cookies</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

## Composition

- [PageHeader](../components/page-header.md) holds the first-level heading with the name of the page and a description of what the reader can choose on it.
- [Stack](../components/stack.md) keeps the confirmation, the text, the groups, the switches and the actions in one column with one space between them. The `form` element stands between two stacks: the outer one holds the header and the form, the inner one holds the content of the form.
- [Link](../components/link.md) leads from the introduction to the cookie policy, which the application writes and owns.
- [Switch](../components/switch.md) is each category. The switch of the necessary cookies is on and disabled, and its hint states that it cannot be switched off; each optional category is a switch with a hint that describes it. A switch holds the value of one category as a boolean, and the label keeps the same wording whether the switch is on or off.
- [Alert](../components/alert.md) carries the confirmation after saving, in the success tone, with a title and a paragraph that states the saved choices.
- [Inline](../components/inline.md) lays the three actions in one row, which wraps when the row is narrow.
- [Button](../components/button.md) is the primary Save action and the two secondary actions, accept all and reject all optional cookies. The application gives each its effect: Hawiyah 0.3.0 stores nothing and sets no cookie in this template.

[CookieConsent](../components/cookie-consent.md) is the separate region that asks for a choice when the reader first arrives; the application can handle its preferences action by opening this page. Version 0.3.0 has no component for a preferences page, so the groups are second-level headings that the application writes, and the order of the parts is the order of the markup: introduction, necessary cookies, optional categories, actions.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the cookie preferences template; the evidence of each component is on its own page.

### Sources

- The [coverage notes](../coverage.md) list the composed components: Switch and Button under initial controls, Alert under initial presentation, Link under additional content, and Stack, Inline and PageHeader under layout. They also list CookieConsent, the related region of the same consent flow, among the platform patterns of the component scope. They do not record a match of this template with a template of the supplied Platforms Code files.
- The [reference notes](../dga-reference.md) list a Cookies Banner among the supplied Platforms Code files and describe Hawiyah as an independent implementation of that reference.
- The [integration notes](../integrations.md) place consent management with CookieConsent, a settings Drawer and ToggleGroup or Checkbox, and leave script gating, persistence and versioning, preference changes, and the integration with the privacy policy of the application, to the application. This template composes switches in a page and shows no persistence.
- The [checklist review](../dga-checklist-review.md) records privacy and security notices as covered with limits: privacy wording and the notices at the points where data is collected remain the responsibility of the application.
