# Service rating

The service rating template collects a star rating of a service and an optional comment, and is shown empty, with a validation error and after submission. The application owns every text and decides what it stores.

## Example

Each state below is the page that a reader sees at one moment. The page header names the page and states what the reader can do. The rating is a group of native radio buttons with a visible legend, so the choice has a text name and a keyboard path without script. The comment follows the rating and is optional, so it carries no required marker. The submit action stands at the end of the form. The form has the attribute novalidate, so the application validates the rating and writes the message itself; without it the browser shows its own message. Every text is written by the application in the language of the page, and the values are fictional.

### Empty rating

No star is chosen and the comment is empty. The rating is required and shows one marker after its legend. The page does not explain the marker in a sentence: one field is required, and the optional comment says so in its label. Choosing a star fills every star up to it, and the group holds one value at a time.

```html live example=rest static differences=rating-adapter-markup,rating-angular-radio-names,textarea-adapter-attributes,stack-vue-layout-attributes,page-header-angular-actions-region frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Rate this service</h1><p>Tell us about your experience of the service you used. Your answer helps the service team improve it.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <fieldset class="hw-field hw-rating" data-hw="rating">
        <legend class="hw-label">How was your experience of the service?<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
        <label><input type="radio" name="rest-rating" value="1" aria-label="1 of 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="rest-rating" value="2" aria-label="2 of 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="rest-rating" value="3" aria-label="3 of 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="rest-rating" value="4" aria-label="4 of 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="rest-rating" value="5" aria-label="5 of 5" required><span aria-hidden="true">★</span></label>
      </fieldset>
      <div class="hw-field">
        <label class="hw-label" for="rest-comment" id="rest-comment-label">Comment (optional)</label>
        <textarea class="hw-textarea" id="rest-comment" name="comment" aria-describedby="rest-comment-hint"></textarea>
        <p class="hw-hint" id="rest-comment-hint">Explain your choice. Do not write personal data.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">Send the rating</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=rest
<Stack>
  <PageHeader
    title="Rate this service"
    description="Tell us about your experience of the service you used. Your answer helps the service team improve it."
  />
  <form noValidate>
    <Stack>
      <Rating label="How was your experience of the service?" name="rest-rating" required getRatingLabel={(value, max) => value + ' of ' + max} />
      <Textarea id="rest-comment" label="Comment (optional)" name="comment" hint="Explain your choice. Do not write personal data." />
      <Inline>
        <Button variant="primary" type="submit">Send the rating</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=rest
<Stack>
  <PageHeader title="Rate this service" description="Tell us about your experience of the service you used. Your answer helps the service team improve it." />
  <form novalidate>
    <Stack>
      <Rating label="How was your experience of the service?" name="rest-rating" required :get-rating-label="(value, max) => value + ' of ' + max" />
      <Textarea id="rest-comment" label="Comment (optional)" name="comment" hint="Explain your choice. Do not write personal data." />
      <Inline>
        <Button variant="primary" type="submit">Send the rating</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=rest framework=angular
template: `<hw-stack>
  <hw-page-header title="Rate this service" description="Tell us about your experience of the service you used. Your answer helps the service team improve it." />
  <form novalidate>
    <hw-stack>
      <hw-rating label="How was your experience of the service?" name="rest-rating" [required]="true" [getRatingLabel]="(value, max) => value + ' of ' + max" />
      <hw-textarea controlId="rest-comment" label="Comment (optional)" name="comment" hint="Explain your choice. Do not write personal data." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">Send the rating</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### Validation error

The reader sent the form without a star. The application shows the message after the stars, and the group is marked with `aria-invalid="true"` and described by the message. The message states what to do. After the failed submission the application moves focus to the rating group, to its first radio button, because with the attribute novalidate the browser leaves focus on the submit button. The markup is static: it holds no script and does not validate.

```html live example=errors static differences=rating-adapter-markup,rating-angular-radio-names,rating-react-error-height,textarea-adapter-attributes,stack-vue-layout-attributes,page-header-angular-actions-region frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Rate this service</h1><p>Tell us about your experience of the service you used. Your answer helps the service team improve it.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <fieldset class="hw-field hw-rating" data-hw="rating" aria-describedby="errors-rating-error" aria-invalid="true">
        <legend class="hw-label">How was your experience of the service?<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
        <label><input type="radio" name="errors-rating" value="1" aria-label="1 of 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="errors-rating" value="2" aria-label="2 of 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="errors-rating" value="3" aria-label="3 of 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="errors-rating" value="4" aria-label="4 of 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="errors-rating" value="5" aria-label="5 of 5" required><span aria-hidden="true">★</span></label>
        <p class="hw-error" id="errors-rating-error">Choose a rating from 1 to 5 before you send the form.</p>
      </fieldset>
      <div class="hw-field">
        <label class="hw-label" for="errors-comment" id="errors-comment-label">Comment (optional)</label>
        <textarea class="hw-textarea" id="errors-comment" name="comment" aria-describedby="errors-comment-hint"></textarea>
        <p class="hw-hint" id="errors-comment-hint">Explain your choice. Do not write personal data.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">Send the rating</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=errors
<Stack>
  <PageHeader
    title="Rate this service"
    description="Tell us about your experience of the service you used. Your answer helps the service team improve it."
  />
  <form noValidate>
    <Stack>
      <Rating label="How was your experience of the service?" name="errors-rating" required getRatingLabel={(value, max) => value + ' of ' + max} error="Choose a rating from 1 to 5 before you send the form." />
      <Textarea id="errors-comment" label="Comment (optional)" name="comment" hint="Explain your choice. Do not write personal data." />
      <Inline>
        <Button variant="primary" type="submit">Send the rating</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=errors
<Stack>
  <PageHeader title="Rate this service" description="Tell us about your experience of the service you used. Your answer helps the service team improve it." />
  <form novalidate>
    <Stack>
      <Rating label="How was your experience of the service?" name="errors-rating" required :get-rating-label="(value, max) => value + ' of ' + max" error="Choose a rating from 1 to 5 before you send the form." />
      <Textarea id="errors-comment" label="Comment (optional)" name="comment" hint="Explain your choice. Do not write personal data." />
      <Inline>
        <Button variant="primary" type="submit">Send the rating</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=errors framework=angular
template: `<hw-stack>
  <hw-page-header title="Rate this service" description="Tell us about your experience of the service you used. Your answer helps the service team improve it." />
  <form novalidate>
    <hw-stack>
      <hw-rating label="How was your experience of the service?" name="errors-rating" [required]="true" [getRatingLabel]="(value, max) => value + ' of ' + max" error="Choose a rating from 1 to 5 before you send the form." />
      <hw-textarea controlId="errors-comment" label="Comment (optional)" name="comment" hint="Explain your choice. Do not write personal data." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">Send the rating</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### Confirmation after submission

The application has stored the rating and replaces the form with a confirmation. The confirmation is a success Alert with a title and one sentence, and the application states what happens next. The success tone has the status role by default. A status region that appears together with its content is not reliably announced, so an application that shows the confirmation after a submission without a page load also moves focus to it: it gives the element that receives focus the `tabindex` attribute with the value -1, because neither the Alert nor the heading of the page is focusable.

```html live example=thanks static differences=stack-vue-layout-attributes,page-header-angular-actions-region frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Rate this service</h1></div>
    </div>
  </header>
  <div class="hw-alert" data-tone="success" role="status">
    <div class="hw-alert-content"><strong>Thank you for your rating.</strong><p>The service team reads each rating and comment when it reviews the service.</p></div>
  </div>
  <a class="hw-link" href="/services/example">Return to the service</a>
</div>
```

```tsx live example=thanks
<Stack>
  <PageHeader title="Rate this service" />
  <Alert tone="success" title="Thank you for your rating.">
    <p>The service team reads each rating and comment when it reviews the service.</p>
  </Alert>
  <Link href="/services/example">Return to the service</Link>
</Stack>
```

```vue live example=thanks
<Stack>
  <PageHeader title="Rate this service" />
  <Alert tone="success" title="Thank you for your rating.">
    <p>The service team reads each rating and comment when it reviews the service.</p>
  </Alert>
  <Link href="/services/example">Return to the service</Link>
</Stack>
```

```ts live example=thanks framework=angular
template: `<hw-stack>
  <hw-page-header title="Rate this service" />
  <hw-alert tone="success" title="Thank you for your rating.">
    <p>The service team reads each rating and comment when it reviews the service.</p>
  </hw-alert>
  <a hwLink href="/services/example">Return to the service</a>
</hw-stack>`
```

## Composition

- [PageHeader](../components/page-header.md) names the page and states what the reader can do. The title is the `h1` of the page.
- [Stack](../components/stack.md) keeps the fields, the actions and the confirmation in one column with one space between them. The `form` element stands between two stacks: the outer one holds the header and the form, the inner one holds the fields and the action.
- [Rating](../components/rating.md) collects the whole number of stars. The application writes the legend and the accessible name of each star, which [Rating](../components/rating.md) takes from `getRatingLabel`, and the message of the second state, which it takes from `error`.
- [Textarea](../components/textarea.md) collects the optional comment. Its hint tells the reader what to write and what to leave out.
- [Inline](../components/inline.md) holds the submit action of the form in a row.
- [Button](../components/button.md) is the primary submit action of the form. The application gives it its effect.
- [Link](../components/link.md) leads from the confirmation back to the service, because moving to another page is a link and not a button.
- [Alert](../components/alert.md) carries the confirmation after submitting, in the success tone, with a title and one sentence.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the template; the evidence of each component is on its own page.

### Sources

- The [rating notes](../nic-rating.md) map the star size, the gap and the colours of the supplied Platforms Code style sheet to Rating, and state that selection steps, server aggregation and submission are not established by the supplied files, so Rating keeps a native radio group and the application owns the submission.
- The [input validation notes](../input-validation-colors.md) describe the field underline of input, textarea and select and state that the application supplies an explicit error after it has validated. The notes do not cover Rating; the second state applies only that rule.
- The [coverage notes](../coverage.md) list Rating among the additional controls and map the checked state of a radio to Rating, and the submit control to a Button with the submit type. The notes do not record a match of this template with a template of the supplied Platforms Code files. The [reference record](../dga-reference.md) lists a Rating Section template among the supplied files, and the guide records no comparison of this page with it.
