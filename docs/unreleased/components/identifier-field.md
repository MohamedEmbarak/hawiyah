# IdentifierField

IdentifierField asks for a number of a known format, such as a national ID number or an IBAN, in one text input and checks how the number is written. Its value is the number without spaces or hyphens, in Latin digits and upper-case letters.

## Example

`format` takes the name of a packaged format. Three of them describe Saudi numbers of ten digits: a national ID number (`national-id`) starts with 1, a residency number (`residency`) with 2 and a commercial registration number (`commercial-registration`) with 7. Nothing else about the number is checked.

Use IdentifierField for a number that the reader copies from a document or a card. For a one-time code use [PinInput](./pin-input.md), for a quantity or an amount [NumberField](./number-field.md), and for any other text [TextField](./text-field.md).

The hint states the format of the number, and `invalidMessage` repeats it as an instruction. Spaces and hyphens are accepted and removed. The field cuts nothing: a digit too many stays visible and is reported. A number that does not have the format stops the submission of the form.

A format says how a number is written, not that the number was issued, or to whom. The application asks the responsible service, and its server checks every submitted number again. While the reader types, the value can be incomplete, so the application uses it once the form is valid.

```html live example=basic static differences=identifier-field-adapter-attributes
<div class="hw-stack">
  <div class="hw-field" data-hw="identifier-field" data-hw-format="national-id" data-hw-invalid-message="Enter the 10 digits of a national ID number. The first digit is 1.">
    <label class="hw-label" for="basic-national" id="basic-national-label">National ID number</label>
    <input class="hw-input" id="basic-national" name="national-id" type="text" inputmode="numeric" aria-describedby="basic-national-hint" data-hw-identifier-input>
    <p class="hw-hint" id="basic-national-hint">10 digits that start with 1.</p>
  </div>
  <div class="hw-field" data-hw="identifier-field" data-hw-format="residency" data-hw-invalid-message="Enter the 10 digits of a residency number. The first digit is 2.">
    <label class="hw-label" for="basic-residency" id="basic-residency-label">Residency number</label>
    <input class="hw-input" id="basic-residency" name="residency" type="text" inputmode="numeric" aria-describedby="basic-residency-hint" data-hw-identifier-input>
    <p class="hw-hint" id="basic-residency-hint">10 digits that start with 2.</p>
  </div>
  <div class="hw-field" data-hw="identifier-field" data-hw-format="commercial-registration" data-hw-invalid-message="Enter the 10 digits of a commercial registration number. The first digit is 7.">
    <label class="hw-label" for="basic-commercial" id="basic-commercial-label">Commercial registration number</label>
    <input class="hw-input" id="basic-commercial" name="commercial-registration" type="text" inputmode="numeric" aria-describedby="basic-commercial-hint" data-hw-identifier-input>
    <p class="hw-hint" id="basic-commercial-hint">10 digits that start with 7.</p>
  </div>
</div>
```

```tsx live example=basic
<div className="hw-stack">
  <IdentifierField
    format="national-id"
    label="National ID number"
    name="national-id"
    hint="10 digits that start with 1."
    invalidMessage="Enter the 10 digits of a national ID number. The first digit is 1."
  />
  <IdentifierField
    format="residency"
    label="Residency number"
    name="residency"
    hint="10 digits that start with 2."
    invalidMessage="Enter the 10 digits of a residency number. The first digit is 2."
  />
  <IdentifierField
    format="commercial-registration"
    label="Commercial registration number"
    name="commercial-registration"
    hint="10 digits that start with 7."
    invalidMessage="Enter the 10 digits of a commercial registration number. The first digit is 7."
  />
</div>
```

```vue live example=basic
<div class="hw-stack">
  <IdentifierField
    format="national-id"
    label="National ID number"
    name="national-id"
    hint="10 digits that start with 1."
    invalid-message="Enter the 10 digits of a national ID number. The first digit is 1."
  />
  <IdentifierField
    format="residency"
    label="Residency number"
    name="residency"
    hint="10 digits that start with 2."
    invalid-message="Enter the 10 digits of a residency number. The first digit is 2."
  />
  <IdentifierField
    format="commercial-registration"
    label="Commercial registration number"
    name="commercial-registration"
    hint="10 digits that start with 7."
    invalid-message="Enter the 10 digits of a commercial registration number. The first digit is 7."
  />
</div>
```

```ts live example=basic framework=angular
template: `<div class="hw-stack">
  <hw-identifier-field
    format="national-id"
    label="National ID number"
    name="national-id"
    hint="10 digits that start with 1."
    invalidMessage="Enter the 10 digits of a national ID number. The first digit is 1."
  />
  <hw-identifier-field
    format="residency"
    label="Residency number"
    name="residency"
    hint="10 digits that start with 2."
    invalidMessage="Enter the 10 digits of a residency number. The first digit is 2."
  />
  <hw-identifier-field
    format="commercial-registration"
    label="Commercial registration number"
    name="commercial-registration"
    hint="10 digits that start with 7."
    invalidMessage="Enter the 10 digits of a commercial registration number. The first digit is 7."
  />
</div>`
```

## Variants and states

### Rule of the application

`format` also takes a rule, for a number that no packaged format describes. This field accepts a national ID number or a residency number: ten digits that start with 1 or 2.

`length` is the number of characters with the prefix, or its bounds. `prefix` lists the texts with which the number can start, and `characters` allows digits only, or digits and Latin letters. `groups` holds the sizes of the groups in which the number is shown. `check` with the value `mod-97` also verifies the two check digits of an IBAN, as ISO 13616 defines them. A rule can be written inline: a new object with the same content changes nothing in the field.

```ts title="@hawiyah/core"
type IdentifierFormat = IdentifierFormatName | IdentifierFormatRule;

type IdentifierFormatName = 'national-id' | 'residency' | 'commercial-registration' | 'iban';

interface IdentifierFormatRule {
  length: number | { min: number; max: number };
  prefix?: readonly string[];
  characters: 'digits' | 'alphanumeric';
  groups?: readonly number[];
  check?: 'mod-97';
}
```

```html live example=rule static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format='{"length":10,"prefix":["1","2"],"characters":"digits"}' data-hw-invalid-message="Enter 10 digits that start with 1 or 2.">
  <label class="hw-label" for="rule-holder" id="rule-holder-label">National ID or residency number</label>
  <input class="hw-input" id="rule-holder" name="holder" type="text" inputmode="numeric" aria-describedby="rule-holder-hint" data-hw-identifier-input>
  <p class="hw-hint" id="rule-holder-hint">10 digits that start with 1 or 2.</p>
</div>
```

```tsx live example=rule
<IdentifierField
  format={{ length: 10, prefix: ['1', '2'], characters: 'digits' }}
  label="National ID or residency number"
  name="holder"
  hint="10 digits that start with 1 or 2."
  invalidMessage="Enter 10 digits that start with 1 or 2."
/>
```

```vue live example=rule
<IdentifierField
  :format="{ length: 10, prefix: ['1', '2'], characters: 'digits' }"
  label="National ID or residency number"
  name="holder"
  hint="10 digits that start with 1 or 2."
  invalid-message="Enter 10 digits that start with 1 or 2."
/>
```

```ts live example=rule framework=angular
template: `<hw-identifier-field
  [format]="{ length: 10, prefix: ['1', '2'], characters: 'digits' }"
  label="National ID or residency number"
  name="holder"
  hint="10 digits that start with 1 or 2."
  invalidMessage="Enter 10 digits that start with 1 or 2."
/>`
```

### IBAN

The packaged format `iban` is the Saudi IBAN: SA, two check digits and 20 more characters. The check digits are verified, so a mistyped digit is reported. An IBAN of another country needs a rule.

While the field is idle, it shows the number in groups of four. While the reader edits it, the field shows the plain number, so that the caret keeps its place. The form submits the number without spaces. The number in this example is made up.

```html live example=iban static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="iban" data-hw-invalid-message="Enter an IBAN of 24 characters that starts with SA.">
  <label class="hw-label" for="iban-refund" id="iban-refund-label">IBAN for the refund</label>
  <input class="hw-input" id="iban-refund" name="iban" type="text" value="SA5300000000001234567890" aria-describedby="iban-refund-hint" data-hw-identifier-input>
  <p class="hw-hint" id="iban-refund-hint">24 characters that start with SA.</p>
</div>
```

```tsx live example=iban
<IdentifierField
  format="iban"
  label="IBAN for the refund"
  name="iban"
  defaultValue="SA5300000000001234567890"
  hint="24 characters that start with SA."
  invalidMessage="Enter an IBAN of 24 characters that starts with SA."
/>
```

```vue live example=iban
<IdentifierField
  format="iban"
  label="IBAN for the refund"
  name="iban"
  default-value="SA5300000000001234567890"
  hint="24 characters that start with SA."
  invalid-message="Enter an IBAN of 24 characters that starts with SA."
/>
```

```ts live example=iban framework=angular
template: `<hw-identifier-field
  format="iban"
  label="IBAN for the refund"
  name="iban"
  value="SA5300000000001234567890"
  hint="24 characters that start with SA."
  invalidMessage="Enter an IBAN of 24 characters that starts with SA."
/>`
```

### Required

A required field shows a marker after its label. When the field is empty, the browser stops the submission and shows its own message, in the language of the browser. `invalidMessage` answers a number that does not have the format.

```html live example=required static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="national-id" data-hw-invalid-message="Enter the 10 digits of a national ID number. The first digit is 1.">
  <label class="hw-label" for="required-national" id="required-national-label">National ID number<span class="hw-required-marker" aria-hidden="true"> *</span></label>
  <input class="hw-input" id="required-national" name="national-id" type="text" inputmode="numeric" aria-describedby="required-national-hint" data-hw-identifier-input required>
  <p class="hw-hint" id="required-national-hint">10 digits that start with 1.</p>
</div>
```

```tsx live example=required
<IdentifierField
  format="national-id"
  label="National ID number"
  name="national-id"
  required
  hint="10 digits that start with 1."
  invalidMessage="Enter the 10 digits of a national ID number. The first digit is 1."
/>
```

```vue live example=required
<IdentifierField
  format="national-id"
  label="National ID number"
  name="national-id"
  required
  hint="10 digits that start with 1."
  invalid-message="Enter the 10 digits of a national ID number. The first digit is 1."
/>
```

```ts live example=required framework=angular
template: `<hw-identifier-field
  format="national-id"
  label="National ID number"
  name="national-id"
  [required]="true"
  hint="10 digits that start with 1."
  invalidMessage="Enter the 10 digits of a national ID number. The first digit is 1."
/>`
```

### Error from the application

`error` shows an answer that only the application can give, such as a number that the registry does not hold. It replaces the message of the component and stays until the application removes it.

```html live example=error static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="commercial-registration" data-hw-invalid-message="Enter the 10 digits of a commercial registration number. The first digit is 7.">
  <label class="hw-label" for="error-commercial" id="error-commercial-label">Commercial registration number</label>
  <input class="hw-input" id="error-commercial" name="commercial-registration" type="text" inputmode="numeric" value="7000000000" aria-invalid="true" aria-describedby="error-commercial-error" data-hw-identifier-input>
  <p class="hw-error" id="error-commercial-error">No establishment is registered under this number.</p>
</div>
```

```tsx live example=error
<IdentifierField
  format="commercial-registration"
  label="Commercial registration number"
  name="commercial-registration"
  defaultValue="7000000000"
  error="No establishment is registered under this number."
  invalidMessage="Enter the 10 digits of a commercial registration number. The first digit is 7."
/>
```

```vue live example=error
<IdentifierField
  format="commercial-registration"
  label="Commercial registration number"
  name="commercial-registration"
  default-value="7000000000"
  error="No establishment is registered under this number."
  invalid-message="Enter the 10 digits of a commercial registration number. The first digit is 7."
/>
```

```ts live example=error framework=angular
template: `<hw-identifier-field
  format="commercial-registration"
  label="Commercial registration number"
  name="commercial-registration"
  value="7000000000"
  error="No establishment is registered under this number."
  invalidMessage="Enter the 10 digits of a commercial registration number. The first digit is 7."
/>`
```

### Read-only

A read-only field stays in the tab order and submits its number, so that a reader can read and copy it. It shows the groups also while it has focus. Where the input is narrower than a long number, the end of the number lies outside the visible part, so a page that only shows a number writes it as text.

```html live example=readonly static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="iban" data-hw-invalid-message="Enter an IBAN of 24 characters that starts with SA.">
  <label class="hw-label" for="readonly-iban" id="readonly-iban-label">IBAN of the establishment</label>
  <input class="hw-input" id="readonly-iban" name="iban" type="text" value="SA5300000000001234567890" data-hw-identifier-input readonly>
</div>
```

```tsx live example=readonly
<IdentifierField
  format="iban"
  label="IBAN of the establishment"
  name="iban"
  defaultValue="SA5300000000001234567890"
  readOnly
  invalidMessage="Enter an IBAN of 24 characters that starts with SA."
/>
```

```vue live example=readonly
<IdentifierField
  format="iban"
  label="IBAN of the establishment"
  name="iban"
  default-value="SA5300000000001234567890"
  readonly
  invalid-message="Enter an IBAN of 24 characters that starts with SA."
/>
```

```ts live example=readonly framework=angular
template: `<hw-identifier-field
  format="iban"
  label="IBAN of the establishment"
  name="iban"
  value="SA5300000000001234567890"
  [readOnly]="true"
  invalidMessage="Enter an IBAN of 24 characters that starts with SA."
/>`
```

### Disabled

A disabled field leaves the tab order and submits nothing. The hint states when the number can be entered.

```html live example=disabled static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="residency" data-hw-invalid-message="Enter the 10 digits of a residency number. The first digit is 2.">
  <label class="hw-label" for="disabled-residency" id="disabled-residency-label">Residency number</label>
  <input class="hw-input" id="disabled-residency" name="residency" type="text" inputmode="numeric" aria-describedby="disabled-residency-hint" data-hw-identifier-input disabled>
  <p class="hw-hint" id="disabled-residency-hint">Available after the nationality is chosen.</p>
</div>
```

```tsx live example=disabled
<IdentifierField
  format="residency"
  label="Residency number"
  name="residency"
  disabled
  hint="Available after the nationality is chosen."
  invalidMessage="Enter the 10 digits of a residency number. The first digit is 2."
/>
```

```vue live example=disabled
<IdentifierField
  format="residency"
  label="Residency number"
  name="residency"
  disabled
  hint="Available after the nationality is chosen."
  invalid-message="Enter the 10 digits of a residency number. The first digit is 2."
/>
```

```ts live example=disabled framework=angular
template: `<hw-identifier-field
  format="residency"
  label="Residency number"
  name="residency"
  [disabled]="true"
  hint="Available after the nationality is chosen."
  invalidMessage="Enter the 10 digits of a residency number. The first digit is 2."
/>`
```

## API

### JavaScript

Table: Options of createIdentifierField

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `format` | `IdentifierFormat` | `false` | — |
| `value` | `string` | `false` | — |
| `invalidMessage` | `string` | `false` | — |
| `label` | `string` | `false` | — |
| `onValueChange` | `(value: string) => void` | `false` | — |

`createIdentifierField(root, options)` takes an element with the class `hw-field` that holds a native input marked `data-hw-identifier-input`; `enhance()` creates the same controller for `data-hw="identifier-field"`. The markup supplies the label, the marker of a required field and the hint, whose id stands in `aria-describedby` of the input. `name`, `form`, `required`, `disabled` and `readonly` are attributes of the input. So are `data-size` (`sm`, `md` or `lg`) and `data-variant` (`outline` or `filled`), which set its size and its appearance; without them the field is medium and outline.

`format` is required: without it, or with an unknown name, the factory throws an error. It is read once, from the option or from `data-hw-format`, which holds the name of a format or a rule as JSON. `invalidMessage` is also read from `data-hw-invalid-message`, `value` from `data-hw-value` and then from the input, and `label` from `data-hw-label`. `label` names the input only where the markup gives it no name.

The controller writes the attributes that follow from the format, among them `type` and `dir`, and adds the class `hw-identifier-field`. It removes a `maxlength`, because the browser would cut a pasted number before its spaces are removed. For a format with groups it moves the `name` to a hidden input that holds the number without spaces. A message is written into an element of the root marked `data-hw-error`, or into a new paragraph after the hint. While the root holds an `hw-error` paragraph with text of the application, the controller writes no message.

The root dispatches `hw:change` with the value in `detail.value`, and `onValueChange` receives the same text. The controller returns `value`, `setValue(value)`, which does not report the value it was given, and `destroy()`, which restores the markup. It follows a later change of `disabled`, `form`, `name`, `readonly` and `required` on the input.

Three functions of `@hawiyah/core` apply a format outside a field, also on a server. Each takes a text and then the format. `normalizeIdentifier` gives the value of a typed or pasted text, `getIdentifierViolation` returns the empty string for a number that has the format and for an empty text, and `formatIdentifier` writes a number in the groups of the format, for a page that shows it as text.

### React

Table: Props of IdentifierField

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `value` | `string` | `false` | — |
| `defaultValue` | `string` | `false` | `''` |
| `onValueChange` | `(value: string) => void` | `false` | — |
| `format` | `IdentifierFormat` | `true` | — |
| `invalidMessage` | `string` | `true` | — |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `hint` | `ReactNode` | `false` | — |
| `error` | `ReactNode` | `false` | — |
| `label` | `ReactNode` | `false` | — |
| `size` | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | `'outline' \| 'filled'` | `false` | `'outline'` |

IdentifierField holds a string. Use `value` with `onValueChange` for a controlled field, or `defaultValue` for an uncontrolled one. `onValueChange` receives every change, also of an incomplete number, and it is not called for a value that the application sets.

`label` is required unless `aria-label` or `aria-labelledby` names the input. A surrounding [Field](./field.md) names the input as well; the type still asks for the prop, so write `label={undefined}` there. `label`, `hint` and `error` are renderable content.

The other props of a native input element, such as `name`, `form`, `required`, `disabled`, `readOnly`, `placeholder` and `autoComplete`, and `ref` reach the input. The type leaves out the attributes that follow from the format, such as the input mode, the direction and the length.

### Vue

Table: Props, events and slots of IdentifierField

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `modelValue` | prop | `string` | `false` | — |
| `defaultValue` | prop | `string` | `false` | `''` |
| `format` | prop | `IdentifierFormat` | `true` | — |
| `invalidMessage` | prop | `string` | `true` | — |
| `name` | prop | `string` | `false` | — |
| `form` | prop | `string` | `false` | — |
| `disabled` | prop | `boolean` | `false` | `false` |
| `readonly` | prop | `boolean` | `false` | `false` |
| `label` | prop | `string` | `false` | — |
| `hint` | prop | `string` | `false` | — |
| `error` | prop | `string` | `false` | — |
| `required` | prop | `boolean` | `false` | — |
| `update:modelValue` | event | `(value: string) => void` | `false` | — |
| `size` | prop | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | prop | `'outline' \| 'filled'` | `false` | `'outline'` |

`v-model` binds the string, and `defaultValue` sets the initial value of an uncontrolled field. `update:modelValue` reports every change, also of an incomplete number. `label` is required unless `aria-label`, `aria-labelledby` or a surrounding [Field](./field.md) names the input.

Attributes such as `id`, `placeholder` and `autocomplete` reach the input. The component renders no slot. A template ref gives `element`, the input, and `focus()`, which moves focus to it.

### Angular

Table: Inputs, outputs and content of hw-identifier-field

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
| `readOnly` | input | `boolean` | `false` | `false` |
| `format` | input | `IdentifierFormat` | `true` | — |
| `invalidMessage` | input | `string` | `true` | — |
| `placeholder` | input | `string` | `false` | `''` |
| `autocomplete` | input | `string` | `false` | `''` |
| `valueChange` | output | `string` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |
| `size` | input | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | input | `'outline' \| 'filled'` | `false` | `'outline'` |

`HwIdentifierFieldComponent` (`hw-identifier-field`) holds the string. Bind `[(value)]`, or use the component as a form control with `ngModel` or `formControl`. `label` is required unless `aria-label`, `aria-labelledby` or a surrounding `hw-field` names the input. `controlId` sets the id of the input. `focused` and `blurred` report the focus of the input, and `focus()` moves focus to it.

The component is also the validator of its form control. It gives one of two errors, and none while the control is disabled or read-only. The first says that a required field is empty. The second says that the value does not have the format: it holds that value, and tells the beginning of a number, which is incomplete, from any other text, which is invalid.

```ts title="control.errors"
{ required: true }

{ identifier: { violation: 'incomplete', actual: '10000' } }

{ identifier: { violation: 'invalid', actual: '2000000000' } }
```

## Accessibility

The number is one native text input, named by its label, so a reader meets one focus stop and the browser provides text editing and pasting. For a number of digits the component sets a numeric input mode, so touch devices offer a numeric keyboard; for a format with letters it asks them for capital letters.

Table: Keyboard interaction of IdentifierField

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Moves focus into the input and out of it; the number has one focus stop. |

- The hint and the message describe the input through `aria-describedby`. The format of the number belongs in the hint: a `placeholder` disappears as soon as the reader types. In a surrounding [Field](./field.md), give the hint to IdentifierField, so that it stands above the message.
- The message of the component appears when focus leaves the field, or after a failed submission, and goes away as soon as the number has the format. When a click takes the focus away, the message waits for the end of the click, so that it does not move the control under the pointer.
- The message is a paragraph with `role="alert"` and also the native validation message of the input. The input is marked `aria-invalid="true"` while the message stands, and when the browser has stopped a submission because the required field is empty. After a failed submission the browser moves focus to the first invalid control of the form.
- An error from the application has no role. When the server refuses a number, the application moves focus to the field or to a summary of the errors.

## RTL and localisation

IdentifierField has no built-in text: the application writes the label, the hint and the messages in the language of the page. They follow the direction of the page, while the number is written from left to right in every language.

- Arabic-Indic and Persian digits become Latin digits, and lower-case letters become upper-case letters where the format holds letters. Spaces, hyphens, dashes and direction marks are removed. Every other character stays visible and is reported.
- The value is text and not a quantity: the application stores it as text and does not calculate with it.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of IdentifierField; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- One text input with a numeric keyboard, a number that is stored as text, an IBAN in left-to-right direction with groups, and the separation of a format check from a verification follow the Saudi service input recipes of the [coverage notes](../coverage.md).
- The rule of the three Saudi numbers, ten digits of which the first is 1, 2 or 7, is a decision of Hawiyah. The supplied Platforms Code material states no format for these numbers, and the [coverage notes](../coverage.md) leave their verification to the application.
- The input, its label, the hint and the error use the form controls that the [input notes](../nic-inputs.md) map to the supplied Platforms Code style sheet, with the confidence of each mapping.
