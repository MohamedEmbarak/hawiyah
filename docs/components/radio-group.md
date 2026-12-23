# RadioGroup

RadioGroup asks for one choice from a visible list of options. It renders native radio inputs in a `fieldset` whose legend states the question, and each option can carry a description.

## Example

Use RadioGroup for a few options that the reader compares before choosing one. For a long list use [Select](./select.md), or [Combobox](./combobox.md) where a search helps. [ToggleGroup](./toggle-group.md) shows two or three options of a word or two as joined segments. For more than one choice use [CheckboxGroup](./checkbox-group.md). [Radio](./radio.md) is a single option, for a layout that the application writes itself.

The label asks the question, and each option is one answer. The value of the group is the `value` of the chosen option, or the empty string while nothing is chosen. A form submits it under `name`, and it submits nothing for a group without a choice.

A reader can change a choice but not take it back, so the options of an optional question include an answer such as "No preference".

```html live example=basic static
<fieldset class="hw-field hw-radio-group" id="basic-delivery" data-hw="radio-group" data-orientation="vertical" aria-describedby="basic-delivery-hint">
  <legend class="hw-label">How would you like to receive the document?</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="basic-delivery-0"><input class="hw-radio" id="basic-delivery-0" name="delivery" type="radio" value="wallet">In the digital wallet</label>
    <label class="hw-choice" for="basic-delivery-1"><input class="hw-radio" id="basic-delivery-1" name="delivery" type="radio" value="post">By post</label>
    <label class="hw-choice" for="basic-delivery-2"><input class="hw-radio" id="basic-delivery-2" name="delivery" type="radio" value="branch">At a branch</label>
  </div>
  <p class="hw-hint" id="basic-delivery-hint">You can change this until the document is printed.</p>
</fieldset>
```

```tsx live example=basic
<RadioGroup
  label="How would you like to receive the document?"
  name="delivery"
  hint="You can change this until the document is printed."
  options={[
    { value: 'wallet', label: 'In the digital wallet' },
    { value: 'post', label: 'By post' },
    { value: 'branch', label: 'At a branch' },
  ]}
/>
```

```vue live example=basic
<RadioGroup
  label="How would you like to receive the document?"
  name="delivery"
  hint="You can change this until the document is printed."
  :options="[
    { value: 'wallet', label: 'In the digital wallet' },
    { value: 'post', label: 'By post' },
    { value: 'branch', label: 'At a branch' },
  ]"
/>
```

```ts live example=basic framework=angular
template: `<hw-radio-group
  label="How would you like to receive the document?"
  name="delivery"
  hint="You can change this until the document is printed."
  [options]="[
    { value: 'wallet', label: 'In the digital wallet' },
    { value: 'post', label: 'By post' },
    { value: 'branch', label: 'At a branch' },
  ]"
/>`
```

## Variants and states

### Descriptions

`description` explains an option in a second line. The label stays the name of the option, and `aria-describedby` connects the description with it.

An option with `disabled` cannot be chosen. It takes no focus, and its text is muted, so the hint of the group states the reason.

```html live example=descriptions static
<fieldset class="hw-field hw-radio-group" id="descriptions-speed" data-hw="radio-group" data-orientation="vertical" aria-describedby="descriptions-speed-hint">
  <legend class="hw-label">How soon do you need the document?</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="descriptions-speed-0">
      <input class="hw-radio" id="descriptions-speed-0" name="speed" type="radio" value="standard" aria-labelledby="descriptions-speed-0-label" aria-describedby="descriptions-speed-0-description">
      <span id="descriptions-speed-0-label">Standard</span><span class="hw-choice-description" id="descriptions-speed-0-description">Ready within five working days.</span>
    </label>
    <label class="hw-choice" for="descriptions-speed-1">
      <input class="hw-radio" id="descriptions-speed-1" name="speed" type="radio" value="express" aria-labelledby="descriptions-speed-1-label" aria-describedby="descriptions-speed-1-description">
      <span id="descriptions-speed-1-label">Express</span><span class="hw-choice-description" id="descriptions-speed-1-description">Ready on the next working day, for an additional fee.</span>
    </label>
    <label class="hw-choice" for="descriptions-speed-2">
      <input class="hw-radio" id="descriptions-speed-2" name="speed" type="radio" value="same-day" aria-labelledby="descriptions-speed-2-label" aria-describedby="descriptions-speed-2-description" disabled>
      <span id="descriptions-speed-2-label">Same day</span><span class="hw-choice-description" id="descriptions-speed-2-description">Ready today, for a higher fee.</span>
    </label>
  </div>
  <p class="hw-hint" id="descriptions-speed-hint">Same-day requests close at 12:00.</p>
</fieldset>
```

```tsx live example=descriptions
<RadioGroup
  label="How soon do you need the document?"
  name="speed"
  hint="Same-day requests close at 12:00."
  options={[
    { value: 'standard', label: 'Standard', description: 'Ready within five working days.' },
    { value: 'express', label: 'Express', description: 'Ready on the next working day, for an additional fee.' },
    { value: 'same-day', label: 'Same day', description: 'Ready today, for a higher fee.', disabled: true },
  ]}
/>
```

```vue live example=descriptions
<RadioGroup
  label="How soon do you need the document?"
  name="speed"
  hint="Same-day requests close at 12:00."
  :options="[
    { value: 'standard', label: 'Standard', description: 'Ready within five working days.' },
    { value: 'express', label: 'Express', description: 'Ready on the next working day, for an additional fee.' },
    { value: 'same-day', label: 'Same day', description: 'Ready today, for a higher fee.', disabled: true },
  ]"
/>
```

```ts live example=descriptions framework=angular
template: `<hw-radio-group
  label="How soon do you need the document?"
  name="speed"
  hint="Same-day requests close at 12:00."
  [options]="[
    { value: 'standard', label: 'Standard', description: 'Ready within five working days.' },
    { value: 'express', label: 'Express', description: 'Ready on the next working day, for an additional fee.' },
    { value: 'same-day', label: 'Same day', description: 'Ready today, for a higher fee.', disabled: true },
  ]"
/>`
```

### Side by side

`orientation="horizontal"` places the options beside each other and wraps them where the space ends. Use it for a few short labels: options with a description are easier to compare below each other.

This group starts with a choice, which is `defaultValue` in React and Vue, `value` in Angular and `checked` in the markup. Start without one where the application cannot know the answer.

```html live example=horizontal static differences=radio-group-adapter-attributes
<fieldset class="hw-field hw-radio-group" id="horizontal-language" data-hw="radio-group" data-orientation="horizontal">
  <legend class="hw-label">Language of the document</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="horizontal-language-0"><input class="hw-radio" id="horizontal-language-0" name="language" type="radio" value="ar" checked>Arabic</label>
    <label class="hw-choice" for="horizontal-language-1"><input class="hw-radio" id="horizontal-language-1" name="language" type="radio" value="en">English</label>
    <label class="hw-choice" for="horizontal-language-2"><input class="hw-radio" id="horizontal-language-2" name="language" type="radio" value="both">Arabic and English</label>
  </div>
</fieldset>
```

```tsx live example=horizontal
<RadioGroup
  label="Language of the document"
  name="language"
  orientation="horizontal"
  defaultValue="ar"
  options={[
    { value: 'ar', label: 'Arabic' },
    { value: 'en', label: 'English' },
    { value: 'both', label: 'Arabic and English' },
  ]}
/>
```

```vue live example=horizontal
<RadioGroup
  label="Language of the document"
  name="language"
  orientation="horizontal"
  default-value="ar"
  :options="[
    { value: 'ar', label: 'Arabic' },
    { value: 'en', label: 'English' },
    { value: 'both', label: 'Arabic and English' },
  ]"
/>
```

```ts live example=horizontal framework=angular
template: `<hw-radio-group
  label="Language of the document"
  name="language"
  orientation="horizontal"
  value="ar"
  [options]="[
    { value: 'ar', label: 'Arabic' },
    { value: 'en', label: 'English' },
    { value: 'both', label: 'Arabic and English' },
  ]"
/>`
```

### Required

A required group shows a marker after its label. When nothing is chosen, the browser stops the submission, moves focus to the first available option and shows its own message, in the language of the browser.

An application that checks the form itself passes its message to `error`, as [the form of ErrorSummary](./error-summary.md#after-a-submission) does.

```html live example=required static
<fieldset class="hw-field hw-radio-group" id="required-moved" data-hw="radio-group" data-orientation="vertical">
  <legend class="hw-label">Has the establishment changed its address this year?<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="required-moved-0"><input class="hw-radio" id="required-moved-0" name="moved" type="radio" value="yes" required>Yes</label>
    <label class="hw-choice" for="required-moved-1"><input class="hw-radio" id="required-moved-1" name="moved" type="radio" value="no" required>No</label>
  </div>
</fieldset>
```

```tsx live example=required
<RadioGroup
  label="Has the establishment changed its address this year?"
  name="moved"
  required
  options={[
    { value: 'yes', label: 'Yes' },
    { value: 'no', label: 'No' },
  ]}
/>
```

```vue live example=required
<RadioGroup
  label="Has the establishment changed its address this year?"
  name="moved"
  required
  :options="[
    { value: 'yes', label: 'Yes' },
    { value: 'no', label: 'No' },
  ]"
/>
```

```ts live example=required framework=angular
template: `<hw-radio-group
  label="Has the establishment changed its address this year?"
  name="moved"
  [required]="true"
  [options]="[
    { value: 'yes', label: 'Yes' },
    { value: 'no', label: 'No' },
  ]"
/>`
```

### Error from the application

`error` shows what the application found, such as a choice that is no longer available. It marks the group as invalid and stays until the application removes it. State the problem and how to correct it.

```html live example=error static differences=radio-group-adapter-attributes
<fieldset class="hw-field hw-radio-group" id="error-appointment" data-hw="radio-group" data-orientation="vertical" aria-describedby="error-appointment-error" aria-invalid="true">
  <legend class="hw-label">Time of the appointment</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="error-appointment-0"><input class="hw-radio" id="error-appointment-0" name="appointment" type="radio" value="morning">Morning</label>
    <label class="hw-choice" for="error-appointment-1"><input class="hw-radio" id="error-appointment-1" name="appointment" type="radio" value="evening" checked>Evening</label>
  </div>
  <p class="hw-error" id="error-appointment-error">No evening appointments are left. Choose the morning.</p>
</fieldset>
```

```tsx live example=error
<RadioGroup
  label="Time of the appointment"
  name="appointment"
  defaultValue="evening"
  error="No evening appointments are left. Choose the morning."
  options={[
    { value: 'morning', label: 'Morning' },
    { value: 'evening', label: 'Evening' },
  ]}
/>
```

```vue live example=error
<RadioGroup
  label="Time of the appointment"
  name="appointment"
  default-value="evening"
  error="No evening appointments are left. Choose the morning."
  :options="[
    { value: 'morning', label: 'Morning' },
    { value: 'evening', label: 'Evening' },
  ]"
/>
```

```ts live example=error framework=angular
template: `<hw-radio-group
  label="Time of the appointment"
  name="appointment"
  value="evening"
  error="No evening appointments are left. Choose the morning."
  [options]="[
    { value: 'morning', label: 'Morning' },
    { value: 'evening', label: 'Evening' },
  ]"
/>`
```

### Read-only

A read-only group shows a choice that the reader cannot change. It stays in the tab order, and the form submits its value. The hint states why the choice is fixed.

```html live example=readonly static differences=radio-group-adapter-attributes
<fieldset class="hw-field hw-radio-group" id="readonly-priority" data-hw="radio-group" data-orientation="vertical" data-hw-readonly="true" aria-describedby="readonly-priority-hint">
  <legend class="hw-label">Priority of the request</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="readonly-priority-0"><input class="hw-radio" id="readonly-priority-0" name="priority" type="radio" value="normal" checked readonly aria-disabled="true">Normal</label>
    <label class="hw-choice" for="readonly-priority-1"><input class="hw-radio" id="readonly-priority-1" name="priority" type="radio" value="urgent" readonly aria-disabled="true">Urgent</label>
  </div>
  <p class="hw-hint" id="readonly-priority-hint">Set by the reviewer.</p>
</fieldset>
```

```tsx live example=readonly
<RadioGroup
  label="Priority of the request"
  name="priority"
  defaultValue="normal"
  readOnly
  hint="Set by the reviewer."
  options={[
    { value: 'normal', label: 'Normal' },
    { value: 'urgent', label: 'Urgent' },
  ]}
/>
```

```vue live example=readonly
<RadioGroup
  label="Priority of the request"
  name="priority"
  default-value="normal"
  readonly
  hint="Set by the reviewer."
  :options="[
    { value: 'normal', label: 'Normal' },
    { value: 'urgent', label: 'Urgent' },
  ]"
/>
```

```ts live example=readonly framework=angular
template: `<hw-radio-group
  label="Priority of the request"
  name="priority"
  value="normal"
  [readOnly]="true"
  hint="Set by the reviewer."
  [options]="[
    { value: 'normal', label: 'Normal' },
    { value: 'urgent', label: 'Urgent' },
  ]"
/>`
```

### Disabled

A disabled group leaves the tab order and submits nothing. The hint states when an option can be chosen.

```html live example=disabled static
<fieldset class="hw-field hw-radio-group" id="disabled-payment" data-hw="radio-group" data-orientation="vertical" aria-describedby="disabled-payment-hint" disabled>
  <legend class="hw-label">Method of payment</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="disabled-payment-0"><input class="hw-radio" id="disabled-payment-0" name="payment" type="radio" value="card" disabled>Bank card</label>
    <label class="hw-choice" for="disabled-payment-1"><input class="hw-radio" id="disabled-payment-1" name="payment" type="radio" value="transfer" disabled>Bank transfer</label>
  </div>
  <p class="hw-hint" id="disabled-payment-hint">Available after the request is approved.</p>
</fieldset>
```

```tsx live example=disabled
<RadioGroup
  label="Method of payment"
  name="payment"
  disabled
  hint="Available after the request is approved."
  options={[
    { value: 'card', label: 'Bank card' },
    { value: 'transfer', label: 'Bank transfer' },
  ]}
/>
```

```vue live example=disabled
<RadioGroup
  label="Method of payment"
  name="payment"
  disabled
  hint="Available after the request is approved."
  :options="[
    { value: 'card', label: 'Bank card' },
    { value: 'transfer', label: 'Bank transfer' },
  ]"
/>
```

```ts live example=disabled framework=angular
template: `<hw-radio-group
  label="Method of payment"
  name="payment"
  [disabled]="true"
  hint="Available after the request is approved."
  [options]="[
    { value: 'card', label: 'Bank card' },
    { value: 'transfer', label: 'Bank transfer' },
  ]"
/>`
```

### Hidden label

`labelHidden` hides the legend where a heading above the group shows the same question. The legend stays the name of the group for a screen reader. The marker of a required group is hidden with it, so the heading or the hint then states that an answer is required.

```html live example=hidden-label static
<div class="hw-stack">
  <h3>Who is the request for?</h3>
  <fieldset class="hw-field hw-radio-group" id="hidden-label-applicant" data-hw="radio-group" data-orientation="vertical">
    <legend class="hw-label hw-sr-only">Who is the request for?</legend>
    <div class="hw-choice-list">
      <label class="hw-choice" for="hidden-label-applicant-0"><input class="hw-radio" id="hidden-label-applicant-0" name="applicant" type="radio" value="self">For me</label>
      <label class="hw-choice" for="hidden-label-applicant-1"><input class="hw-radio" id="hidden-label-applicant-1" name="applicant" type="radio" value="family">For a member of my family</label>
      <label class="hw-choice" for="hidden-label-applicant-2"><input class="hw-radio" id="hidden-label-applicant-2" name="applicant" type="radio" value="employee">For an employee</label>
    </div>
  </fieldset>
</div>
```

```tsx live example=hidden-label
<div className="hw-stack">
  <h3>Who is the request for?</h3>
  <RadioGroup
    label="Who is the request for?"
    labelHidden
    name="applicant"
    options={[
      { value: 'self', label: 'For me' },
      { value: 'family', label: 'For a member of my family' },
      { value: 'employee', label: 'For an employee' },
    ]}
  />
</div>
```

```vue live example=hidden-label
<div class="hw-stack">
  <h3>Who is the request for?</h3>
  <RadioGroup
    label="Who is the request for?"
    label-hidden
    name="applicant"
    :options="[
      { value: 'self', label: 'For me' },
      { value: 'family', label: 'For a member of my family' },
      { value: 'employee', label: 'For an employee' },
    ]"
  />
</div>
```

```ts live example=hidden-label framework=angular
template: `<div class="hw-stack">
  <h3>Who is the request for?</h3>
  <hw-radio-group
    label="Who is the request for?"
    [labelHidden]="true"
    name="applicant"
    [options]="[
      { value: 'self', label: 'For me' },
      { value: 'family', label: 'For a member of my family' },
      { value: 'employee', label: 'For an employee' },
    ]"
  />
</div>`
```

## API

### JavaScript

Table: Options of createRadioGroup

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | `false` | — |
| `value` | `string` | `false` | — |
| `onValueChange` | `(value: string) => void` | `false` | — |

`createRadioGroup(root, options)` takes a `fieldset` with native radio inputs, and `enhance()` creates the same controller for `data-hw="radio-group"`. The markup supplies the legend, the options, the hint and the error, whose ids stand in `aria-describedby` of the `fieldset`. The radio of an option with a description names its two texts in `aria-labelledby` and `aria-describedby`. `data-orientation` places the options.

`name`, `form`, `required` and `disabled` are attributes of the radios, and `disabled` on the `fieldset` disables all of them. Radios without a `name` take the id of the root. `data-hw-readonly="true"` on the root makes the group read-only. The controller follows a later change of `disabled` and of `data-hw-readonly`. Before a radio is added or removed, destroy the controller, and create it again afterwards.

`label` names a group without a legend, `aria-label` or `aria-labelledby`; it is also read from `data-hw-label`. `value` replaces the choice of the markup, also after a reset of the form. Without it a reset brings back the radio that is `checked` in the markup.

The root dispatches `hw:change` with the value in `detail.value`, and `onValueChange` receives the same text. The controller returns `value`, `setValue(value)` and `destroy()`, which restores the markup. `setValue` does not report the value it was given; the empty string, or a value that no radio has, clears the group.

### React

Table: Props of RadioGroup

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `label` | `ReactNode` | `false` | — |
| `options` | `readonly Option[]` | `true` | — |
| `labelHidden` | `boolean` | `false` | `false` |
| `orientation` | `'horizontal' \| 'vertical'` | `false` | `'vertical'` |
| `hint` | `ReactNode` | `false` | — |
| `error` | `ReactNode` | `false` | — |
| `required` | `boolean` | `false` | — |
| `readOnly` | `boolean` | `false` | — |
| `value` | `string` | `false` | — |
| `defaultValue` | `string` | `false` | `''` |
| `onValueChange` | `(value: string) => void` | `false` | — |

RadioGroup holds a string. Use `value` with `onValueChange` for a controlled group, or `defaultValue` for an uncontrolled one. A reset of the form returns to `defaultValue` and reports it when the value changes. This holds for a controlled group as well: without `defaultValue` a reset clears it.

`options` takes entries of the type `Option`: a `value` that occurs once in the group, a `label` and, where needed, a `description` and `disabled`.

`label` is required unless `aria-label` or `aria-labelledby` names the group. A surrounding [Field](./field.md) names the group as well; the type still asks for the prop, so write `label={undefined}` there. `label`, `hint` and `error` are renderable content.

`name` and `form` reach the radios, which share the id of the group where `name` is not given. The other attributes of a native `fieldset`, such as `id`, `className` and `disabled`, and `ref` reach the `fieldset`. Each radio takes the id of the group with a hyphen and the index of its option, counted from 0.

### Vue

Table: Props, events and slots of RadioGroup

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `modelValue` | prop | `string` | `false` | — |
| `defaultValue` | prop | `string` | `false` | `''` |
| `options` | prop | `readonly Option[]` | `true` | — |
| `labelHidden` | prop | `boolean` | `false` | `false` |
| `orientation` | prop | `'horizontal' \| 'vertical'` | `false` | `'vertical'` |
| `name` | prop | `string` | `false` | — |
| `form` | prop | `string` | `false` | — |
| `disabled` | prop | `boolean` | `false` | `false` |
| `readonly` | prop | `boolean` | `false` | `false` |
| `label` | prop | `string` | `false` | — |
| `hint` | prop | `string` | `false` | — |
| `error` | prop | `string` | `false` | — |
| `required` | prop | `boolean` | `false` | — |
| `update:modelValue` | event | `(value: string) => void` | `false` | — |

`v-model` binds the string, and `defaultValue` sets the initial choice of an uncontrolled group. `update:modelValue` reports every change. A reset of the form returns to `defaultValue`, also with `v-model`: without it a reset clears the group. An `Option` has the fields that React describes.

`label` is required unless `aria-label`, `aria-labelledby` or a surrounding [Field](./field.md) names the group. Attributes such as `id` and `class` reach the `fieldset`. Each radio takes the id of the group with a hyphen and the index of its option, and where `name` is not given the radios share the id of the group as their name. The component renders no slot and exposes no member.

### Angular

Table: Inputs, outputs and content of hw-radio-group

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `controlId` | input | `string \| null \| undefined` | `false` | — |
| `label` | input | `string` | `false` | `''` |
| `name` | input | `string` | `false` | `''` |
| `hint` | input | `string` | `false` | `''` |
| `error` | input | `string` | `false` | `''` |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `aria-invalid` | input | `boolean` | `false` | `false` |
| `form` | input | `string \| null` | `false` | `null` |
| `required` | input | `boolean` | `false` | — |
| `disabled` | input | `boolean` | `false` | `false` |
| `value` | input | `string` | `false` | `''` |
| `options` | input | `readonly Option[]` | `false` | `[]` |
| `readOnly` | input | `boolean` | `false` | `false` |
| `labelHidden` | input | `boolean` | `false` | `false` |
| `orientation` | input | `'horizontal' \| 'vertical'` | `false` | `'vertical'` |
| `valueChange` | output | `string` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |

`HwRadioGroupComponent` (`hw-radio-group`) holds the string. Bind `[(value)]`, or use the component as a form control with `ngModel` or `formControl`. A reset of the form returns to the choice that the group had at the start; with Angular Forms the form model decides. An `Option` has the fields that React describes.

`label` is required unless `aria-label`, `aria-labelledby` or a surrounding `hw-field` names the group. These attributes, `aria-describedby` and `aria-invalid` are written on `hw-radio-group` and reach the `fieldset`. `controlId` sets the id of the `fieldset`. Each radio takes it with a hyphen and the index of its option, and a group without `name` uses it as its name. Without `controlId` the group takes the id of the surrounding `hw-field`, or a generated one.

`focused` and `blurred` are emitted when focus enters and leaves the group, not when it moves between its options.

Angular Forms turns off the validation of the browser for its forms, so a required group does not stop the submission there. Beside `ngModel` or `formControl`, `required` is a rule of the form model instead, and a group without a choice has the error `required`. The application reads it and passes its message to `error`:

```ts title="delivery-form.ts"
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { HwButtonDirective, HwRadioGroupComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-delivery-form',
  imports: [HwButtonDirective, HwRadioGroupComponent, ReactiveFormsModule],
  template: `
    <form class="hw-stack" [formGroup]="form" (ngSubmit)="send()">
      <hw-radio-group formControlName="delivery" required label="How would you like to receive the document?" [options]="options" [error]="error" />
      <div class="hw-inline">
        <button hwButton type="submit">Send the request</button>
      </div>
    </form>
  `,
})
export class DeliveryFormComponent {
  readonly options = [
    { value: 'post', label: 'By post' },
    { value: 'branch', label: 'At a branch' },
  ];
  readonly delivery = new FormControl('', { nonNullable: true });
  readonly form = new FormGroup({ delivery: this.delivery });

  get error(): string {
    return this.delivery.touched && this.delivery.hasError('required') ? 'Choose how you would like to receive the document.' : '';
  }

  send(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    // The application sends the answers here.
  }
}
```

## Accessibility

The group is a native `fieldset` named by its legend, and each option is a native radio input inside its label, so the browser provides the roles, the selection and the keys. The label and the description of an option are one click target.

Table: Keyboard interaction of RadioGroup

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus to the chosen option, or to the first available one while nothing is chosen, and then out of the group. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves focus to the chosen option, or to an available one while nothing is chosen, and then out of the group. |
| <kbd>Down Arrow</kbd>, <kbd>Up Arrow</kbd> | Moves focus to the next or the previous available option and chooses it. |
| <kbd>Right Arrow</kbd>, <kbd>Left Arrow</kbd> | Moves focus to a neighbouring available option and chooses it. |
| <kbd>Space</kbd> | Chooses the option that has focus. |

- The hint and the error describe the group through `aria-describedby`. The error is text, and the edge of every option shows it as well. It has no role, so after a submission the application moves focus to an option of the group or to [ErrorSummary](./error-summary.md), whose link leads to the chosen option, or to the first available one.
- A required group without a choice is marked `aria-invalid="true"` after a failed submission only, until an option is chosen or the form is reset.
- Every radio of a read-only group carries `aria-disabled="true"` and can still take focus. A click, an arrow key and <kbd>Space</kbd> leave the choice as it is.
- With enlarged text or in a narrow container a long label wraps, and its circle stays beside the first line.

## RTL and localisation

RadioGroup has no built-in text: the application writes the question, the options, the hint and the error in the language of the page. The circle stands at the start of its label, which is the right side in Arabic, and options beside each other follow the direction of the page.

- In right-to-left text browsers differ: some take <kbd>Left Arrow</kbd> as the next option, others <kbd>Right Arrow</kbd>. <kbd>Down Arrow</kbd> leads to the next option in both directions.
- The application stores the `value` of an option, which is the same in every language, and translates its `label` and its `description` only.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of RadioGroup; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The 20px control, its hover halo, its dot and the look of disabled and read-only options are mapped to the supplied Platforms Code style sheet in the [choice notes](../nic-choices.md), with the confidence of each mapping. The outline of the focus is an adaptation.
- The label, the hint and the error use the styles of form fields that the [input notes](../nic-inputs.md) map.
- The [choice notes](../nic-choices.md) describe single controls. The description of an option, the options beside each other and the edge that marks an error on each option are decisions of Hawiyah.
