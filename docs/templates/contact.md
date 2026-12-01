# Contact us

The contact template shows the contact channels of a service and a message form with a name, an email address, a topic, a message and an optional mobile number. It is shown empty, after a submission with errors, and after the message is sent.

## Example

The page header names the page and states what the reader can do on it. Under it, one list states the contact channels, so that a reader who prefers another channel does not have to use the form. The message form follows in one column. A sentence at the start of the form states that an asterisk marks a required field. Each control carries a visible label, the actions stand at the end of the form, and the application writes every text and every message in the language of the page. The channels and the values are fictional.

### Empty form

No field has a message. The name, the email address, the topic and the message are required: each shows one marker after its label and keeps the native `required` attribute. The mobile number is optional and has no marker. The email field has a hint that names the use of the address, the mobile number field has a hint that asks for the country code, and the message field has a hint that states what to write. The form has the attribute novalidate, so the application validates the submission and writes the messages itself; without it the browser shows its own messages.

```html live example=empty static differences=text-field-adapter-attributes,select-adapter-attributes,textarea-adapter-attributes,stack-vue-layout-attributes,inline-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Contact us</h1><p>Use one of the channels below, or send a message with the form. We reply within two working days.</p></div>
    </div>
  </header>
  <h2>Contact channels</h2>
  <dl class="hw-description-list"><div><dt>Telephone</dt><dd>011-000-0000</dd></div><div><dt>Email</dt><dd>support@example.com</dd></div><div><dt>Address</dt><dd>1 Example Street, Example City</dd></div><div><dt>Working hours</dt><dd>Sunday to Thursday, 08:00 to 15:00</dd></div></dl>
  <h2>Send a message</h2>
  <form novalidate>
    <div class="hw-stack">
      <p>Fields marked with an asterisk (*) are required.</p>
      <div class="hw-field">
        <label class="hw-label" for="empty-name" id="empty-name-label">Full name<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="empty-name" name="full-name" autocomplete="name" required>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="empty-email" id="empty-email-label">Email address<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="empty-email" name="email" type="email" autocomplete="email" required aria-describedby="empty-email-hint">
        <p class="hw-hint" id="empty-email-hint">We send the reply to this address.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="empty-mobile" id="empty-mobile-label">Mobile number</label>
        <input class="hw-input" id="empty-mobile" name="mobile" type="tel" autocomplete="tel" aria-describedby="empty-mobile-hint">
        <p class="hw-hint" id="empty-mobile-hint">Start with the country code, for example +966.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="empty-topic" id="empty-topic-label">Topic<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <select class="hw-select" id="empty-topic" name="topic" required>
          <option value="">Select a topic</option>
          <option value="question">A question about a service</option>
          <option value="complaint">A complaint</option>
          <option value="suggestion">A suggestion</option>
          <option value="other">Another subject</option>
        </select>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="empty-message" id="empty-message-label">Message<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <textarea class="hw-textarea" id="empty-message" name="message" required aria-describedby="empty-message-hint"></textarea>
        <p class="hw-hint" id="empty-message-hint">Describe the subject of your message in a few sentences. Do not write identity numbers or passwords.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">Send the message</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">Cancel</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=empty
<Stack>
  <PageHeader
    title="Contact us"
    description="Use one of the channels below, or send a message with the form. We reply within two working days."
  />
  <h2>Contact channels</h2>
  <DescriptionList
    items={[
      { term: 'Telephone', description: '011-000-0000' },
      { term: 'Email', description: 'support@example.com' },
      { term: 'Address', description: '1 Example Street, Example City' },
      { term: 'Working hours', description: 'Sunday to Thursday, 08:00 to 15:00' },
    ]}
  />
  <h2>Send a message</h2>
  <form noValidate>
    <Stack>
      <p>Fields marked with an asterisk (*) are required.</p>
      <TextField id="empty-name" label="Full name" name="full-name" autoComplete="name" required />
      <TextField id="empty-email" label="Email address" name="email" type="email" autoComplete="email" required hint="We send the reply to this address." />
      <TextField id="empty-mobile" label="Mobile number" name="mobile" type="tel" autoComplete="tel" hint="Start with the country code, for example +966." />
      <Select
        id="empty-topic"
        label="Topic"
        name="topic"
        placeholder="Select a topic"
        required
        options={[
          { value: 'question', label: 'A question about a service' },
          { value: 'complaint', label: 'A complaint' },
          { value: 'suggestion', label: 'A suggestion' },
          { value: 'other', label: 'Another subject' },
        ]}
      />
      <Textarea id="empty-message" label="Message" name="message" required hint="Describe the subject of your message in a few sentences. Do not write identity numbers or passwords." />
      <Inline>
        <Button variant="primary" type="submit">Send the message</Button>
        <Button variant="secondary" type="button">Cancel</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=empty
<Stack>
  <PageHeader title="Contact us" description="Use one of the channels below, or send a message with the form. We reply within two working days." />
  <h2>Contact channels</h2>
  <DescriptionList
    :items="[
      { term: 'Telephone', description: '011-000-0000' },
      { term: 'Email', description: 'support@example.com' },
      { term: 'Address', description: '1 Example Street, Example City' },
      { term: 'Working hours', description: 'Sunday to Thursday, 08:00 to 15:00' },
    ]"
  />
  <h2>Send a message</h2>
  <form novalidate>
    <Stack>
      <p>Fields marked with an asterisk (*) are required.</p>
      <TextField id="empty-name" label="Full name" name="full-name" autocomplete="name" required />
      <TextField id="empty-email" label="Email address" name="email" type="email" autocomplete="email" required hint="We send the reply to this address." />
      <TextField id="empty-mobile" label="Mobile number" name="mobile" type="tel" autocomplete="tel" hint="Start with the country code, for example +966." />
      <Select
        id="empty-topic"
        label="Topic"
        name="topic"
        placeholder="Select a topic"
        required
        :options="[
          { value: 'question', label: 'A question about a service' },
          { value: 'complaint', label: 'A complaint' },
          { value: 'suggestion', label: 'A suggestion' },
          { value: 'other', label: 'Another subject' },
        ]"
      />
      <Textarea id="empty-message" label="Message" name="message" required hint="Describe the subject of your message in a few sentences. Do not write identity numbers or passwords." />
      <Inline>
        <Button variant="primary" type="submit">Send the message</Button>
        <Button variant="secondary" type="button">Cancel</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=empty framework=angular
template: `<hw-stack>
  <hw-page-header title="Contact us" description="Use one of the channels below, or send a message with the form. We reply within two working days." />
  <h2>Contact channels</h2>
  <hw-description-list
    [items]="[
      { term: 'Telephone', description: '011-000-0000' },
      { term: 'Email', description: 'support@example.com' },
      { term: 'Address', description: '1 Example Street, Example City' },
      { term: 'Working hours', description: 'Sunday to Thursday, 08:00 to 15:00' },
    ]"
  />
  <h2>Send a message</h2>
  <form novalidate>
    <hw-stack>
      <p>Fields marked with an asterisk (*) are required.</p>
      <hw-text-field controlId="empty-name" label="Full name" name="full-name" autocomplete="name" [required]="true" />
      <hw-text-field controlId="empty-email" label="Email address" name="email" type="email" autocomplete="email" [required]="true" hint="We send the reply to this address." />
      <hw-text-field controlId="empty-mobile" label="Mobile number" name="mobile" type="tel" autocomplete="tel" hint="Start with the country code, for example +966." />
      <hw-select
        controlId="empty-topic"
        label="Topic"
        name="topic"
        placeholder="Select a topic"
        [required]="true"
        [options]="[
          { value: 'question', label: 'A question about a service' },
          { value: 'complaint', label: 'A complaint' },
          { value: 'suggestion', label: 'A suggestion' },
          { value: 'other', label: 'Another subject' },
        ]"
      />
      <hw-textarea controlId="empty-message" label="Message" name="message" [required]="true" hint="Describe the subject of your message in a few sentences. Do not write identity numbers or passwords." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">Send the message</button>
        <button hwButton variant="secondary" type="button">Cancel</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### Form with errors

The application has validated the submission. The error summary is a danger Alert at the start of the form, before the notice of required fields, and lists each problem as a link to its field. Each field with a problem shows its message in a paragraph after the control, marks the control with `aria-invalid="true"` and describes it with the message. The summary has `role="status"` because the markup is rendered with the page and is not a late event; an application that adds the summary after a submission uses the default role of the danger tone, which interrupts the reader, and moves focus to the summary. The Alert is not focusable, so the application gives the summary the `tabindex` attribute with the value -1 before it moves focus. The values that the reader entered stay in the fields. The markup is static: it holds no script and does not validate.

```html live example=errors static differences=text-field-adapter-attributes,select-adapter-attributes,textarea-adapter-attributes,stack-vue-layout-attributes,inline-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Contact us</h1><p>Use one of the channels below, or send a message with the form. We reply within two working days.</p></div>
    </div>
  </header>
  <h2>Contact channels</h2>
  <dl class="hw-description-list"><div><dt>Telephone</dt><dd>011-000-0000</dd></div><div><dt>Email</dt><dd>support@example.com</dd></div><div><dt>Address</dt><dd>1 Example Street, Example City</dd></div><div><dt>Working hours</dt><dd>Sunday to Thursday, 08:00 to 15:00</dd></div></dl>
  <h2>Send a message</h2>
  <form novalidate>
    <div class="hw-stack">
      <div class="hw-alert" data-tone="danger" role="status">
        <div class="hw-alert-content"><strong>The message was not sent.</strong><p>Correct the following and send the message again.</p><ul class="hw-stack">
          <li><a class="hw-link" href="#errors-name">Enter your full name.</a></li>
          <li><a class="hw-link" href="#errors-email">Enter an email address in the form name@example.com.</a></li>
          <li><a class="hw-link" href="#errors-topic">Select a topic.</a></li>
          <li><a class="hw-link" href="#errors-message">Enter your message.</a></li>
        </ul></div>
      </div>
      <p>Fields marked with an asterisk (*) are required.</p>
      <div class="hw-field">
        <label class="hw-label" for="errors-name" id="errors-name-label">Full name<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="errors-name" name="full-name" autocomplete="name" required aria-invalid="true" aria-describedby="errors-name-error">
        <p class="hw-error" id="errors-name-error">Enter your full name.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-email" id="errors-email-label">Email address<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="errors-email" name="email" type="email" autocomplete="email" value="applicant.example.com" required aria-invalid="true" aria-describedby="errors-email-hint errors-email-error">
        <p class="hw-hint" id="errors-email-hint">We send the reply to this address.</p>
        <p class="hw-error" id="errors-email-error">Enter an email address in the form name@example.com.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-mobile" id="errors-mobile-label">Mobile number</label>
        <input class="hw-input" id="errors-mobile" name="mobile" type="tel" autocomplete="tel" value="+966500000000" aria-describedby="errors-mobile-hint">
        <p class="hw-hint" id="errors-mobile-hint">Start with the country code, for example +966.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-topic" id="errors-topic-label">Topic<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <select class="hw-select" id="errors-topic" name="topic" required aria-invalid="true" aria-describedby="errors-topic-error">
          <option value="">Select a topic</option>
          <option value="question">A question about a service</option>
          <option value="complaint">A complaint</option>
          <option value="suggestion">A suggestion</option>
          <option value="other">Another subject</option>
        </select>
        <p class="hw-error" id="errors-topic-error">Select a topic.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-message" id="errors-message-label">Message<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <textarea class="hw-textarea" id="errors-message" name="message" required aria-invalid="true" aria-describedby="errors-message-hint errors-message-error"></textarea>
        <p class="hw-hint" id="errors-message-hint">Describe the subject of your message in a few sentences. Do not write identity numbers or passwords.</p>
        <p class="hw-error" id="errors-message-error">Enter your message.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">Send the message</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">Cancel</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=errors
<Stack>
  <PageHeader
    title="Contact us"
    description="Use one of the channels below, or send a message with the form. We reply within two working days."
  />
  <h2>Contact channels</h2>
  <DescriptionList
    items={[
      { term: 'Telephone', description: '011-000-0000' },
      { term: 'Email', description: 'support@example.com' },
      { term: 'Address', description: '1 Example Street, Example City' },
      { term: 'Working hours', description: 'Sunday to Thursday, 08:00 to 15:00' },
    ]}
  />
  <h2>Send a message</h2>
  <form noValidate>
    <Stack>
      <Alert tone="danger" role="status" title="The message was not sent.">
        <p>Correct the following and send the message again.</p>
        <ul className="hw-stack">
          <li><Link href="#errors-name">Enter your full name.</Link></li>
          <li><Link href="#errors-email">Enter an email address in the form name@example.com.</Link></li>
          <li><Link href="#errors-topic">Select a topic.</Link></li>
          <li><Link href="#errors-message">Enter your message.</Link></li>
        </ul>
      </Alert>
      <p>Fields marked with an asterisk (*) are required.</p>
      <TextField id="errors-name" label="Full name" name="full-name" autoComplete="name" required error="Enter your full name." />
      <TextField id="errors-email" label="Email address" name="email" type="email" autoComplete="email" defaultValue="applicant.example.com" required hint="We send the reply to this address." error="Enter an email address in the form name@example.com." />
      <TextField id="errors-mobile" label="Mobile number" name="mobile" type="tel" autoComplete="tel" defaultValue="+966500000000" hint="Start with the country code, for example +966." />
      <Select
        id="errors-topic"
        label="Topic"
        name="topic"
        placeholder="Select a topic"
        required
        error="Select a topic."
        options={[
          { value: 'question', label: 'A question about a service' },
          { value: 'complaint', label: 'A complaint' },
          { value: 'suggestion', label: 'A suggestion' },
          { value: 'other', label: 'Another subject' },
        ]}
      />
      <Textarea id="errors-message" label="Message" name="message" required hint="Describe the subject of your message in a few sentences. Do not write identity numbers or passwords." error="Enter your message." />
      <Inline>
        <Button variant="primary" type="submit">Send the message</Button>
        <Button variant="secondary" type="button">Cancel</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=errors
<Stack>
  <PageHeader title="Contact us" description="Use one of the channels below, or send a message with the form. We reply within two working days." />
  <h2>Contact channels</h2>
  <DescriptionList
    :items="[
      { term: 'Telephone', description: '011-000-0000' },
      { term: 'Email', description: 'support@example.com' },
      { term: 'Address', description: '1 Example Street, Example City' },
      { term: 'Working hours', description: 'Sunday to Thursday, 08:00 to 15:00' },
    ]"
  />
  <h2>Send a message</h2>
  <form novalidate>
    <Stack>
      <Alert tone="danger" role="status" title="The message was not sent.">
        <p>Correct the following and send the message again.</p>
        <ul class="hw-stack">
          <li><Link href="#errors-name">Enter your full name.</Link></li>
          <li><Link href="#errors-email">Enter an email address in the form name@example.com.</Link></li>
          <li><Link href="#errors-topic">Select a topic.</Link></li>
          <li><Link href="#errors-message">Enter your message.</Link></li>
        </ul>
      </Alert>
      <p>Fields marked with an asterisk (*) are required.</p>
      <TextField id="errors-name" label="Full name" name="full-name" autocomplete="name" required error="Enter your full name." />
      <TextField id="errors-email" label="Email address" name="email" type="email" autocomplete="email" default-value="applicant.example.com" required hint="We send the reply to this address." error="Enter an email address in the form name@example.com." />
      <TextField id="errors-mobile" label="Mobile number" name="mobile" type="tel" autocomplete="tel" default-value="+966500000000" hint="Start with the country code, for example +966." />
      <Select
        id="errors-topic"
        label="Topic"
        name="topic"
        placeholder="Select a topic"
        required
        error="Select a topic."
        :options="[
          { value: 'question', label: 'A question about a service' },
          { value: 'complaint', label: 'A complaint' },
          { value: 'suggestion', label: 'A suggestion' },
          { value: 'other', label: 'Another subject' },
        ]"
      />
      <Textarea id="errors-message" label="Message" name="message" required hint="Describe the subject of your message in a few sentences. Do not write identity numbers or passwords." error="Enter your message." />
      <Inline>
        <Button variant="primary" type="submit">Send the message</Button>
        <Button variant="secondary" type="button">Cancel</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=errors framework=angular
template: `<hw-stack>
  <hw-page-header title="Contact us" description="Use one of the channels below, or send a message with the form. We reply within two working days." />
  <h2>Contact channels</h2>
  <hw-description-list
    [items]="[
      { term: 'Telephone', description: '011-000-0000' },
      { term: 'Email', description: 'support@example.com' },
      { term: 'Address', description: '1 Example Street, Example City' },
      { term: 'Working hours', description: 'Sunday to Thursday, 08:00 to 15:00' },
    ]"
  />
  <h2>Send a message</h2>
  <form novalidate>
    <hw-stack>
      <hw-alert tone="danger" role="status" title="The message was not sent.">
        <p>Correct the following and send the message again.</p>
        <ul class="hw-stack">
          <li><a hwLink href="#errors-name">Enter your full name.</a></li>
          <li><a hwLink href="#errors-email">Enter an email address in the form name@example.com.</a></li>
          <li><a hwLink href="#errors-topic">Select a topic.</a></li>
          <li><a hwLink href="#errors-message">Enter your message.</a></li>
        </ul>
      </hw-alert>
      <p>Fields marked with an asterisk (*) are required.</p>
      <hw-text-field controlId="errors-name" label="Full name" name="full-name" autocomplete="name" [required]="true" error="Enter your full name." />
      <hw-text-field controlId="errors-email" label="Email address" name="email" type="email" autocomplete="email" value="applicant.example.com" [required]="true" hint="We send the reply to this address." error="Enter an email address in the form name@example.com." />
      <hw-text-field controlId="errors-mobile" label="Mobile number" name="mobile" type="tel" autocomplete="tel" value="+966500000000" hint="Start with the country code, for example +966." />
      <hw-select
        controlId="errors-topic"
        label="Topic"
        name="topic"
        placeholder="Select a topic"
        [required]="true"
        error="Select a topic."
        [options]="[
          { value: 'question', label: 'A question about a service' },
          { value: 'complaint', label: 'A complaint' },
          { value: 'suggestion', label: 'A suggestion' },
          { value: 'other', label: 'Another subject' },
        ]"
      />
      <hw-textarea controlId="errors-message" label="Message" name="message" [required]="true" hint="Describe the subject of your message in a few sentences. Do not write identity numbers or passwords." error="Enter your message." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">Send the message</button>
        <button hwButton variant="secondary" type="button">Cancel</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### Message sent

After a successful submission the application replaces everything under the heading, that is the description, the contact channels and the form, with a confirmation. A success Alert states that the message was sent and when the reader can expect a reply, and the details of the message follow in a description list, so that the reader can keep the reference number. The Alert has the default `role="status"` of a success tone, and the application moves focus to it after it renders the page, which needs the `tabindex` attribute with the value -1 because the Alert is not focusable. A link leads back to the contact page, where the reader can send another message.

```html live example=sent static differences=stack-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>Contact us</h1></div>
    </div>
  </header>
  <div class="hw-alert" data-tone="success" role="status">
    <div class="hw-alert-content"><strong>Your message was sent.</strong><p>We reply to the address you gave within two working days.</p></div>
  </div>
  <h2>Details of the message</h2>
  <dl class="hw-description-list"><div><dt>Reference number</dt><dd>2026-001024</dd></div><div><dt>Topic</dt><dd>A question about a service</dd></div><div><dt>Reply to</dt><dd>applicant@example.com</dd></div></dl>
  <p><a class="hw-link" href="/contact">Send another message</a></p>
</div>
```

```tsx live example=sent
<Stack>
  <PageHeader title="Contact us" />
  <Alert tone="success" title="Your message was sent.">
    <p>We reply to the address you gave within two working days.</p>
  </Alert>
  <h2>Details of the message</h2>
  <DescriptionList
    items={[
      { term: 'Reference number', description: '2026-001024' },
      { term: 'Topic', description: 'A question about a service' },
      { term: 'Reply to', description: 'applicant@example.com' },
    ]}
  />
  <p><Link href="/contact">Send another message</Link></p>
</Stack>
```

```vue live example=sent
<Stack>
  <PageHeader title="Contact us" />
  <Alert tone="success" title="Your message was sent.">
    <p>We reply to the address you gave within two working days.</p>
  </Alert>
  <h2>Details of the message</h2>
  <DescriptionList
    :items="[
      { term: 'Reference number', description: '2026-001024' },
      { term: 'Topic', description: 'A question about a service' },
      { term: 'Reply to', description: 'applicant@example.com' },
    ]"
  />
  <p><Link href="/contact">Send another message</Link></p>
</Stack>
```

```ts live example=sent framework=angular
template: `<hw-stack>
  <hw-page-header title="Contact us" />
  <hw-alert tone="success" title="Your message was sent.">
    <p>We reply to the address you gave within two working days.</p>
  </hw-alert>
  <h2>Details of the message</h2>
  <hw-description-list
    [items]="[
      { term: 'Reference number', description: '2026-001024' },
      { term: 'Topic', description: 'A question about a service' },
      { term: 'Reply to', description: 'applicant@example.com' },
    ]"
  />
  <p><a hwLink href="/contact">Send another message</a></p>
</hw-stack>`
```

## Composition

- [PageHeader](../components/page-header.md) names the page with the `h1` and states what the reader can do on it.
- [Stack](../components/stack.md) keeps the header, the channels, the notice, the fields and the actions in one column with one space between them. The `form` element stands between two stacks: the outer one holds the header, the channels and the form, the inner one holds the notice, the fields and the actions.
- [DescriptionList](../components/description-list.md) states the contact channels as terms and descriptions, and the details of the sent message in the confirmation. In React and Vue a description accepts any renderable content, so a link to an address or a telephone number can stand in it; in Angular the items hold strings, and an application that needs a link projects its own native markup after the items.
- [Alert](../components/alert.md) carries the error summary in a danger tone and the confirmation in a success tone. Hawiyah 0.3.0 has no error summary component: the alert holds a title, one sentence and a list of links, written by the application.
- [Link](../components/link.md) is each entry of the error summary and leads to the field with the problem; it is also the link back to the contact page after the message is sent.
- [TextField](../components/text-field.md) collects the name, the email address and the mobile number. A required field shows its marker, and an error shows after the control.
- [Select](../components/select.md) collects the topic; its empty first option prompts the reader and is the value that the browser rejects when the field is required.
- [Textarea](../components/textarea.md) collects the message. Its hint states what to write, and its error shows after the control.
- [Inline](../components/inline.md) lays the two actions in one row, which wraps when the row is narrow.
- [Button](../components/button.md) is the primary send action and the secondary cancel action. The application gives the cancel action its effect.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the template; the evidence of each component is on its own page.

### Sources

- The [reference notes](../dga-reference.md) list Contact Us among the templates of the supplied Platforms Code files, and the [source inventory](../dga-source-inventory.md) records its file. Neither note describes the contents of that template, and the notes do not record a match of this template with it.
- The [coverage notes](../coverage.md) map the email input type to TextField with email semantics, the telephone input type to TextField with phone guidance, and list Textarea among the initial controls.
- The [input validation notes](../input-validation-colors.md) describe the explicit application error that marks a field invalid and state that the application decides when to show it, which is the basis of the error state of the second group.
