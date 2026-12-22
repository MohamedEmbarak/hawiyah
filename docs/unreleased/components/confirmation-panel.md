# ConfirmationPanel

ConfirmationPanel states the outcome of a submission, shows its reference and says what happens next. An optional button copies the reference, and the application moves focus to the heading of the panel when the panel replaces the form.

## Example

The heading states the outcome in words. The description, the reference with its label, the content and the actions follow it, each only when the application gives it. The copy button stands beside the reference when `copyLabel`, `copiedMessage` and `failedMessage` are given together.

Render the panel after the server has accepted the submission, with the reference that the server issued. The panel sends, checks and stores nothing. The examples of this page set `headingLevel` to 2; on a page of its own the panel keeps the level 1, which is the default.

Use ConfirmationPanel where the outcome is the content of the page. For a message beside other content, use [Alert](./alert.md); for a short notice after an action that keeps the reader on the page, use [ToastRegion](./toast-region.md).

```html live example=sent differences=confirmation-panel-adapter-markup
<section class="hw-confirmation" data-tone="success" aria-labelledby="sent-title">
  <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>
  <h2 class="hw-confirmation-title" id="sent-title" tabindex="-1">Request sent</h2>
  <p class="hw-confirmation-description">A copy of the request was sent to your email address.</p>
  <p class="hw-confirmation-reference">
    <span>Request number</span> <bdi class="hw-confirmation-reference-value">HW-2026-004512</bdi>
    <span class="hw-copy" data-hw="copy-button" data-hw-text="HW-2026-004512" data-hw-copied-message="Request number copied" data-hw-failed-message="The number was not copied. Select it and copy it yourself.">
      <button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md" aria-label="Copy the request number"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button>
      <span class="hw-copy-message" role="status" aria-live="polite" aria-atomic="true"></span>
    </span>
  </p>
  <div class="hw-confirmation-content">
    <h3>What happens next</h3>
    <ol>
      <li>The request is checked within three working days.</li>
      <li>If a document is missing, you receive a message that names it.</li>
    </ol>
  </div>
  <div class="hw-confirmation-actions"><a class="hw-button" href="/requests">Go to my requests</a></div>
</section>
```

```tsx live example=sent
<ConfirmationPanel
  headingLevel={2}
  title="Request sent"
  description="A copy of the request was sent to your email address."
  referenceLabel="Request number"
  reference="HW-2026-004512"
  copyLabel="Copy the request number"
  copiedMessage="Request number copied"
  failedMessage="The number was not copied. Select it and copy it yourself."
  actions={<a className="hw-button" href="/requests">Go to my requests</a>}
>
  <h3>What happens next</h3>
  <ol>
    <li>The request is checked within three working days.</li>
    <li>If a document is missing, you receive a message that names it.</li>
  </ol>
</ConfirmationPanel>
```

```vue live example=sent
<ConfirmationPanel
  :heading-level="2"
  title="Request sent"
  description="A copy of the request was sent to your email address."
  reference-label="Request number"
  reference="HW-2026-004512"
  copy-label="Copy the request number"
  copied-message="Request number copied"
  failed-message="The number was not copied. Select it and copy it yourself."
>
  <h3>What happens next</h3>
  <ol>
    <li>The request is checked within three working days.</li>
    <li>If a document is missing, you receive a message that names it.</li>
  </ol>
  <template #actions><a class="hw-button" href="/requests">Go to my requests</a></template>
</ConfirmationPanel>
```

```ts live example=sent framework=angular
template: `<hw-confirmation-panel
  [headingLevel]="2"
  title="Request sent"
  description="A copy of the request was sent to your email address."
  referenceLabel="Request number"
  reference="HW-2026-004512"
  copyLabel="Copy the request number"
  copiedMessage="Request number copied"
  failedMessage="The number was not copied. Select it and copy it yourself."
>
  <h3>What happens next</h3>
  <ol>
    <li>The request is checked within three working days.</li>
    <li>If a document is missing, you receive a message that names it.</li>
  </ol>
  <a hwConfirmationActions class="hw-button" href="/requests">Go to my requests</a>
</hw-confirmation-panel>`
```

## Variants and states

The panel fills its container, so place it in the column in which the form stood. Its texts are at most 34rem wide, and below a viewport width of 40rem the title is smaller. Give a single sentence as `description`, which is centred below the title; the content starts at the reading start and is meant for more, such as a heading with a list of the next steps. A printed page keeps the icon, the texts, the reference and the content, and leaves out the copy button and the actions, which have no use on paper.

### Tone

`tone` sets the icon and its colour. `success` is the default. Use `info` when the submission was received and its outcome is decided later, and `warning` when the reader still has something to do. The title says the same in words, because the icon is decorative. A reference without the three copy texts has no copy button.

```html live example=tones
<div class="hw-stack">
  <section class="hw-confirmation" data-tone="info" aria-labelledby="review-title">
    <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="information-circle" aria-hidden="true"></span></span>
    <h2 class="hw-confirmation-title" id="review-title" tabindex="-1">Request received and under review</h2>
    <p class="hw-confirmation-description">The outcome is sent to you within five working days.</p>
    <p class="hw-confirmation-reference"><span>Request number</span> <bdi class="hw-confirmation-reference-value">HW-2026-004513</bdi></p>
    <div class="hw-confirmation-actions"><a class="hw-link" href="/requests">Go to my requests</a></div>
  </section>
  <section class="hw-confirmation" data-tone="warning" aria-labelledby="missing-title">
    <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="alert-02" aria-hidden="true"></span></span>
    <h2 class="hw-confirmation-title" id="missing-title" tabindex="-1">Request sent, but one document is missing</h2>
    <p class="hw-confirmation-description">Add the lease contract within ten days. After that the request is closed.</p>
    <p class="hw-confirmation-reference"><span>Request number</span> <bdi class="hw-confirmation-reference-value">HW-2026-004514</bdi></p>
    <div class="hw-confirmation-actions"><a class="hw-link" href="/requests/new/lease">Add the lease contract</a></div>
  </section>
</div>
```

```tsx live example=tones
<div className="hw-stack">
  <ConfirmationPanel
    tone="info"
    headingLevel={2}
    title="Request received and under review"
    description="The outcome is sent to you within five working days."
    referenceLabel="Request number"
    reference="HW-2026-004513"
    actions={<Link href="/requests">Go to my requests</Link>}
  />
  <ConfirmationPanel
    tone="warning"
    headingLevel={2}
    title="Request sent, but one document is missing"
    description="Add the lease contract within ten days. After that the request is closed."
    referenceLabel="Request number"
    reference="HW-2026-004514"
    actions={<Link href="/requests/new/lease">Add the lease contract</Link>}
  />
</div>
```

```vue live example=tones
<div class="hw-stack">
  <ConfirmationPanel
    tone="info"
    :heading-level="2"
    title="Request received and under review"
    description="The outcome is sent to you within five working days."
    reference-label="Request number"
    reference="HW-2026-004513"
  >
    <template #actions><Link href="/requests">Go to my requests</Link></template>
  </ConfirmationPanel>
  <ConfirmationPanel
    tone="warning"
    :heading-level="2"
    title="Request sent, but one document is missing"
    description="Add the lease contract within ten days. After that the request is closed."
    reference-label="Request number"
    reference="HW-2026-004514"
  >
    <template #actions><Link href="/requests/new/lease">Add the lease contract</Link></template>
  </ConfirmationPanel>
</div>
```

```ts live example=tones framework=angular
template: `<div class="hw-stack">
  <hw-confirmation-panel
    tone="info"
    [headingLevel]="2"
    title="Request received and under review"
    description="The outcome is sent to you within five working days."
    referenceLabel="Request number"
    reference="HW-2026-004513"
  >
    <a hwLink hwConfirmationActions href="/requests">Go to my requests</a>
  </hw-confirmation-panel>
  <hw-confirmation-panel
    tone="warning"
    [headingLevel]="2"
    title="Request sent, but one document is missing"
    description="Add the lease contract within ten days. After that the request is closed."
    referenceLabel="Request number"
    reference="HW-2026-004514"
  >
    <a hwLink hwConfirmationActions href="/requests/new/lease">Add the lease contract</a>
  </hw-confirmation-panel>
</div>`
```

### Title and description alone

A submission that the reader does not follow up, such as feedback on a page, needs no reference and no next step.

```html live example=short
<section class="hw-confirmation" data-tone="success" aria-labelledby="feedback-title">
  <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>
  <h2 class="hw-confirmation-title" id="feedback-title" tabindex="-1">Feedback received</h2>
  <p class="hw-confirmation-description">Your comments are read by the team that maintains this page.</p>
</section>
```

```tsx live example=short
<ConfirmationPanel
  headingLevel={2}
  title="Feedback received"
  description="Your comments are read by the team that maintains this page."
/>
```

```vue live example=short
<ConfirmationPanel
  :heading-level="2"
  title="Feedback received"
  description="Your comments are read by the team that maintains this page."
/>
```

```ts live example=short framework=angular
template: `<hw-confirmation-panel
  [headingLevel]="2"
  title="Feedback received"
  description="Your comments are read by the team that maintains this page."
/>`
```

## API

### JavaScript

Table: Attributes of the hw-confirmation element

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `class` | `'hw-confirmation'` | `true` | — |
| `data-tone` | `'info' \| 'warning'` | `false` | — |

> [!NOTE]
> These classes and attributes are read from the published stylesheet and are outside the stable contract of 0.3.0.

ConfirmationPanel has no JavaScript controller. The markup is the API: write a `section` with the class `hw-confirmation` that its heading names with `aria-labelledby`. It holds, in this order, a `span` with the class `hw-confirmation-icon` around a packaged icon with `aria-hidden="true"`, the heading with the class `hw-confirmation-title` and a `tabindex` of -1, and, each where it is needed, a `p` with the class `hw-confirmation-description`, a `p` with the class `hw-confirmation-reference`, a `div` with the class `hw-confirmation-content` and a `div` with the class `hw-confirmation-actions`. The packaged icon is checkmark-circle-02 for success, information-circle for info and alert-02 for warning; an element without `data-tone`, or with the value success, has the colours of success. The reference holds a `span` with the label, a `bdi` with the class `hw-confirmation-reference-value` and, where it is needed, the markup of [CopyButton](./copy-button.md), the one part that `enhance()` binds. The page moves focus to the heading itself, as [Focus after a submission](#focus-after-a-submission) shows.

### React

Table: Props of ConfirmationPanel

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | `true` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `1` |
| `description` | `ReactNode` | `false` | — |
| `tone` | `'success' \| 'info' \| 'warning'` | `false` | `'success'` |
| `actions` | `ReactNode` | `false` | — |
| `ref` | `Ref<ConfirmationPanelHandle>` | `false` | — |
| `referenceLabel` | `string` | `false` | — |
| `reference` | `string` | `false` | — |
| `copyLabel` | `string` | `false` | — |
| `copiedMessage` | `string` | `false` | — |
| `failedMessage` | `string` | `false` | — |

`title` is the heading of the panel and names the section; `headingLevel` sets the level of that heading. `description` renders in a paragraph after it. `referenceLabel` and `reference` are given together, and so are `copyLabel`, `copiedMessage` and `failedMessage`, which add the copy button to a reference; the declaration refuses a part of either set without the rest. The children are the content, which says what happens next, and `actions` follow it. `ref` receives a `ConfirmationPanelHandle`. Its method `focus()` moves focus to the heading, and its field element holds the `section`, or null before the panel is rendered. An `aria-label` or `aria-labelledby` replaces the name that the heading gives. The other props of a native `section` reach the panel.

### Vue

Table: Props, events and slots of ConfirmationPanel

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `title` | prop | `string` | `true` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `1` |
| `description` | prop | `string` | `false` | — |
| `tone` | prop | `'success' \| 'info' \| 'warning'` | `false` | `'success'` |
| `referenceLabel` | prop | `string` | `false` | — |
| `reference` | prop | `string` | `false` | — |
| `copyLabel` | prop | `string` | `false` | — |
| `copiedMessage` | prop | `string` | `false` | — |
| `failedMessage` | prop | `string` | `false` | — |
| `default` | slot | — | `false` | — |
| `actions` | slot | — | `false` | — |

`title`, `headingLevel`, `tone` and the texts of the reference and of its copy button behave as in React; `description` is a string. The `default` slot is the content, and the `actions` slot follows it. The component exposes `focus()`, which moves focus to the heading, on its template ref. During development the console reports a missing `title`, a `reference` without `referenceLabel`, a `referenceLabel` without `reference` and, where a reference is shown with a `copyLabel`, a missing `copiedMessage` or `failedMessage`. An incomplete set of copy texts leaves the copy button out. An `aria-label` or `aria-labelledby` replaces the name that the heading gives, and other attributes reach the `section`.

### Angular

Table: Inputs, outputs and content of hw-confirmation-panel

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `title` | input | `string` | `true` | — |
| `headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `1` |
| `description` | input | `string` | `false` | `''` |
| `tone` | input | `'success' \| 'info' \| 'warning'` | `false` | `'success'` |
| `referenceLabel` | input | `string` | `false` | `''` |
| `reference` | input | `string` | `false` | `''` |
| `copyLabel` | input | `string` | `false` | `''` |
| `copiedMessage` | input | `string` | `false` | `''` |
| `failedMessage` | input | `string` | `false` | `''` |
| `*` | content | — | `false` | — |
| `[hwConfirmationActions]` | content | — | `false` | — |

`HwConfirmationPanelComponent` (`hw-confirmation-panel`) renders the `section` inside its host element. `title`, `headingLevel`, `tone` and the texts of the reference and of its copy button behave as in React; `description` is a string, and a missing text is reported as in Vue. The projected content says what happens next, and content marked `hwConfirmationActions` follows it. Both regions are always rendered, and the stylesheet hides a region while it is empty. The method `focus()` of the component moves focus to the heading. The three ARIA inputs reach the `section`, where an `aria-label` or `aria-labelledby` replaces the name that the heading gives; an `id` or a class stays on the host.

## Accessibility

ConfirmationPanel is a `section` that its heading names, so assistive technology exposes a region with the outcome as its name. The icon is hidden from assistive technology.

- The panel is static content. It has no role that announces it, so a person who uses a screen reader learns the outcome when focus moves to the heading, or when the page opens with the panel.
- `headingLevel` follows the headings of the page around the panel, and a heading that the application writes in the content is one level below it.
- `copyLabel` is the accessible name of the copy button, so name what is copied, such as "Copy the request number". Focus stays on the button after an activation. `copiedMessage` is announced politely and is visually hidden. `failedMessage` is announced too, and it stays visible in the box of the reference until the next activation.
- The reference is text that the reader can select, so it can be copied by hand when the browser refuses access to the clipboard. The React, Vue and Angular components do not report the result of a copy to the application; in vanilla markup the copy button dispatches `hw:change` with the result, as [CopyButton](./copy-button.md) describes.

### Focus after a submission

The panel never takes focus by itself. When it replaces the form, the submit button that had focus is gone, so the application moves focus to the heading once the panel is rendered: a screen reader then reads the outcome, and <kbd>Tab</kbd> continues into the panel. The heading is outside the tab order. After a submission with the keyboard it shows the focus frame, and after a click on the button it shows none. Do the same after a navigation that the application handles without loading a page.

The JavaScript listing expects the panel in the page with the attribute `hidden`, and its function runs once the server has answered. It writes the number into `data-hw-text` as well, because the copy button copies that value and not the visible text. In the three other listings the number is empty until the answer, and the form is a component of the application that hands the number over.

```ts title="JavaScript"
const panel = document.querySelector<HTMLElement>('.hw-confirmation')!;

function onSent(number: string): void {
  panel.querySelector('.hw-confirmation-reference-value')!.textContent = number;
  panel.querySelector('.hw-copy')?.setAttribute('data-hw-text', number);
  document.querySelector('form')!.replaceWith(panel);
  panel.hidden = false;
  panel.querySelector<HTMLElement>('.hw-confirmation-title')!.focus();
}
```

```tsx title="React"
const [number, setNumber] = useState('');
const panel = useRef<ConfirmationPanelHandle>(null);

useEffect(() => {
  if (number) panel.current?.focus();
}, [number]);

return number
  ? <ConfirmationPanel ref={panel} title="Request sent" referenceLabel="Request number" reference={number} />
  : <RequestForm onSent={setNumber} />;
```

```vue title="Vue"
<script setup lang="ts">
const number = ref('');
const panel = ref<{ focus(): void } | null>(null);

async function onSent(value: string) {
  number.value = value;
  await nextTick();
  panel.value?.focus();
}
</script>

<template>
  <ConfirmationPanel v-if="number" ref="panel" title="Request sent" reference-label="Request number" :reference="number" />
  <RequestForm v-else @sent="onSent" />
</template>
```

```ts title="Angular"
@Component({
  selector: 'app-request',
  imports: [HwConfirmationPanelComponent, RequestFormComponent],
  template: `
    @if (number()) {
      <hw-confirmation-panel title="Request sent" referenceLabel="Request number" [reference]="number()" />
    } @else {
      <app-request-form (sent)="onSent($event)" />
    }
  `,
})
export class RequestComponent {
  @ViewChild(HwConfirmationPanelComponent) private panel?: HwConfirmationPanelComponent;
  private readonly injector = inject(Injector);
  readonly number = signal('');

  onSent(value: string): void {
    this.number.set(value);
    afterNextRender(() => this.panel?.focus(), { injector: this.injector });
  }
}
```

## RTL and localisation

ConfirmationPanel has no built-in text. The title, the description, the label of the reference, the three texts of the copy button, the content and the actions are written by the application in the language of the page. The icon, the title, the description, the reference and the actions are centred, so they stand alike in both directions; the content starts at the reading start.

- The reference is isolated in a `bdi` element, so a number such as HW-2026-004512 keeps its order inside Arabic text. In the description and the content, write `bdi` around such a value.
- The reference is shown and copied as it is given. Give it in the digits and the form in which the service accepts it later.
- Write each of the three copy texts for the kind of reference, because the noun and its form differ between languages.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of ConfirmationPanel; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- Row 163 of the [checklist review](../dga-checklist-review.md) asks for a confirmation message after the reader has sent feedback, which shows that it was received. ConfirmationPanel states such an outcome with its title and its description.
- The [foundation reference](../dga-reference.md) notes on the feedback guidance that a visual confirmation is not a submitted backend record. The application renders the panel after the server has accepted the submission.
- The [copy action notes](../nic-copy-action.md) describe the supplied script that copies a visible value and reports the result. The copy button of the panel is CopyButton, which keeps a native button and a message in the page.
- ConfirmationPanel is listed among the new content and status components in the [roadmap](../roadmap.md). The notes record no mapping of a supplied Platforms Code file to the layout of the panel.
