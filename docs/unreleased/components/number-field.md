# NumberField

NumberField is a numeric entry: a native number input with the Hawiyah styles and an optional visible label, hint and error message. It keeps the native `min`, `max` and `step` constraints, and an empty input stays empty instead of becoming zero.

## Example

A field has a visible label that names the quantity requested. The hint states the permitted range, and the native `min` and `max` constraints bound the stepping and block a submission outside the range.

```html live example=basic differences=number-field-adapter-attributes
<div class="hw-field hw-number-field">
  <label class="hw-label" for="basic-copies" id="basic-copies-label">Number of copies</label>
  <input class="hw-input" id="basic-copies" name="copies" type="number" min="1" max="10" aria-describedby="basic-copies-hint">
  <p class="hw-hint" id="basic-copies-hint">Enter a number from 1 to 10.</p>
</div>
```

```tsx live example=basic
<NumberField label="Number of copies" name="copies" min={1} max={10} hint="Enter a number from 1 to 10." />
```

```vue live example=basic
<NumberField label="Number of copies" name="copies" :min="1" :max="10" hint="Enter a number from 1 to 10." />
```

```ts live example=basic framework=angular
template: `<hw-number-field label="Number of copies" name="copies" [min]="1" [max]="10" hint="Enter a number from 1 to 10." />`
```

## Variants and states

### Step buttons

With `incrementLabel` and `decrementLabel` the field shows a button on each side of the input. The two texts are the accessible names of the buttons, and the field needs both. A button changes the value by `step`, starts an empty field from `min` or from 0, and keeps focus when the value reaches a limit.

```html live example=steps static differences=number-field-adapter-attributes
<div class="hw-field hw-number-field" data-hw="number-field">
  <label class="hw-label" for="steps-copies" id="steps-copies-label">Number of copies</label>
  <div class="hw-number-field-control">
    <button class="hw-button" type="button" data-variant="secondary" data-size="md" aria-label="One copy fewer" data-hw-number-decrement><span class="hw-icon" data-icon="minus-sign" data-size="md" aria-hidden="true"></span></button>
    <input class="hw-input" id="steps-copies" name="copies" type="number" min="1" max="10" value="2" data-hw-number-input>
    <button class="hw-button" type="button" data-variant="secondary" data-size="md" aria-label="One copy more" data-hw-number-increment><span class="hw-icon" data-icon="add-01" data-size="md" aria-hidden="true"></span></button>
  </div>
</div>
```

```tsx live example=steps
<NumberField label="Number of copies" name="copies" min={1} max={10} defaultValue={2} decrementLabel="One copy fewer" incrementLabel="One copy more" />
```

```vue live example=steps
<NumberField label="Number of copies" name="copies" :min="1" :max="10" :default-value="2" decrement-label="One copy fewer" increment-label="One copy more" />
```

```ts live example=steps framework=angular
template: `<hw-number-field label="Number of copies" name="copies" [min]="1" [max]="10" [value]="2" decrementLabel="One copy fewer" incrementLabel="One copy more" />`
```

### Required

A required field shows one marker after its label and keeps the native `required` attribute, so the browser applies its own constraint validation on submission.

```html live example=required differences=number-field-adapter-attributes
<div class="hw-field hw-number-field">
  <label class="hw-label" for="required-copies" id="required-copies-label">Number of copies<span class="hw-required-marker" aria-hidden="true"> *</span></label>
  <input class="hw-input" id="required-copies" name="copies" type="number" required>
</div>
```

```tsx live example=required
<NumberField label="Number of copies" name="copies" required />
```

```vue live example=required
<NumberField label="Number of copies" name="copies" required />
```

```ts live example=required framework=angular
template: `<hw-number-field label="Number of copies" name="copies" [required]="true" />`
```

### Error

An error is shown in a paragraph after the control, and the input is marked with `aria-invalid="true"` and described by the message. The message states what is wrong and how to correct it.

```html live example=error differences=number-field-adapter-attributes
<div class="hw-field hw-number-field">
  <label class="hw-label" for="error-copies" id="error-copies-label">Number of copies</label>
  <input class="hw-input" id="error-copies" name="copies" type="number" min="1" max="10" value="12" aria-invalid="true" aria-describedby="error-copies-error">
  <p class="hw-error" id="error-copies-error">Enter a number from 1 to 10.</p>
</div>
```

```tsx live example=error
<NumberField label="Number of copies" name="copies" min={1} max={10} defaultValue={12} error="Enter a number from 1 to 10." />
```

```vue live example=error
<NumberField label="Number of copies" name="copies" :min="1" :max="10" :default-value="12" error="Enter a number from 1 to 10." />
```

```ts live example=error framework=angular
template: `<hw-number-field label="Number of copies" name="copies" [min]="1" [max]="10" [value]="12" error="Enter a number from 1 to 10." />`
```

### Read only

A read-only field carries the native `readonly` attribute: it keeps its value in the form and stays in the tab order, so a reader can focus and select the value but cannot change it.

```html live example=readonly differences=number-field-adapter-attributes
<div class="hw-field hw-number-field">
  <label class="hw-label" for="readonly-copies" id="readonly-copies-label">Number of copies issued</label>
  <input class="hw-input" id="readonly-copies" name="copies" type="number" value="2" readonly>
</div>
```

```tsx live example=readonly
<NumberField label="Number of copies issued" name="copies" defaultValue={2} readOnly />
```

```vue live example=readonly
<NumberField label="Number of copies issued" name="copies" :default-value="2" readonly />
```

```ts live example=readonly framework=angular
template: `<hw-number-field label="Number of copies issued" name="copies" [value]="2" [readOnly]="true" />`
```

## API

### JavaScript

Table: Options of createNumberField

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `incrementLabel` | `string` | `false` | — |
| `decrementLabel` | `string` | `false` | — |
| `onValueChange` | `(value: number \| null) => void` | `false` | — |

A plain field needs no controller: write a native input element with `type="number"` and the class `hw-input` inside an element with the classes `hw-field` and `hw-number-field`, a `label` with the class `hw-label` whose `for` names the input, and, where needed, a paragraph with the class `hw-hint` or `hw-error` after it. The class `hw-number-field` gives the digits a tabular figure width. Associate the paragraph with the input through `aria-describedby`; no script does it. Write the native `min`, `max`, `step`, `required` and `readonly` attributes on the input, and `aria-invalid="true"` together with the visible `hw-error` message for an invalid value.

`createNumberField` adds the step buttons and reports the value as a number; the same enhancement runs for `data-hw="number-field"` through `enhance()`. Mark the input with `data-hw-number-input` and the two buttons of `hw-number-field-control` with `data-hw-number-decrement` and `data-hw-number-increment`; write both buttons or neither. A button takes its name from its own `aria-label` or text, else from `incrementLabel` or `decrementLabel`, else from `data-hw-increment-label` or `data-hw-decrement-label` on the root. `onValueChange` receives the number, or `null` while the field is empty or holds text that is not a number yet, and the `hw:change` event carries `{ value }`. The controller returns `value`, `setValue(value)`, which writes without a notification, `focus()` and `destroy()`.

### React

Table: Props of NumberField

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `ReactNode` | `false` | — |
| `hint` | `ReactNode` | `false` | — |
| `error` | `ReactNode` | `false` | — |
| `size` | `'sm' \| 'md' \| 'lg'` | `false` | — |
| `variant` | `'outline' \| 'filled'` | `false` | — |
| `value` | `number \| null` | `false` | — |
| `defaultValue` | `number \| null` | `false` | `null` |
| `onValueChange` | `(value: number \| null) => void` | `false` | — |
| `incrementLabel` | `string` | `false` | — |
| `decrementLabel` | `string` | `false` | — |

Use `value` with `onValueChange` for a controlled field, or `defaultValue` for an uncontrolled one. The value is a number, or `null` while the field is empty or holds text that is not a number yet, such as `-`, which stays in the input. `incrementLabel` and `decrementLabel` name the step buttons, which are rendered when both are given. `size` defaults to `md` and `variant` to `outline`. NumberField also accepts the props of a native input element, including `name`, `onChange`, `min`, `max`, `step`, `required`, `disabled`, `readOnly` and `ref`; they reach the input. The label, the hint and the error are renderable React content. The hint and the error render as paragraphs after the input and are associated with it, and a non-empty `error` sets `aria-invalid`. A required field with a visible label shows one marker; do not write an asterisk into `label`. An empty input remains empty and is not coerced to zero.

### Vue

Table: Props, events and slots of NumberField

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `modelValue` | prop | `number \| null` | `false` | — |
| `defaultValue` | prop | `number \| null` | `false` | `null` |
| `disabled` | prop | `boolean` | `false` | — |
| `readonly` | prop | `boolean` | `false` | — |
| `label` | prop | `string` | `false` | — |
| `hint` | prop | `string` | `false` | — |
| `error` | prop | `string` | `false` | — |
| `required` | prop | `boolean` | `false` | — |
| `size` | prop | `'sm' \| 'md' \| 'lg'` | `false` | — |
| `variant` | prop | `'outline' \| 'filled'` | `false` | — |
| `incrementLabel` | prop | `string` | `false` | — |
| `decrementLabel` | prop | `string` | `false` | — |
| `update:modelValue` | event | `(value: number \| null) => void` | `false` | — |

`v-model` binds the value, which is a number or `null`; clearing the input emits `null` and does not invent zero, and text that is not a number yet, such as `-`, stays in the input and is reported as `null`. `incrementLabel` and `decrementLabel` name the step buttons, which are rendered when both are given. `size` defaults to `md` and `variant` to `outline`. `defaultValue` sets the initial value of an uncontrolled field. `label`, `hint` and `error` are strings; the hint and the error render as paragraphs after the input and are associated with it, and a non-empty `error` sets `aria-invalid`. `required` shows one marker after the label and sets the native attribute. `disabled` and `readonly` are Boolean props. The other attributes, such as `name`, `min`, `max` and `step`, and the listeners reach the native input. The component exposes `element` and `focus()` through a template ref. The published declaration types no slot, and NumberField reads none.

### Angular

Table: Inputs, outputs and content of hw-number-field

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
| `disabled` | input | `boolean` | `false` | — |
| `value` | input | `number \| null` | `false` | `null` |
| `size` | input | `'sm' \| 'md' \| 'lg'` | `false` | — |
| `variant` | input | `'outline' \| 'filled'` | `false` | — |
| `readOnly` | input | `boolean` | `false` | — |
| `min` | input | `number \| null` | `false` | `null` |
| `max` | input | `number \| null` | `false` | `null` |
| `step` | input | `number \| 'any'` | `false` | `1` |
| `incrementLabel` | input | `string` | `false` | `''` |
| `decrementLabel` | input | `string` | `false` | `''` |
| `valueChange` | output | `null \| number` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |

`HwNumberFieldComponent` (`hw-number-field`) renders the field, the label, the native number input, the hint and the error. Bind `[(value)]` for a two-way value of type `number | null`; the component also works as a form control through its value accessor. An empty or invalid native input maps to `null`, and text that is not yet a number emits `null` and stays in the input. `min` and `max` are numbers or `null`, and `step` is a number or `'any'`; the native validation stays active. `incrementLabel` and `decrementLabel` name the step buttons, which are rendered when both are given. `size` defaults to `md` and `variant` to `outline`. `required`, `disabled` and `readOnly` are boolean inputs, so `[required]="true"` and a bare `required` attribute both set it. A field needs a `label`, or `aria-label` or `aria-labelledby` written on `hw-number-field`, or the label of a surrounding `hw-field`; these attributes are forwarded to the input and removed from the host. `controlId` sets the id of the input; the application's id wins, then the id of a surrounding `hw-field`, then a generated one.

## Accessibility

NumberField is a native number input, so the browser provides its role, its focus behaviour, its text editing and its keyboard handling, including the native stepping with the arrow keys where the browser offers it. The label is a native `label` element whose `for` names the input, so the label text is the accessible name and a click on it focuses the field. The hint and the error are associated with the input as its description.

- `aria-invalid="true"` is set when the application passes a non-empty `error` or passes `aria-invalid`, or when a surrounding `Field` or `hw-field` has an error. A failed submission sets it as well, until the value is valid or the form is reset; in HTML, `enhance()` does this.
- When the browser blocks a submission because a required field is empty, or a value is outside `min`, `max` or `step`, the browser focuses the field and shows its own message.
- The required marker is hidden from assistive technology; the native `required` attribute carries the requirement.
- A read-only field keeps its submitted value where HTML permits it, and stays in the tab order.
- Each step button is a native button with its own name and its own Tab stop. At a limit and in a read-only field it carries `aria-disabled="true"`, keeps focus and does nothing; in a disabled field it is disabled.
- Use a text input, not NumberField, for identifiers, IBANs and other values whose exact string representation must be preserved.

## RTL and localisation

NumberField has no built-in text: the label, the hint, the error and the names of the step buttons are written by the application in the language of the page. The element inherits the language and the direction of the page, and the packaged styles use logical properties, so the label and the paragraphs after the input follow the reading direction.

- The value of a native number input is a machine value with Latin digits and a full stop as the decimal separator; the display of the digits and the separator in the input follows the browser and its locale. The vanilla markup, the `value` and `defaultValue` that a React application writes, the Vue model and the Angular `value` (a `number | null`) carry the number itself, not a formatted string.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of NumberField; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The label size and weight, the input padding, the hover, pressed and focus states and the underline of the supplied Platforms Code style sheet are mapped for the form controls in the [input notes](../nic-inputs.md), with the confidence of each mapping.
- The validation colours of the field are an adaptation of the source, which is documented in the input notes; the [coverage notes](../coverage.md) list NumberField among the additional controls and its numeric input type.
