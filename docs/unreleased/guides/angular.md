# Angular

The Angular adapter is the package `@hawiyah/angular`. It renders native elements from Angular templates that Angular owns, takes every text from the application, and needs the stylesheet of `@hawiyah/styles` loaded once.

## Peers and imports

`@hawiyah/angular` declares `@angular/common`, `@angular/core` and `@angular/forms` at `^22.0.0` and RxJS at `^7.8.0` as peer dependencies, so the application provides them. The package depends on `@hawiyah/core` at the same version and on tslib; install `@hawiyah/core` directly only when application code imports its helpers. The [Getting started](./getting-started.md) guide describes the packages and the version, and this page does not repeat the install command.

Every component is a standalone class whose name starts with Hw and ends in Component, such as `HwTextFieldComponent`, and its selector is the same name in lower case with hyphens, such as `hw-text-field`. Nine layout and navigation components also have an attribute selector, such as `[hwStack]`. The package also exports directives that attach to native elements, such as `HwButtonDirective` for `button[hwButton]` and `a[hwButton]`, and `HwLinkDirective` for `a[hwLink]`. Nothing is imported implicitly: a component or directive is added to the `imports` array of the component whose template uses it. The package declares no side effects, so a bundler may remove the exports that the application does not use.

```ts title="src/app/name-form.ts"
import { Component } from '@angular/core';
import { HwButtonDirective, HwTextFieldComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-name-form',
  imports: [HwTextFieldComponent, HwButtonDirective],
  template: `
    <hw-text-field label="Full name" name="full-name" autocomplete="name" />
    <button hwButton type="button">Continue</button>
  `,
})
export class NameForm {}
```

Angular owns the state and the DOM of every component. The package renders native elements, with no custom elements, schemas, runtime HTML injection or framework renderers, so the enhancement of `@hawiyah/vanilla` is not part of an Angular application. Text is interpolated and never trusted as HTML: a [Table](../components/table.md) and a [DataTable](../components/data-table.md) take a template for a rich cell, an [Accordion](../components/accordion.md) takes templates for a rich title and content, and no component accepts an HTML string.

## Stylesheet

The stylesheet is loaded once, in the application and not in a component. The package never imports it, because styles are never loaded implicitly. The reset is a separate file and stays opt-in. This guide loads it in src/styles.css, as [Getting started](./getting-started.md) does; any placement that loads the stylesheet once works.

```css title="src/styles.css"
@import '@hawiyah/styles/styles.css';
/* Optional, only when the application wants the reset: */
@import '@hawiyah/styles/reset.css';
```

Theme, mode and density are the attributes `data-hw-theme`, `data-hw-mode` and `data-hw-density` on an ancestor element. A new page writes the density auto on its root element, which has the sizes for phones on a phone, as the guide [Themes and typography](../guides/theming.md#sizes-for-phones) states. Language and direction are attributes that the application writes, and the two are independent of the theme and of each other. No component reads `lang`, the document language or the language of the browser, and a component renders `dir` only where the application supplies it.

```html title="src/index.html"
<html lang="ar" dir="rtl" data-hw-density="auto">
  <body>
    <app-root></app-root>
  </body>
</html>
```

## Text from the application

The package contains no built-in strings and no translations, and no component has a default label. Primary content, such as the text of a button or a link and the items of a list, is projected content or data. Every other word that a component places on its own elements is an input. A string input is named with the ending Label for names and visible labels, or Message for status and validation text. A text that depends on data is a function input whose name starts with get and ends in Label or Message: it receives the data and returns the whole string, and the component adds no words or punctuation.

A text that a component always needs is a required input, so a missing one is a template type error. [Dialog](../components/dialog.md) requires `title` and `closeLabel`, and [Combobox](../components/combobox.md) requires `emptyMessage` and `getResultsMessage`. A text that a feature needs is required under that condition: `requiredMessage` of the [Combobox](../components/combobox.md) is required with `required`, and `closeLabel` of an [Alert](../components/alert.md) is required while a `dismissed` listener is bound.

```ts title="src/app/city-select.ts"
import { Component } from '@angular/core';
import { HwComboboxComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-city-select',
  imports: [HwComboboxComponent],
  template: `
    <hw-combobox label="City" name="city" [options]="cities" [(value)]="city"
      emptyMessage="No matching cities" [getResultsMessage]="results" />
  `,
})
export class CitySelect {
  city = '';
  cities = [{ value: 'riyadh', label: 'Riyadh' }];
  results = (count: number) => `Results: ${count}`;
}
```

When a required text is missing at run time, the component renders nothing in its place and omits the attribute; it does not invent a name or hide the control. In development it warns once for each component and input through `console.warn`, with the prefix "Hawiyah:". A build in which `ngDevMode` is false stays silent. A constraint whose message is missing still blocks the submission of a form.

A component that formats a date or sorts text takes a locale, one BCP 47 language tag, from the application: [Calendar](../components/calendar.md), [DatePicker](../components/date-picker.md) and [DataTable](../components/data-table.md) require `locale`, and a template without it does not compile. The package chooses no locale of its own and calls no internationalisation function itself.

## Example

The example is a [TextField](../components/text-field.md) with a visible label and a hint, and then a text field inside a [Field](../components/field.md), which supplies the label and the hint. The label and the hint are inputs that hold text, and the component renders the native input that they describe.

```html live example=text-field differences=text-field-adapter-attributes
<div class="hw-field">
  <label class="hw-label" for="text-field-name" id="text-field-name-label">Full name</label>
  <input class="hw-input" id="text-field-name" name="full-name" autocomplete="name" aria-describedby="text-field-name-hint">
  <p class="hw-hint" id="text-field-name-hint">Write the name as it appears on your identity document.</p>
</div>
```

```tsx live example=text-field
<TextField label="Full name" name="full-name" autoComplete="name" hint="Write the name as it appears on your identity document." />
```

```vue live example=text-field
<TextField label="Full name" name="full-name" autocomplete="name" hint="Write the name as it appears on your identity document." />
```

```ts live example=text-field framework=angular
template: `<hw-text-field label="Full name" name="full-name" autocomplete="name" hint="Write the name as it appears on your identity document." />`
```

A [Field](../components/field.md) composes the label, the hint and the error around one control. A Hawiyah value control declared inside it takes the identifier, the accessible name and the description from the field, so the control in this example has no `label` of its own.

```html live example=field differences=field-adapter-markup
<div class="hw-field">
  <label class="hw-label" for="field-title" id="field-title-label">Request title</label>
  <input class="hw-input" id="field-title" name="title" aria-describedby="field-title-hint">
  <p class="hw-hint" id="field-title-hint">Use a short title that identifies the request.</p>
</div>
```

```tsx live example=field
<Field controlId="field-title" label="Request title" hint="Use a short title that identifies the request.">
  <TextField name="title" />
</Field>
```

```vue live example=field
<Field control-id="field-title" label="Request title" hint="Use a short title that identifies the request.">
  <TextField name="title" />
</Field>
```

```ts live example=field framework=angular
template: `<hw-field controlId="field-title" label="Request title" hint="Use a short title that identifies the request."><hw-text-field name="title" /></hw-field>`
```

## Inputs and outputs

A component takes its data and options as inputs and reports changes through outputs. Every value control, such as [TextField](../components/text-field.md), takes the inputs and outputs of the following table.

Table: Inputs and outputs of every value control

| Input or output | Type and default | Notes |
| --- | --- | --- |
| `controlId` of [TextField](../components/text-field.md) | `string`; generated | The identifier of the native control. The identifier of the application wins, then the identifier of a surrounding `hw-field`, then a generated one that is the same on the server and after hydration. The identifiers of the label, the hint and the error derive from it. |
| `label` of [TextField](../components/text-field.md) | `string`; empty | The visible label. Without it, no label element is rendered. |
| `name` of [TextField](../components/text-field.md) | `string`; empty | The name under which the value is submitted. |
| `form` | `string`; empty | The identifier of the owning form when the control is not a descendant of it. It is written as `form` on every native control that the component renders. |
| `hint` and `error` of [TextField](../components/text-field.md) | `string`; empty | Paragraphs after the control, in that order. The `error` of [TextField](../components/text-field.md) that the application passes has no role. |
| `required` and `disabled` of [TextField](../components/text-field.md) | `boolean`; `false` | `required` is also inherited from a surrounding `hw-field`. |
| `aria-label`, `aria-labelledby` and `aria-describedby` | `string \| null`; `null` | Forwarded to the native control, or to the fieldset of a group. |
| `aria-invalid` | `boolean`; `false` | Forwarded; `aria-invalid="false"` sets nothing. |
| `value` and `valueChange` of [TextField](../components/text-field.md) | per control | Also written as `[(value)]`. |
| `focused` and `blurred` of [TextField](../components/text-field.md) | Native focus event | Emitted on the native focus and blur of a single control. A group such as `hw-radio-group` or `hw-toggle-group` emits them when focus enters and leaves its fieldset, and moving between two options emits nothing. They fire for read-only controls and never for disabled ones. |

The `focus` and `blur` listeners written on the host never fire, because the native events do not bubble: use the outputs `focused` and `blurred` of [TextField](../components/text-field.md). The package cannot set the native attributes `enterkeyhint`, `autocapitalize`, `spellcheck`, `list`, `title` and `tabindex` on a Hawiyah control; for those, write a native input with the class `hw-input` inside an `hw-field`.

State other than the value has no controlled-only mode in Angular. This applies to states such as `open` of the [Dialog](../components/dialog.md), `visible` of the [PasswordField](../components/password-field.md), `expanded` of the [TreeView](../components/tree-view.md), and `sortKey` and `sortDirection` of the [DataTable](../components/data-table.md). An input written once is the initial state, and the component applies a change that the reader makes and reports it through an output named after the state with the ending Change, such as `openChange` of the [Dialog](../components/dialog.md). Bind the state with `[(open)]` to keep a field of the application in step; to veto a change, write the previous value back in the handler of the output.

### Attributes on wrapper hosts

A value control is a wrapper element around the native control it renders. The attributes `aria-label`, `aria-labelledby`, `aria-describedby` and `aria-invalid` written on the host are inputs of those names. They are forwarded to the native control (the fieldset of a group), removed from the host, and present on the native control in the server markup. Write them as attributes or bind them as `[aria-label]="expression"`; `[attr.aria-label]` on a wrapper host is not supported. The `id`, `class` and `style` of the host stay on the host, and the native control keeps the identifier of `controlId` of [TextField](../components/text-field.md), so no identifier is duplicated. The hosts of form controls are block boxes, except `hw-toggle-group`, which generates no box (`display: contents`) so that its fieldset is the flex or grid item, and `hidden` on a host keeps working.

```html title="src/app/names.html"
<hw-text-field aria-label="Full name" />
<hw-select [aria-label]="selectName" aria-describedby="note" [options]="cities" />
```

A control is named, in this order, by `aria-label`, by `aria-labelledby`, by the label of a surrounding `hw-field`, or by its own `label`. The `label` input is text that a component requires only where it cannot be used without a name and none of the other three is given: `hw-toggle-group`, `hw-search-field` and `hw-file-dropzone` then render no legend or label and report the missing text once in development.

### Field

`hw-field` renders a `div` with the class `hw-field`, a label whose `for` names the control, the projected control, and the hint and error paragraphs. A Hawiyah value control declared inside it takes the identifier of the field and is labelled, described, required and invalid through the field, so it needs no `label`, `controlId` or `required` of its own, as [Field](../components/field.md) shows.

```html title="src/app/applicant.html"
<hw-field label="Full name" hint="As written on the identity document" [error]="nameError" required>
  <hw-text-field name="name" [(value)]="name" />
</hw-field>
```

The field reaches controls declared in the same template as the `hw-field`, not controls inside the view of another component. A native control is bound through a template reference variable that exposes the state of the field.

```html title="src/app/city-native.html"
<hw-field #f label="City" hint="City of residence" [error]="cityError" required>
  <select class="hw-select" [id]="f.controlId" [required]="f.required"
    [attr.aria-describedby]="f.descriptionIds" [attr.aria-invalid]="f.invalid ? 'true' : null">
    <option value="riyadh">Riyadh</option>
    <option value="jeddah">Jeddah</option>
  </select>
</hw-field>
```

A control that the application writes reads the same state from the exported `HW_FIELD` token, whose context type is `HwFieldContext`, and injects it with the options optional and host set to true.

## Forms

The value controls implement the value accessor interface of Angular Forms, so they work with `ngModel` and with reactive forms through `formControl` and `formControlName`. Alternatively, a control binds `[(value)]`; the two ways are not bound on the same control. The `error` input of [TextField](../components/text-field.md) presents validation feedback, and the decisions about validity belong to the form.

```ts title="src/app/applicant-form.ts"
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HwButtonDirective, HwTextFieldComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-applicant-form',
  imports: [FormsModule, HwTextFieldComponent, HwButtonDirective],
  template: `
    <form #form="ngForm" (ngSubmit)="save()">
      <hw-text-field label="Full name" name="full-name" autocomplete="name"
        [(ngModel)]="fullName" [required]="true" />
      <button hwButton type="submit">Save</button>
      <button hwButton variant="secondary" type="button" (click)="form.resetForm()">Reset</button>
    </form>
  `,
})
export class ApplicantForm {
  fullName = '';
  save() {
    // The application saves the value here.
  }
}
```

A native reset of a form is a value change that the form makes. With an Angular Forms directive on the control, the form model owns the value: the component changes nothing itself and shows what the model holds, which is what the form directives of Angular write on a reset. Without one, the value returns to the value that the component held after its first inputs, and `valueChange` of [TextField](../components/text-field.md) emits it once, only when it differs from the current value. Angular has no input for a default value. Read-only and disabled controls are reset too, and a default-prevented reset does nothing. A [PasswordField](../components/password-field.md) is hidden again on a reset. To reset from code, call `resetForm()` or the reset method of the form group. To keep a value across a reset, handle the `reset` event of the form and call `preventDefault()`.

### Validation state

A text input sets `aria-invalid="true"` on its native control when the application passes a non-empty `error` text to [TextField](../components/text-field.md) or an explicit `aria-invalid`, or when a surrounding `hw-field` has an error. It is never set because a required control is still empty before a submission. The browser keeps its native constraint validation: on a submission that the browser blocks, the `invalid` event is not default-prevented, so the browser focuses the control and shows its message.

A required control with a visible label shows one marker, a `span` with the class `hw-required-marker` and `aria-hidden` that is the last child of its label, and there is no input for the glyph. The marker is never the only carrier: the text inputs keep the native `required`. Do not write an asterisk into `label` by hand.

## Text inputs

Five components render a native input or textarea element for text, a number or a password. They share the inputs and outputs above together with the rules of [Field](#field) and [Forms](#forms).

Table: The text input components

| Component | Selector | Value | Required text |
| --- | --- | --- | --- |
| `HwTextFieldComponent` | `hw-text-field` | `string` | None; the control needs a name from `label`, `aria-label`, `aria-labelledby` or a surrounding `hw-field`. |
| `HwTextareaComponent` | `hw-textarea` | `string` | None; the same name as the TextField. |
| `HwNumberFieldComponent` | `hw-number-field` | `number \| null` | None; the same name as the TextField. |
| `HwPasswordFieldComponent` | `hw-password-field` | `string` | `showLabel` and `hideLabel` of [PasswordField](../components/password-field.md). |
| `HwSearchFieldComponent` | `hw-search-field` | `string` | `clearLabel` of [SearchField](../components/search-field.md), and a name from `label`, `aria-label`, `aria-labelledby` or a surrounding `hw-field`. |

[TextField](../components/text-field.md) takes the native `type`, `min`, `max`, `step`, `minLength`, `maxLength` and `pattern` where the type supports them. It writes `autocomplete` only when it is given, so the application writes a standard token for the information of the reader, such as `name`. A `type` of `number` still emits a string; [NumberField](../components/number-field.md) holds a number instead, and it emits `null` for an empty input and for text that is not yet a number, while the input keeps what the reader typed. [Textarea](../components/textarea.md) has no default `rows`, so the height comes from the stylesheet and `[rows]="4"` fixes the number of lines. [PasswordField](../components/password-field.md) writes `autocomplete` only when it is given as well, because the application knows whether the field asks for the current password or for a new one, and a value that Angular Forms writes does not change its `visible` state. [SearchField](../components/search-field.md) reports the query through `searched` on Enter when no suggestion is active, needs `searchLabel` when `showSearchButton` is set, and needs `getResultsMessage` when `suggestions` is given.

[TextField](../components/text-field.md) and [NumberField](../components/number-field.md) write a value into the native input only when the model changes from outside, through an input binding, `writeValue` or a form reset, and the input does not already show it, so text that the reader is typing is never rewritten. Typing -5 commits -5. Typing 1e2 commits 100 in a [NumberField](../components/number-field.md) and the string 1e2 in a [TextField](../components/text-field.md).

```ts title="src/app/quantity-form.ts"
import { Component } from '@angular/core';
import { HwNumberFieldComponent, HwTextareaComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-quantity-form',
  imports: [HwNumberFieldComponent, HwTextareaComponent],
  template: `
    <hw-number-field label="Quantity" name="quantity" [min]="1" [max]="10" [(value)]="quantity" />
    <hw-textarea label="Notes" name="notes" [rows]="4" [(value)]="notes" />
  `,
})
export class QuantityForm {
  quantity: number | null = null;
  notes = '';
}
```

## Server rendering and hydration

Every exported component and directive renders with `@angular/platform-server` without throwing and without logging an error, and the result can be hydrated with `provideClientHydration()`. On the server the components emit markup only. Overflow measurement, content navigation tracking, accordion motion and document-level listeners start in the browser, and the native constraint validation that some components apply through `setCustomValidity` is applied in the browser.

The `required` attribute, the `aria-invalid` that follows from `error` of [TextField](../components/text-field.md), and the messages are in the server markup, and so are the forwarded `aria-label`, `aria-labelledby`, `aria-describedby` and `aria-invalid` on the native control. No reset, focus or invalid handling runs on the server. State that only an interaction produces starts empty on both sides. A [Dialog](../components/dialog.md), a [Drawer](../components/drawer.md) and the dialog of a [DatePicker](../components/date-picker.md) are rendered closed on the server, and the browser opens a dialog that is open by default during view initialization. A [CopyButton](../components/copy-button.md) is rendered idle and reads no `navigator`, starts no timer and calls no `text` function until the reader activates it.

Generated identifiers come from one injectable source for each application, `HwIdSource`, which the root injector provides. The server render and the hydration of a page create their components in the same order, so they produce the same identifiers, and two server renders of a page produce identical markup. Applications that share a document set the application identifier of Angular, which becomes part of every generated identifier. An identifier that the application passes, such as `controlId` of [TextField](../components/text-field.md), always wins.

The packaged links inside a page, such as the skip links of [AppShell](../components/app-shell.md) and the links of [ContentNavigation](../components/content-navigation.md), render as the bare fragment on the server and on the first client render, and the browser binds them from the first interaction so that they resolve under a `base` element. A calendar bound through `ngModel` rebuilds its day grid once after hydration, because the model directive of Angular Forms delivers its value in a microtask after the first render; `[(value)]` and reactive forms do not.

The tests of the package render every export on the server and hydrate the result in a simulated DOM, and the README states that they do not replace a production Angular CLI build checked in a browser.

## Further reading

The pages of the components state the inputs and outputs of each component in the Angular table of their API section. The guide [Getting started](./getting-started.md) shows the stylesheet and the language attributes for the four ways of use, and [Button](../components/button.md) is the first component page.
