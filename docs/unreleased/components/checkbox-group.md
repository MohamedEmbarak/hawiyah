# CheckboxGroup

CheckboxGroup asks for any number of choices from a visible list of options. It renders native checkboxes in a `fieldset` whose legend states the question, and it can require at least one choice.

## Example

Use CheckboxGroup for a few options that the reader sees together. For a long list that needs a filter use [MultiSelect](./multi-select.md), and for exactly one choice [RadioGroup](./radio-group.md). For one statement that the reader accepts use [Checkbox](./checkbox.md), and for a setting that takes effect at once [Switch](./switch.md).

The label asks the question. The hint says how many answers are possible, because the list alone does not tell. The value of the group is a list with the `value` of each chosen option, in the order of the options and not of the clicks.

A form submits one entry under `name` for each chosen option. The name is not generated: a group without one submits nothing.

```html live example=basic static
<fieldset class="hw-field hw-checkbox-group" id="basic-documents" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="basic-documents-hint">
  <legend class="hw-label">Which documents do you need?</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="basic-documents-0"><input class="hw-checkbox" id="basic-documents-0" name="documents" type="checkbox" value="family">Family record</label>
    <label class="hw-choice" for="basic-documents-1"><input class="hw-checkbox" id="basic-documents-1" name="documents" type="checkbox" value="residence">Proof of residence</label>
    <label class="hw-choice" for="basic-documents-2"><input class="hw-checkbox" id="basic-documents-2" name="documents" type="checkbox" value="employment">Employment letter</label>
  </div>
  <p class="hw-hint" id="basic-documents-hint">Choose all that you need.</p>
</fieldset>
```

```tsx live example=basic
<CheckboxGroup
  label="Which documents do you need?"
  name="documents"
  hint="Choose all that you need."
  options={[
    { value: 'family', label: 'Family record' },
    { value: 'residence', label: 'Proof of residence' },
    { value: 'employment', label: 'Employment letter' },
  ]}
/>
```

```vue live example=basic
<CheckboxGroup
  label="Which documents do you need?"
  name="documents"
  hint="Choose all that you need."
  :options="[
    { value: 'family', label: 'Family record' },
    { value: 'residence', label: 'Proof of residence' },
    { value: 'employment', label: 'Employment letter' },
  ]"
/>
```

```ts live example=basic framework=angular
template: `<hw-checkbox-group
  label="Which documents do you need?"
  name="documents"
  hint="Choose all that you need."
  [options]="[
    { value: 'family', label: 'Family record' },
    { value: 'residence', label: 'Proof of residence' },
    { value: 'employment', label: 'Employment letter' },
  ]"
/>`
```

## Variants and states

### Descriptions

`description` explains an option in a second line. The label stays the name of the option, and `aria-describedby` connects the description with it.

An option with `disabled` cannot be chosen. It takes no focus, and its text is muted, so the hint of the group states the reason.

```html live example=descriptions static
<fieldset class="hw-field hw-checkbox-group" id="descriptions-contact" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="descriptions-contact-hint">
  <legend class="hw-label">How may the office contact you?</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="descriptions-contact-0">
      <input class="hw-checkbox" id="descriptions-contact-0" name="contact" type="checkbox" value="email" aria-labelledby="descriptions-contact-0-label" aria-describedby="descriptions-contact-0-description">
      <span id="descriptions-contact-0-label">By email</span><span class="hw-choice-description" id="descriptions-contact-0-description">The decision is attached as a PDF file.</span>
    </label>
    <label class="hw-choice" for="descriptions-contact-1">
      <input class="hw-checkbox" id="descriptions-contact-1" name="contact" type="checkbox" value="sms" aria-labelledby="descriptions-contact-1-label" aria-describedby="descriptions-contact-1-description">
      <span id="descriptions-contact-1-label">By text message</span><span class="hw-choice-description" id="descriptions-contact-1-description">A short notice when the status of the request changes.</span>
    </label>
    <label class="hw-choice" for="descriptions-contact-2">
      <input class="hw-checkbox" id="descriptions-contact-2" name="contact" type="checkbox" value="phone" aria-labelledby="descriptions-contact-2-label" aria-describedby="descriptions-contact-2-description" disabled>
      <span id="descriptions-contact-2-label">By phone</span><span class="hw-choice-description" id="descriptions-contact-2-description">A call during working hours.</span>
    </label>
  </div>
  <p class="hw-hint" id="descriptions-contact-hint">Choose any that suit you. Calls need a phone number in your profile.</p>
</fieldset>
```

```tsx live example=descriptions
<CheckboxGroup
  label="How may the office contact you?"
  name="contact"
  hint="Choose any that suit you. Calls need a phone number in your profile."
  options={[
    { value: 'email', label: 'By email', description: 'The decision is attached as a PDF file.' },
    { value: 'sms', label: 'By text message', description: 'A short notice when the status of the request changes.' },
    { value: 'phone', label: 'By phone', description: 'A call during working hours.', disabled: true },
  ]}
/>
```

```vue live example=descriptions
<CheckboxGroup
  label="How may the office contact you?"
  name="contact"
  hint="Choose any that suit you. Calls need a phone number in your profile."
  :options="[
    { value: 'email', label: 'By email', description: 'The decision is attached as a PDF file.' },
    { value: 'sms', label: 'By text message', description: 'A short notice when the status of the request changes.' },
    { value: 'phone', label: 'By phone', description: 'A call during working hours.', disabled: true },
  ]"
/>
```

```ts live example=descriptions framework=angular
template: `<hw-checkbox-group
  label="How may the office contact you?"
  name="contact"
  hint="Choose any that suit you. Calls need a phone number in your profile."
  [options]="[
    { value: 'email', label: 'By email', description: 'The decision is attached as a PDF file.' },
    { value: 'sms', label: 'By text message', description: 'A short notice when the status of the request changes.' },
    { value: 'phone', label: 'By phone', description: 'A call during working hours.', disabled: true },
  ]"
/>`
```

### At least one

`required` asks for at least one choice. When nothing is chosen, the browser stops the submission, moves focus to the first available option and shows `requiredMessage`, which the application writes. The marker after the label does not say how many choices are needed, so the hint does.

HTML has no such rule for checkboxes, so the group checks it itself, and no checkbox carries the native `required`. An option that is chosen but disabled does not count, and the form does not submit it.

```html live example=required static differences=checkbox-group-adapter-attributes
<fieldset class="hw-field hw-checkbox-group" id="required-corrections" data-hw="checkbox-group" data-orientation="vertical" data-hw-required="true" data-hw-required-message="Choose at least one part of the record." aria-describedby="required-corrections-hint">
  <legend class="hw-label">Which parts of the record should be corrected?<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="required-corrections-0"><input class="hw-checkbox" id="required-corrections-0" name="corrections" type="checkbox" value="name">Name</label>
    <label class="hw-choice" for="required-corrections-1"><input class="hw-checkbox" id="required-corrections-1" name="corrections" type="checkbox" value="birth-date">Date of birth</label>
    <label class="hw-choice" for="required-corrections-2"><input class="hw-checkbox" id="required-corrections-2" name="corrections" type="checkbox" value="address">Address</label>
  </div>
  <p class="hw-hint" id="required-corrections-hint">Choose at least one.</p>
</fieldset>
```

```tsx live example=required
<CheckboxGroup
  label="Which parts of the record should be corrected?"
  name="corrections"
  required
  requiredMessage="Choose at least one part of the record."
  hint="Choose at least one."
  options={[
    { value: 'name', label: 'Name' },
    { value: 'birth-date', label: 'Date of birth' },
    { value: 'address', label: 'Address' },
  ]}
/>
```

```vue live example=required
<CheckboxGroup
  label="Which parts of the record should be corrected?"
  name="corrections"
  required
  required-message="Choose at least one part of the record."
  hint="Choose at least one."
  :options="[
    { value: 'name', label: 'Name' },
    { value: 'birth-date', label: 'Date of birth' },
    { value: 'address', label: 'Address' },
  ]"
/>
```

```ts live example=required framework=angular
template: `<hw-checkbox-group
  label="Which parts of the record should be corrected?"
  name="corrections"
  [required]="true"
  requiredMessage="Choose at least one part of the record."
  hint="Choose at least one."
  [options]="[
    { value: 'name', label: 'Name' },
    { value: 'birth-date', label: 'Date of birth' },
    { value: 'address', label: 'Address' },
  ]"
/>`
```

### Side by side

`orientation="horizontal"` places the options beside each other and wraps them where the space ends. Use it for short labels of a similar length.

This group starts with two choices: a list in `defaultValue` in React and Vue and in `value` in Angular, and `checked` in the markup.

```html live example=horizontal static differences=checkbox-group-adapter-attributes
<fieldset class="hw-field hw-checkbox-group" id="horizontal-days" data-hw="checkbox-group" data-orientation="horizontal">
  <legend class="hw-label">On which days can you visit the branch?</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="horizontal-days-0"><input class="hw-checkbox" id="horizontal-days-0" name="days" type="checkbox" value="sunday" checked>Sunday</label>
    <label class="hw-choice" for="horizontal-days-1"><input class="hw-checkbox" id="horizontal-days-1" name="days" type="checkbox" value="monday">Monday</label>
    <label class="hw-choice" for="horizontal-days-2"><input class="hw-checkbox" id="horizontal-days-2" name="days" type="checkbox" value="tuesday" checked>Tuesday</label>
    <label class="hw-choice" for="horizontal-days-3"><input class="hw-checkbox" id="horizontal-days-3" name="days" type="checkbox" value="wednesday">Wednesday</label>
    <label class="hw-choice" for="horizontal-days-4"><input class="hw-checkbox" id="horizontal-days-4" name="days" type="checkbox" value="thursday">Thursday</label>
  </div>
</fieldset>
```

```tsx live example=horizontal
<CheckboxGroup
  label="On which days can you visit the branch?"
  name="days"
  orientation="horizontal"
  defaultValue={['sunday', 'tuesday']}
  options={[
    { value: 'sunday', label: 'Sunday' },
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
  ]}
/>
```

```vue live example=horizontal
<CheckboxGroup
  label="On which days can you visit the branch?"
  name="days"
  orientation="horizontal"
  :default-value="['sunday', 'tuesday']"
  :options="[
    { value: 'sunday', label: 'Sunday' },
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
  ]"
/>
```

```ts live example=horizontal framework=angular
template: `<hw-checkbox-group
  label="On which days can you visit the branch?"
  name="days"
  orientation="horizontal"
  [value]="['sunday', 'tuesday']"
  [options]="[
    { value: 'sunday', label: 'Sunday' },
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
  ]"
/>`
```

### Error from the application

`error` shows what the application found. The group checks no rule except `required`, so the application checks a limit such as two choices, and its server checks it again. The error marks the group as invalid and stays until the application removes it.

```html live example=error static differences=checkbox-group-adapter-attributes
<fieldset class="hw-field hw-checkbox-group" id="error-branches" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="error-branches-hint error-branches-error" aria-invalid="true">
  <legend class="hw-label">Which branches suit you?</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="error-branches-0"><input class="hw-checkbox" id="error-branches-0" name="branches" type="checkbox" value="north" checked>North branch</label>
    <label class="hw-choice" for="error-branches-1"><input class="hw-checkbox" id="error-branches-1" name="branches" type="checkbox" value="centre" checked>Centre branch</label>
    <label class="hw-choice" for="error-branches-2"><input class="hw-checkbox" id="error-branches-2" name="branches" type="checkbox" value="south" checked>South branch</label>
  </div>
  <p class="hw-hint" id="error-branches-hint">Choose up to two.</p>
  <p class="hw-error" id="error-branches-error">Three branches are chosen. Choose no more than two.</p>
</fieldset>
```

```tsx live example=error
<CheckboxGroup
  label="Which branches suit you?"
  name="branches"
  defaultValue={['north', 'centre', 'south']}
  hint="Choose up to two."
  error="Three branches are chosen. Choose no more than two."
  options={[
    { value: 'north', label: 'North branch' },
    { value: 'centre', label: 'Centre branch' },
    { value: 'south', label: 'South branch' },
  ]}
/>
```

```vue live example=error
<CheckboxGroup
  label="Which branches suit you?"
  name="branches"
  :default-value="['north', 'centre', 'south']"
  hint="Choose up to two."
  error="Three branches are chosen. Choose no more than two."
  :options="[
    { value: 'north', label: 'North branch' },
    { value: 'centre', label: 'Centre branch' },
    { value: 'south', label: 'South branch' },
  ]"
/>
```

```ts live example=error framework=angular
template: `<hw-checkbox-group
  label="Which branches suit you?"
  name="branches"
  [value]="['north', 'centre', 'south']"
  hint="Choose up to two."
  error="Three branches are chosen. Choose no more than two."
  [options]="[
    { value: 'north', label: 'North branch' },
    { value: 'centre', label: 'Centre branch' },
    { value: 'south', label: 'South branch' },
  ]"
/>`
```

### Read-only

A read-only group shows choices that the reader cannot change. Its options stay in the tab order, and the form submits the chosen ones. The hint states why the choices are fixed.

```html live example=readonly static differences=checkbox-group-adapter-attributes
<fieldset class="hw-field hw-checkbox-group" id="readonly-checks" data-hw="checkbox-group" data-orientation="vertical" data-hw-readonly="true" aria-describedby="readonly-checks-hint">
  <legend class="hw-label">Completed checks</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="readonly-checks-0"><input class="hw-checkbox" id="readonly-checks-0" name="checks" type="checkbox" value="identity" checked readonly aria-disabled="true">Identity</label>
    <label class="hw-choice" for="readonly-checks-1"><input class="hw-checkbox" id="readonly-checks-1" name="checks" type="checkbox" value="signature" readonly aria-disabled="true">Signature</label>
    <label class="hw-choice" for="readonly-checks-2"><input class="hw-checkbox" id="readonly-checks-2" name="checks" type="checkbox" value="payment" readonly aria-disabled="true">Payment</label>
  </div>
  <p class="hw-hint" id="readonly-checks-hint">Set by the reviewer.</p>
</fieldset>
```

```tsx live example=readonly
<CheckboxGroup
  label="Completed checks"
  name="checks"
  defaultValue={['identity']}
  readOnly
  hint="Set by the reviewer."
  options={[
    { value: 'identity', label: 'Identity' },
    { value: 'signature', label: 'Signature' },
    { value: 'payment', label: 'Payment' },
  ]}
/>
```

```vue live example=readonly
<CheckboxGroup
  label="Completed checks"
  name="checks"
  :default-value="['identity']"
  readonly
  hint="Set by the reviewer."
  :options="[
    { value: 'identity', label: 'Identity' },
    { value: 'signature', label: 'Signature' },
    { value: 'payment', label: 'Payment' },
  ]"
/>
```

```ts live example=readonly framework=angular
template: `<hw-checkbox-group
  label="Completed checks"
  name="checks"
  [value]="['identity']"
  [readOnly]="true"
  hint="Set by the reviewer."
  [options]="[
    { value: 'identity', label: 'Identity' },
    { value: 'signature', label: 'Signature' },
    { value: 'payment', label: 'Payment' },
  ]"
/>`
```

### Disabled

A disabled group leaves the tab order, submits nothing and asks for no choice. The hint states when an option can be chosen.

```html live example=disabled static
<fieldset class="hw-field hw-checkbox-group" id="disabled-services" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="disabled-services-hint" disabled>
  <legend class="hw-label">Additional services</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="disabled-services-0"><input class="hw-checkbox" id="disabled-services-0" name="services" type="checkbox" value="translation" disabled>Translation</label>
    <label class="hw-choice" for="disabled-services-1"><input class="hw-checkbox" id="disabled-services-1" name="services" type="checkbox" value="courier" disabled>Delivery by courier</label>
  </div>
  <p class="hw-hint" id="disabled-services-hint">Available after the document is issued.</p>
</fieldset>
```

```tsx live example=disabled
<CheckboxGroup
  label="Additional services"
  name="services"
  disabled
  hint="Available after the document is issued."
  options={[
    { value: 'translation', label: 'Translation' },
    { value: 'courier', label: 'Delivery by courier' },
  ]}
/>
```

```vue live example=disabled
<CheckboxGroup
  label="Additional services"
  name="services"
  disabled
  hint="Available after the document is issued."
  :options="[
    { value: 'translation', label: 'Translation' },
    { value: 'courier', label: 'Delivery by courier' },
  ]"
/>
```

```ts live example=disabled framework=angular
template: `<hw-checkbox-group
  label="Additional services"
  name="services"
  [disabled]="true"
  hint="Available after the document is issued."
  [options]="[
    { value: 'translation', label: 'Translation' },
    { value: 'courier', label: 'Delivery by courier' },
  ]"
/>`
```

### Hidden label

`labelHidden` hides the legend where a heading above the group shows the same question. The legend stays the name of the group for a screen reader. The marker of a required group is hidden with it, so the heading or the hint then states how many choices are needed.

```html live example=hidden-label static
<div class="hw-stack">
  <h3>Which notices would you like to receive?</h3>
  <fieldset class="hw-field hw-checkbox-group" id="hidden-label-notices" data-hw="checkbox-group" data-orientation="vertical">
    <legend class="hw-label hw-sr-only">Which notices would you like to receive?</legend>
    <div class="hw-choice-list">
      <label class="hw-choice" for="hidden-label-notices-0"><input class="hw-checkbox" id="hidden-label-notices-0" name="notices" type="checkbox" value="decisions">Decisions on my requests</label>
      <label class="hw-choice" for="hidden-label-notices-1"><input class="hw-checkbox" id="hidden-label-notices-1" name="notices" type="checkbox" value="appointments">Reminders of my appointments</label>
      <label class="hw-choice" for="hidden-label-notices-2"><input class="hw-checkbox" id="hidden-label-notices-2" name="notices" type="checkbox" value="services">Changes to the services</label>
    </div>
  </fieldset>
</div>
```

```tsx live example=hidden-label
<div className="hw-stack">
  <h3>Which notices would you like to receive?</h3>
  <CheckboxGroup
    label="Which notices would you like to receive?"
    labelHidden
    name="notices"
    options={[
      { value: 'decisions', label: 'Decisions on my requests' },
      { value: 'appointments', label: 'Reminders of my appointments' },
      { value: 'services', label: 'Changes to the services' },
    ]}
  />
</div>
```

```vue live example=hidden-label
<div class="hw-stack">
  <h3>Which notices would you like to receive?</h3>
  <CheckboxGroup
    label="Which notices would you like to receive?"
    label-hidden
    name="notices"
    :options="[
      { value: 'decisions', label: 'Decisions on my requests' },
      { value: 'appointments', label: 'Reminders of my appointments' },
      { value: 'services', label: 'Changes to the services' },
    ]"
  />
</div>
```

```ts live example=hidden-label framework=angular
template: `<div class="hw-stack">
  <h3>Which notices would you like to receive?</h3>
  <hw-checkbox-group
    label="Which notices would you like to receive?"
    [labelHidden]="true"
    name="notices"
    [options]="[
      { value: 'decisions', label: 'Decisions on my requests' },
      { value: 'appointments', label: 'Reminders of my appointments' },
      { value: 'services', label: 'Changes to the services' },
    ]"
  />
</div>`
```

## API

### JavaScript

Table: Options of createCheckboxGroup

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | `false` | — |
| `value` | `readonly string[]` | `false` | — |
| `required` | `boolean` | `false` | — |
| `requiredMessage` | `string` | `false` | — |
| `onValueChange` | `(value: string[]) => void` | `false` | — |

`createCheckboxGroup(root, options)` takes a `fieldset` with native checkboxes, and `enhance()` creates the same controller for `data-hw="checkbox-group"`. The markup supplies the legend, the options, the hint and the error, whose ids stand in `aria-describedby` of the `fieldset`. The checkbox of an option with a description names its two texts in `aria-labelledby` and `aria-describedby`. `data-orientation` places the options.

`name`, `form` and `disabled` are attributes of the checkboxes, and `disabled` on the `fieldset` disables all of them. `data-hw-readonly="true"` on the root makes the group read-only. The controller follows a later change of `disabled` and of `data-hw-readonly`. Before a checkbox is added or removed, destroy the controller, and create it again afterwards.

`required` and `requiredMessage` are also read from `data-hw-required="true"` and `data-hw-required-message`. `label` names a group without a legend, `aria-label` or `aria-labelledby`; it is also read from `data-hw-label`. `value` replaces the choices of the markup, also after a reset of the form. Without it a reset brings back the checkboxes that are `checked` in the markup.

The root dispatches `hw:change` with the list in `detail.value`, and `onValueChange` receives the same list. The controller returns `value`, `setValue(value)` and `destroy()`, which restores the markup. `setValue` chooses exactly the options of its list and does not report them. It ignores a value that no checkbox has.

### React

Table: Props of CheckboxGroup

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
| `value` | `readonly string[]` | `false` | — |
| `defaultValue` | `readonly string[]` | `false` | `[]` |
| `onValueChange` | `(value: string[]) => void` | `false` | — |
| `requiredMessage` | `string` | `false` | — |

CheckboxGroup holds a list of strings. Use `value` with `onValueChange` for a controlled group, or `defaultValue` for an uncontrolled one. Each call of `onValueChange` receives a new list. A reset of the form returns to `defaultValue` and reports it when the list changes. This holds for a controlled group as well: without `defaultValue` a reset clears it.

`options` takes entries of the type `Option`: a `value` that occurs once in the group, a `label` and, where needed, a `description` and `disabled`. `requiredMessage` is required with `required`.

`label` is required unless `aria-label` or `aria-labelledby` names the group. A surrounding [Field](./field.md) names the group as well; the type still asks for the prop, so write `label={undefined}` there. `label`, `hint` and `error` are renderable content.

`name` and `form` reach the checkboxes. The other attributes of a native `fieldset`, such as `id`, `className` and `disabled`, and `ref` reach the `fieldset`. Each checkbox takes the id of the group with a hyphen and the index of its option, counted from 0.

### Vue

Table: Props, events and slots of CheckboxGroup

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `requiredMessage` | prop | `string` | `false` | — |
| `modelValue` | prop | `readonly string[]` | `false` | — |
| `defaultValue` | prop | `readonly string[]` | `false` | — |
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
| `update:modelValue` | event | `(value: string[]) => void` | `false` | — |

`v-model` binds the list, and `defaultValue` sets the initial choices of an uncontrolled group, which has none unless it is set. `update:modelValue` reports every change with a new list. A reset of the form returns to `defaultValue`, also with `v-model`: without it a reset clears the group. An `Option` has the fields that React describes. `requiredMessage` is required with `required`.

`label` is required unless `aria-label`, `aria-labelledby` or a surrounding [Field](./field.md) names the group. Attributes such as `id` and `class` reach the `fieldset`. Each checkbox takes the id of the group with a hyphen and the index of its option. The component renders no slot and exposes no member.

### Angular

Table: Inputs, outputs and content of hw-checkbox-group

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
| `value` | input | `readonly string[]` | `false` | `[]` |
| `options` | input | `readonly Option[]` | `false` | `[]` |
| `readOnly` | input | `boolean` | `false` | `false` |
| `labelHidden` | input | `boolean` | `false` | `false` |
| `orientation` | input | `'horizontal' \| 'vertical'` | `false` | `'vertical'` |
| `requiredMessage` | input | `string` | `false` | `''` |
| `valueChange` | output | `string[]` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |

`HwCheckboxGroupComponent` (`hw-checkbox-group`) holds the list. Bind `[(value)]`, or use the component as a form control with `ngModel` or `formControl`. A reset of the form returns to the choices that the group had at the start; with Angular Forms the form model decides, and null empties the group. An `Option` has the fields that React describes. `requiredMessage` is required with `required`.

`label` is required unless `aria-label`, `aria-labelledby` or a surrounding `hw-field` names the group. These attributes, `aria-describedby` and `aria-invalid` are written on `hw-checkbox-group` and reach the `fieldset`. `controlId` sets the id of the `fieldset`, and each checkbox takes it with a hyphen and the index of its option. Without `controlId` the group takes the id of the surrounding `hw-field`, or a generated one.

`focused` and `blurred` are emitted when focus enters and leaves the group, not when it moves between its options.

Angular Forms turns off the validation of the browser for its forms, so a required group does not stop the submission there and `requiredMessage` is not shown. Beside `ngModel` or `formControl`, `required` is a rule of the form model instead, and a group without a choice has the error `required`. The application reads it and passes its message to `error`, as [the form of RadioGroup](./radio-group.md#angular) does.

## Accessibility

The group is a native `fieldset` named by its legend, and each option is a native checkbox inside its label, so the browser provides the roles, the states and the keys. The label and the description of an option are one click target.

Table: Keyboard interaction of CheckboxGroup

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus to the next available option, and from the last one out of the group. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves focus to the previous available option, and from the first one out of the group. |
| <kbd>Space</kbd> | Chooses the option that has focus, or takes the choice back. |

- Each option is a focus stop of its own, so a long list costs a keyboard reader many steps. Use [MultiSelect](./multi-select.md) there: its filter shortens the list.
- The hint and the error describe the group through `aria-describedby`. The error is text, and the edge of every option shows it as well. It has no role, so after a submission the application moves focus to an option of the group or to [ErrorSummary](./error-summary.md), whose link leads to the first available option.
- A required group without a choice is marked `aria-invalid="true"` after a failed submission only, until an option is chosen or the form is reset.
- Every checkbox of a read-only group carries `aria-disabled="true"` and can still take focus. A click and <kbd>Space</kbd> leave the choice as it is.
- With enlarged text or in a narrow container a long label wraps, and its box stays beside the first line.

## RTL and localisation

CheckboxGroup has no built-in text: the application writes the question, the options, the hint, the error and `requiredMessage` in the language of the page. The browser shows `requiredMessage` as it is written. The box stands at the start of its label, which is the right side in Arabic, and options beside each other follow the direction of the page.

- The application stores the `value` of each chosen option, which is the same in every language, and translates its `label` and its `description` only.
- A message with a number, such as the number of choices allowed, follows the grammar of the language. Arabic has a form of its own for two.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of CheckboxGroup; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The 20px control, its hover halo, its check mark and the look of disabled and read-only options are mapped to the supplied Platforms Code style sheet in the [choice notes](../nic-choices.md), with the confidence of each mapping. The outline of the focus is an adaptation.
- The label, the hint and the error use the styles of form fields that the [input notes](../nic-inputs.md) map.
- The [choice notes](../nic-choices.md) describe single controls. The rule of at least one choice, the description of an option, the options beside each other and the edge that marks an error on each option are decisions of Hawiyah.
