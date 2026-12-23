# FileUpload

FileUpload presents a native file input within a field, with a visible label and, when the application supplies them, a hint and an error message. It selects local files only; transport, server validation and progress belong to the application, and FileUploadList shows the state of each file that the application reports.

## Example

A field has a visible label that names the document requested. The hint states the accepted types and the size limit, and it is associated with the input. Choosing a file does not send it.

```html live example=basic static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="basic-document" id="basic-document-label">Supporting document</label>
  <input class="hw-input" id="basic-document" name="document" type="file" accept=".pdf,.jpg,.png" aria-describedby="basic-document-hint">
  <p class="hw-hint" id="basic-document-hint">Attach a PDF, JPG or PNG file of up to 2 MB.</p>
</div>
```

```tsx live example=basic
<FileUpload label="Supporting document" name="document" accept=".pdf,.jpg,.png" hint="Attach a PDF, JPG or PNG file of up to 2 MB." />
```

```vue live example=basic
<FileUpload label="Supporting document" name="document" accept=".pdf,.jpg,.png" hint="Attach a PDF, JPG or PNG file of up to 2 MB." />
```

```ts live example=basic framework=angular
template: `<hw-file-upload label="Supporting document" name="document" accept=".pdf,.jpg,.png" hint="Attach a PDF, JPG or PNG file of up to 2 MB." />`
```

## Variants and states

### Required

A required field shows one marker after its label and keeps the native `required` attribute, so the browser applies its own constraint validation on submission.

```html live example=required static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="required-document" id="required-document-label">Identity document<span class="hw-required-marker" aria-hidden="true"> *</span></label>
  <input class="hw-input" id="required-document" name="identity" type="file" required>
</div>
```

```tsx live example=required
<FileUpload label="Identity document" name="identity" required />
```

```vue live example=required
<FileUpload label="Identity document" name="identity" required />
```

```ts live example=required framework=angular
template: `<hw-file-upload label="Identity document" name="identity" [required]="true" />`
```

### Error

An error is shown in a paragraph after the control, and the input is marked with `aria-invalid="true"` and described by the message. The message states what is wrong and how to correct it.

```html live example=error static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="error-document" id="error-document-label">Supporting document</label>
  <input class="hw-input" id="error-document" name="document" type="file" aria-invalid="true" aria-describedby="error-document-error">
  <p class="hw-error" id="error-document-error">Attach the supporting document before you submit the request.</p>
</div>
```

```tsx live example=error
<FileUpload label="Supporting document" name="document" error="Attach the supporting document before you submit the request." />
```

```vue live example=error
<FileUpload label="Supporting document" name="document" error="Attach the supporting document before you submit the request." />
```

```ts live example=error framework=angular
template: `<hw-file-upload label="Supporting document" name="document" error="Attach the supporting document before you submit the request." />`
```

### Disabled

A disabled field uses the native `disabled` attribute.

```html live example=disabled static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="disabled-document" id="disabled-document-label">Supporting document</label>
  <input class="hw-input" id="disabled-document" name="document" type="file" disabled>
</div>
```

```tsx live example=disabled
<FileUpload label="Supporting document" name="document" disabled />
```

```vue live example=disabled
<FileUpload label="Supporting document" name="document" disabled />
```

```ts live example=disabled framework=angular
template: `<hw-file-upload label="Supporting document" name="document" [disabled]="true" />`
```

### File list

FileUploadList shows one row for each file that the application passes: the name and the status. The status text of a selected or complete row without a `message` is hidden visually, and a complete row shows a check mark instead; that text stays available to assistive technology. A `message`, the status text of an error row and the progress of an uploading file stay visible below the name. A row whose status is uploading also has a progress bar with its own accessible name. The list is placed after the input, inside the field. It does not upload and does not remove. The application owns the files, updates their status and removes a file when the list asks it to; it also updates its own selected files and the native file list of the input when those files take part in the submission of the form, because removing a row does not remove the file from the input.

A button exists only while the application handles it. A row has a remove button while `onRemove` is given in React, while a listener for the same event, written @remove, is bound in Vue and while `(removed)` is bound in Angular. A failed file has a button that starts its upload again under the same rule: `onRetry` in React, @retry in Vue and `(retried)` in Angular. Each reports the id of the file. The handlers of the examples do nothing: the application writes the handler that removes the file or sends it again.

A file has `id`, `name` and `status`, which is `selected`, `uploading`, `complete` or `error`. Optional are `message`, which replaces the status text, `size`, which the application writes with its unit, `href`, which makes the name a link to the stored file, `progress`, a number from 0 to 100 for an uploading file, and `removable`, which is false to leave out the remove button of one row. `label` names the list. The texts of the statuses are `selectedLabel`, `uploadingLabel`, `completeLabel` and `errorLabel`, and each is needed only while a file without a `message` has that status. The stylesheet draws the remove button as a cancel icon and hides its `removeLabel`, so `getRemoveLabel` names it. In `getRemoveLabel`, `getRetryLabel` and `getProgressLabel` the name of the file stands for `{name}` in a string, and a function receives it. The component has no built-in text.

```html live example=list static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="list-documents" id="list-documents-label">Supporting documents</label>
  <input class="hw-input" id="list-documents" name="documents" type="file" multiple>
  <div class="hw-file-upload-list" data-hw="file-upload-list">
    <ul class="hw-upload-list" role="list" aria-label="Chosen files" tabindex="-1">
      <li class="hw-upload-item" data-hw-file="a" data-status="complete"><span class="hw-upload-name"><bdi>identity-card.pdf</bdi></span><span class="hw-upload-status">Sent</span><button type="button" class="hw-button hw-upload-remove" data-variant="ghost" data-size="sm" data-hw-remove aria-label="Remove identity-card.pdf">Remove</button></li>
      <li class="hw-upload-item" data-hw-file="b" data-status="selected"><span class="hw-upload-name"><bdi>address-proof.pdf</bdi></span><span class="hw-upload-status">Ready to send</span><button type="button" class="hw-button hw-upload-remove" data-variant="ghost" data-size="sm" data-hw-remove aria-label="Remove address-proof.pdf">Remove</button></li>
      <li class="hw-upload-item" data-hw-file="c" data-status="error" data-message="true"><span class="hw-upload-name"><bdi>photo.jpg</bdi></span><span class="hw-upload-status">The file is larger than 2 MB.</span><button type="button" class="hw-button hw-upload-retry" data-variant="ghost" data-size="sm" data-hw-retry aria-label="Send photo.jpg again">Try again</button><button type="button" class="hw-button hw-upload-remove" data-variant="ghost" data-size="sm" data-hw-remove aria-label="Remove photo.jpg">Remove</button></li>
    </ul>
  </div>
</div>
```

```tsx live example=list
<FileUpload label="Supporting documents" name="documents" multiple>
  <FileUploadList
    label="Chosen files"
    files={[
      { id: 'a', name: 'identity-card.pdf', status: 'complete' },
      { id: 'b', name: 'address-proof.pdf', status: 'selected' },
      { id: 'c', name: 'photo.jpg', status: 'error', message: 'The file is larger than 2 MB.' },
    ]}
    selectedLabel="Ready to send"
    completeLabel="Sent"
    removeLabel="Remove"
    getRemoveLabel="Remove {name}"
    retryLabel="Try again"
    getRetryLabel="Send {name} again"
    onRemove={() => undefined}
    onRetry={() => undefined}
  />
</FileUpload>
```

```vue live example=list
<FileUpload label="Supporting documents" name="documents" multiple>
  <FileUploadList
    label="Chosen files"
    :files="[
      { id: 'a', name: 'identity-card.pdf', status: 'complete' },
      { id: 'b', name: 'address-proof.pdf', status: 'selected' },
      { id: 'c', name: 'photo.jpg', status: 'error', message: 'The file is larger than 2 MB.' },
    ]"
    selected-label="Ready to send"
    complete-label="Sent"
    remove-label="Remove"
    get-remove-label="Remove {name}"
    retry-label="Try again"
    get-retry-label="Send {name} again"
    @remove="() => undefined"
    @retry="() => undefined"
  />
</FileUpload>
```

```ts live example=list framework=angular
import { Component } from '@angular/core';
import { HwFileUploadComponent, HwFileUploadListComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-list-example',
  imports: [HwFileUploadComponent, HwFileUploadListComponent],
  template: `<hw-file-upload label="Supporting documents" name="documents" [multiple]="true">
    <hw-file-upload-list
      label="Chosen files"
      [files]="files"
      selectedLabel="Ready to send"
      completeLabel="Sent"
      removeLabel="Remove"
      getRemoveLabel="Remove {name}"
      retryLabel="Try again"
      getRetryLabel="Send {name} again"
      (removed)="null"
      (retried)="null"
    />
  </hw-file-upload>`,
})
export class ListExample {
  files = [
    { id: 'a', name: 'identity-card.pdf', status: 'complete' as const },
    { id: 'b', name: 'address-proof.pdf', status: 'selected' as const },
    { id: 'c', name: 'photo.jpg', status: 'error' as const, message: 'The file is larger than 2 MB.' },
  ];
}
```

## API

### JavaScript

Table: Options of createFileUpload and createFileUploadList

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `onFilesChange` | `(files: File[]) => void` | `false` | — |
| `createFileUploadList label` | `string` | `false` | — |
| `createFileUploadList onRemove` | `(id: string) => void` | `false` | — |
| `createFileUploadList onRetry` | `(id: string) => void` | `false` | — |

The field is markup: write an element with the classes `hw-field` and `hw-upload` that holds a `label` with the class `hw-label` whose `for` names the input, a native `input` with `type="file"` and, where needed, a paragraph with the class `hw-hint` or `hw-error` after the input. Associate the paragraph with the input through `aria-describedby`; no script does it. The native attributes `accept`, `multiple`, `name`, `form`, `required` and `disabled` configure the input. For an invalid field write `aria-invalid="true"` on the input together with the visible `hw-error` message.

`createFileUpload` reports the selection of such a field. It takes the element that holds the input as its root, which `enhance()` finds by `data-hw="file-upload"`, and calls `onFilesChange` with the files as an array each time they change; a reset of the form that empties the input reports an empty array once. The controller returns `files`, `focus()` and `destroy()`.

`createFileUploadList` enhances a list that the page writes, as in the html block of the file list. The root is an element with the class `hw-file-upload-list` and the hook `data-hw="file-upload-list"`, and it holds a `ul` with the class `hw-upload-list`. Each `li` carries the id of its file in `data-hw-file` and its status in `data-status`, and, where its text is a message, the attribute `data-message`. The application writes the rows with every text in them, and changes them. A button marked `data-hw-remove` calls `onRemove` and a button marked `data-hw-retry` calls `onRetry` with the id of the file; neither changes the row. `label` names the list where the markup does not. `destroy()` ends the enhancement.

### React

Table: Props of FileUpload and FileUploadList

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `onFilesChange` | `(files: File[]) => void` | `false` | — |
| `children` | `ReactNode` | `false` | — |
| `label` | `ReactNode` | `false` | — |
| `hint` | `ReactNode` | `false` | — |
| `error` | `ReactNode` | `false` | — |
| `FileUploadList files` | `readonly FileUploadItem[]` | `true` | — |
| `FileUploadList selectedLabel` | `string` | `false` | — |
| `FileUploadList uploadingLabel` | `string` | `false` | — |
| `FileUploadList completeLabel` | `string` | `false` | — |
| `FileUploadList errorLabel` | `string` | `false` | — |
| `FileUploadList getProgressLabel` | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList disabled` | `boolean` | `false` | — |
| `FileUploadList aria-label` | `string` | `false` | — |
| `FileUploadList aria-labelledby` | `string` | `false` | — |
| `FileUploadList label` | `string` | `false` | — |
| `FileUploadList onRemove` | `(id: string) => void` | `false` | — |
| `FileUploadList removeLabel` | `string` | `false` | — |
| `FileUploadList getRemoveLabel` | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList onRetry` | `(id: string) => void` | `false` | — |
| `FileUploadList retryLabel` | `string` | `false` | — |
| `FileUploadList getRetryLabel` | `string \| ((name: string) => string)` | `false` | — |

FileUpload also accepts the props of a native input element, including `name`, `accept`, `multiple`, `required`, `disabled`, `onChange` and `ref`; they reach the file input. `onFilesChange` receives the selected files as an array each time the selection changes, and a native reset of the form reports an empty array once when files were held. `children` render after the input and before the hint; pass a `FileUploadList` there to list the files. The label, the hint and the error are renderable React content; the hint and the error render as paragraphs after the input and are associated with it, and a non-empty `error` sets `aria-invalid`. A required field with a visible label shows one marker.

FileUploadList takes the required `files`, a `label` that names the list, and `disabled`, which disables its buttons. `onRemove` and `onRetry` receive the id of the file; the application removes the file or sends it again. Each brings its button: `onRemove` needs `removeLabel` and `getRemoveLabel`, and `onRetry` needs `retryLabel` and `getRetryLabel`. `getProgressLabel` is needed while a file is uploading. The texts of the statuses and of the buttons can be given once for all components with `HawiyahProvider`; `label` and `getProgressLabel` are given here.

### Vue

Table: Props, events and slots of FileUpload and FileUploadList

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `label` | prop | `string` | `false` | — |
| `hint` | prop | `string` | `false` | — |
| `error` | prop | `string` | `false` | — |
| `required` | prop | `boolean` | `false` | — |
| `update:files` | event | `(files: File[]) => void` | `false` | — |
| `default` | slot | — | `false` | — |
| `FileUploadList files` | prop | `readonly FileUploadItem[]` | `true` | — |
| `FileUploadList label` | prop | `string` | `false` | — |
| `FileUploadList selectedLabel` | prop | `string` | `false` | — |
| `FileUploadList uploadingLabel` | prop | `string` | `false` | — |
| `FileUploadList completeLabel` | prop | `string` | `false` | — |
| `FileUploadList errorLabel` | prop | `string` | `false` | — |
| `FileUploadList removeLabel` | prop | `string` | `false` | — |
| `FileUploadList retryLabel` | prop | `string` | `false` | — |
| `FileUploadList getRemoveLabel` | prop | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList getRetryLabel` | prop | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList getProgressLabel` | prop | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList disabled` | prop | `boolean` | `false` | `false` |
| `FileUploadList onRemove` | prop | `((id: string) => void) \| ((id: string) => void)[]` | `false` | — |
| `FileUploadList onRetry` | prop | `((id: string) => void) \| ((id: string) => void)[]` | `false` | — |

FileUpload emits `update:files` with the selected files each time the selection changes, and a native reset reports an empty array only when files were selected. The other attributes, such as `name`, `accept`, `multiple` and `disabled`, reach the native file input. The `default` slot renders after the input and before the hint; place a `FileUploadList` there. `label`, `hint` and `error` are strings; the hint and the error render as paragraphs after the input and are associated with it, and a non-empty `error` sets `aria-invalid`. The table lists the `default` slot because the published build reads it; the declaration types no slot.

FileUploadList takes the required `files`, a `label` that names the list, and `disabled`, which disables its buttons. The listeners `onRemove` and `onRetry`, written @remove and @retry in a template, receive the id of the file; the application removes the file or sends it again. Each brings its button: `onRemove` needs `removeLabel` and `getRemoveLabel`, and `onRetry` needs `retryLabel` and `getRetryLabel`. `getProgressLabel` is needed while a file is uploading. The texts of the statuses and of the buttons can be given once for all components with `createHawiyah` or `HawiyahProvider`; `label` and `getProgressLabel` are given here.

### Angular

Table: Inputs, outputs and content of hw-file-upload and hw-file-upload-list

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `controlId` | input | `string \| null \| undefined` | `false` | — |
| `label` | input | `string` | `false` | `''` |
| `hint` | input | `string` | `false` | `''` |
| `error` | input | `string` | `false` | `''` |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `aria-invalid` | input | `boolean` | `false` | `false` |
| `required` | input | `boolean` | `false` | — |
| `disabled` | input | `boolean` | `false` | — |
| `name` | input | `string` | `false` | `''` |
| `form` | input | `string \| null` | `false` | `null` |
| `value` | input | `readonly File[]` | `false` | `[]` |
| `accept` | input | `string` | `false` | `''` |
| `multiple` | input | `boolean` | `false` | `false` |
| `capture` | input | `'user' \| 'environment' \| ''` | `false` | `''` |
| `valueChange` | output | `File[]` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |
| `*` | content | — | `false` | — |
| `hw-file-upload-list aria-label` | input | `string \| null` | `false` | `null` |
| `hw-file-upload-list aria-labelledby` | input | `string \| null` | `false` | `null` |
| `hw-file-upload-list aria-describedby` | input | `string \| null` | `false` | `null` |
| `hw-file-upload-list label` | input | `string` | `false` | `''` |
| `hw-file-upload-list files` | input | `readonly HwFileUploadItem[]` | `true` | — |
| `hw-file-upload-list selectedLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list uploadingLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list completeLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list errorLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list removeLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list getRemoveLabel` | input | `string \| ((name: string) => string)` | `false` | — |
| `hw-file-upload-list retryLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list getRetryLabel` | input | `string \| ((name: string) => string)` | `false` | — |
| `hw-file-upload-list getProgressLabel` | input | `string \| ((name: string) => string)` | `false` | — |
| `hw-file-upload-list disabled` | input | `boolean` | `false` | `false` |
| `hw-file-upload-list removed` | output | `string` | `false` | — |
| `hw-file-upload-list retried` | output | `string` | `false` | — |

`HwFileUploadComponent` (`hw-file-upload`) renders the field, the label, the native file input, the projected content, the hint and the error. `valueChange` emits the selected files as an array, and the component also works as a form control through its value accessor. Browsers do not allow a script to fill a file input, so a form can clear the selection but not populate it, and a native reset empties it and emits an empty array once when files were held. The attribute `accept` is not written to the input without a value. The content of the element is projected after the input; place an `hw-file-upload-list` there. A field needs a `label`, or `aria-label` or `aria-labelledby` written on `hw-file-upload`, or the label of a surrounding `hw-field`; these attributes are forwarded to the input and removed from the host. `controlId` sets the id of the input.

`HwFileUploadListComponent` (`hw-file-upload-list`) takes the required `files`, a `label` that names the list, and `disabled`, which disables its buttons. The outputs `removed` and `retried` emit the id of the file; the application removes the file or sends it again. A bound output brings its button: `removed` needs `removeLabel` and `getRemoveLabel`, and `retried` needs `retryLabel` and `getRetryLabel`. `getProgressLabel` is needed while a file is uploading. The texts of the statuses and of the buttons can be given once for all components with `provideHawiyah`; `label` and `getProgressLabel` are given here.

## Accessibility

The file input is a native element, so the browser provides its role, its focus behaviour, its file chooser and the name of the chosen file. The label is a native `label` element whose `for` names the input, so the label text is the accessible name and a click on it opens the chooser. The hint and the error are associated with the input as its description.

Table: Keyboard interaction of FileUpload

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus to the file input, then to the next link or button of the list or the next control of the page. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves focus to the previous link, button or control of the page. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Opens the file chooser of the browser on the focused file input; on a focused button of the list, activates the button. |

- Choosing a file only selects it. The list announces a file once when its status or its message changes, with its name and the text of the status, in a region with `role="status"`. The progress of an upload is not announced.
- The progress bar of an uploading file is a native `progress` element named by `getProgressLabel`, the remove button by `getRemoveLabel` and the button that tries again by `getRetryLabel`, so each names its file.
- The buttons of a row are native `button` elements with `type="button"`. When a button disappears because the application changed the list, focus moves to the same button of the next file, else of the previous one, else to the list, also when the change comes later than the click.
- `aria-invalid="true"` is set when the application passes a non-empty `error`, and after a submission that the browser refused because of this field, until the field is valid or the form is reset. FileUpload does not check the type or the size of a file; `accept` is a hint to the file chooser of the browser, and the application validates the file.
- The required marker is hidden from assistive technology; the native `required` attribute carries the requirement.
- A disabled input is not focusable and does not open the chooser. The `disabled` of FileUpload does not reach the list: the buttons of the list follow the `disabled` of the FileUploadList, and in the markup the native `disabled` of each button.

## RTL and localisation

FileUpload has no built-in text: the label, the hint, the error, the status words, the texts of the buttons and the names of the list, the progress bar and the buttons are written by the application in the language of the page. The text of the chooser button and the text that the browser shows when no file or several files are chosen are the browser's own and follow the language of the browser; the name of a chosen file is the name of the user's file. The element inherits the language and the direction of the page, and the packaged styles use logical properties, so the label, the paragraphs and each row of the list follow the reading direction.

- A file name is data and keeps its own script. The status stands on its own line below the name. The name stands in a `bdi` element, so a name in the other script keeps its own direction and its punctuation stays in place.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of FileUpload; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The [coverage notes](../coverage.md) list FileUpload in the catalog group Initial controls and the input type file as local file selection, by FileUpload or FileDropzone.
- The status of each file in the list, its progress and its removal are described in the [file upload notes](../file-upload-states.md), which state that this presentation does not change the native picker.
