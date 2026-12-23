# React

The React adapter is the package `@hawiyah/react`. It renders native elements that React owns, takes every text from the application, and needs the stylesheet of `@hawiyah/styles` imported once.

## Peers and imports

`@hawiyah/react` declares React 19 and React DOM 19 as peer dependencies, so the application provides both. The adapter depends on `@hawiyah/core` at the same version; install `@hawiyah/core` directly only when application code imports its helpers, such as the date formatters.

The components are named exports of the package entry point, and nothing is imported implicitly. The package declares no side effects, so a bundler may remove the exports that the application does not use. A component can import other components of the package, so importing one component can keep others as well. The prop types are exported beside the components, for example `ButtonProps` and `TextFieldProps`, and the types `Option`, `Direction` and `Orientation` come from `@hawiyah/core` through the same entry point.

```tsx title="src/Application.tsx"
import { Button, TextField } from '@hawiyah/react';
import type { ButtonProps, Option } from '@hawiyah/react';
```

React owns all the elements that the components render. The adapter mounts no vanilla controller into a React tree, so `enhance()` of `@hawiyah/vanilla` is not part of a React application.

## Stylesheet

The stylesheet is imported once, at the entry point of the application. The adapter never imports it, because styles are never loaded implicitly. The reset is a separate file and stays opt-in.

```tsx title="src/main.tsx"
import '@hawiyah/styles/styles.css';
// Optional, only when the application wants the reset:
import '@hawiyah/styles/reset.css';
```

Language and direction are attributes that the application sets, and the two are independent. No component reads `lang`, the document language or the language of the browser, and the adapter reads `dir` from the DOM only. Theme, mode and density are the attributes `data-hw-theme`, `data-hw-mode` and `data-hw-density` on an ancestor. A new page writes the density auto on its root element, which has the sizes for phones on a phone, as the guide [Themes and typography](../guides/theming.md#sizes-for-phones) states.

```html title="index.html"
<html lang="en" dir="ltr" data-hw-density="auto">
  <body>
    <div id="root"></div>
  </body>
</html>
```

A region in another language states its language and its direction, and it can have a theme of its own.

```tsx title="src/Region.tsx"
export function Region({ children }: { children: React.ReactNode }) {
  return (
    <div dir="rtl" lang="ar" data-hw-theme="dga">
      {children}
    </div>
  );
}
```

## Text from the application

The package contains no built-in strings and no translations. Every word that a component places on its own elements, such as accessible names, labels of internal controls, headings and validation messages, is a prop, and the primary content, such as the label of a button, is the children or the data.

A text that a component always needs is required in the types, so a missing one is a type error. [Dialog](../components/dialog.md) requires `title` and `closeLabel`, and [Combobox](../components/combobox.md) requires `emptyMessage` and `getResultsMessage`. A text that a feature needs is required through a union on the prop of that feature: `requiredMessage` of the [Combobox](../components/combobox.md) is required with `required`, and `closeLabel` is required with `onDismiss` on an [Alert](../components/alert.md). A text that depends on data is a function whose name starts with get and ends in Label or Message. It receives the data and returns the whole string, and the component adds no words, as `getResultsMessage` of the [Combobox](../components/combobox.md) does with the number of results.

```tsx title="src/CitySelect.tsx"
import { useState } from 'react';
import { Combobox } from '@hawiyah/react';

export function CitySelect() {
  const [city, setCity] = useState('');
  return (
    <Combobox
      label="City"
      options={[{ value: 'riyadh', label: 'Riyadh' }]}
      value={city}
      onValueChange={setCity}
      emptyMessage="No matching cities"
      getResultsMessage={count => `Results: ${count}`}
    />
  );
}
```

When a required text is missing or empty at run time, the component renders nothing in its place, with no text node and no empty attribute, and warns once for each component and prop in the browser or server console, with the prefix "Hawiyah:". The warning is given in development builds only. A constraint whose message is missing still blocks the submission of a form.

A component that formats a date or sorts text takes a locale, one BCP 47 language tag, from the application. This applies to [Calendar](../components/calendar.md), [DatePicker](../components/date-picker.md) and [DataTable](../components/data-table.md), whose `locale` is required. Omitting it is a type error, and the adapter chooses no locale of its own and calls no internationalisation function with a default.

## Example

The example is a [TextField](../components/text-field.md) with a visible label and a hint. The label and the hint are props that hold text, and the field renders the native input element that the label and the hint describe.

```html live example=field differences=text-field-adapter-attributes
<div class="hw-field">
  <label class="hw-label" for="field-name" id="field-name-label">Full name</label>
  <input class="hw-input" id="field-name" name="full-name" autocomplete="name" aria-describedby="field-name-hint">
  <p class="hw-hint" id="field-name-hint">Write the name as it appears on your identity document.</p>
</div>
```

```tsx live example=field
<TextField label="Full name" name="full-name" autoComplete="name" hint="Write the name as it appears on your identity document." />
```

```vue live example=field
<TextField label="Full name" name="full-name" autocomplete="name" hint="Write the name as it appears on your identity document." />
```

```ts live example=field framework=angular
template: `<hw-text-field label="Full name" name="full-name" autocomplete="name" hint="Write the name as it appears on your identity document." />`
```

The hint is a `p` element after the control, and the control is associated with it. The label, the hint and the error are React content, so they take elements as well as strings; the hint and the error render as paragraphs and therefore take phrasing content.

## Controlled and uncontrolled props

The components that a prop can control follow one rule. A prop named after the value makes the component controlled, and the prop of the same name with the prefix default sets the first value of an uncontrolled component. The change is reported through a handler whose name starts with on and ends in Change. The pairs are `value`, `defaultValue` and `onValueChange` on [Tabs](../components/tabs.md); `open`, `defaultOpen` and `onOpenChange` on [Dialog](../components/dialog.md); `page`, `defaultPage` and `onPageChange` on [Pagination](../components/pagination.md); and `visible`, `defaultVisible` and `onVisibleChange` on [PasswordField](../components/password-field.md). A component whose value prop is `undefined` is uncontrolled. A few components, such as [FileUpload](../components/file-upload.md), hold state and report it through a handler without a controlling prop.

```tsx title="src/Sections.tsx"
import { useState } from 'react';
import { Tabs } from '@hawiyah/react';
import type { TabItem } from '@hawiyah/react';

export function Sections({ items }: { items: readonly TabItem[] }) {
  const [section, setSection] = useState('details');
  return (
    <Tabs
      label="Application sections"
      overflowLabel="More sections"
      items={items}
      value={section}
      onValueChange={setSection}
    />
  );
}
```

Without `value` and `onValueChange`, the same [Tabs](../components/tabs.md) keeps its own selection, starting from `defaultValue` or from the first enabled tab. A handler is called with the new value once for each change and not when the value stays the same. A controlled component shows the value of the application: when the application ignores a call, the component shows its prop again.

The native controls follow React. [TextField](../components/text-field.md), [Textarea](../components/textarea.md), [Select](../components/select.md), [Checkbox](../components/checkbox.md), [Radio](../components/radio.md) and [Switch](../components/switch.md) take the native props for a value or a checked state, controlled or not, and the native change event, as the native elements do. The composite controls, such as [Combobox](../components/combobox.md) with `onValueChange`, [PasswordField](../components/password-field.md) with `onVisibleChange` and [FileUpload](../components/file-upload.md) with `onFilesChange`, report their changes through those handlers.

A native reset of a form follows the same split. An uncontrolled native control returns to its default value or default checked state. A controlled native control keeps and shows the value or checked state of the application. A composite control holds, shows and submits its reset target, which is its default value or else the empty value, and calls its handler once when the value changed, also when it is controlled; a controlled composite control whose application ignores the call shows and submits the value of the application again. A [PasswordField](../components/password-field.md) always hides the value on a reset and calls `onVisibleChange(false)` when it was visible.

## Events

The native event props of the element that a component renders, such as the click, focus and key down handlers, are accepted and passed to its principal native element. A composite control reports its changes through its own handler instead of the native change handler. The order of the handler of the application and the work of the component is stated for each component: the `trigger` of a [Dialog](../components/dialog.md), for example, forwards its click handler, runs the original handler first and does not open when that handler prevents the default action.

The events that a component defines are props in the style of React, such as `onOpenChange` of the [Dialog](../components/dialog.md) and `onFilesChange` of the [FileUpload](../components/file-upload.md); the component pages list the others. The handlers whose name ends in Change receive the new value, and the other handlers receive an identifier, data or nothing; none receives an event object. [Combobox](../components/combobox.md) separates two of them: `onQueryChange` receives the typed text only, and `onValueChange` receives the committed value and, as a second argument, the option.

The application removes what a component asks it to remove. An [Alert](../components/alert.md) with `onDismiss` renders a close button and never hides itself, so the application removes the alert and moves focus to the element that the message was about or to the heading of the surrounding region, and never leaves it on the body.

## Refs

React 19 passes the ref as a prop, and the components accept it without a wrapper. The ref and the other native attributes reach the principal native element of the component. For the form controls, that element is the input and not its label: `TextField`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `Combobox` and `FileUpload` forward the ref to their actual inputs. `ButtonProps` and `TextFieldProps` extend the native props of their element together with the ref.

```tsx title="src/FocusField.tsx"
import { useRef } from 'react';
import { Button, TextField } from '@hawiyah/react';

export function FocusField() {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <TextField ref={input} label="Full name" name="full-name" />
      <Button onClick={() => input.current?.focus()}>Edit name</Button>
    </>
  );
}
```

The `Button` writes the type `button` unless another type is given, so a button inside a form does not submit it; the application writes `type="submit"` for the submitting button.

## Server rendering

Importing the package and rendering its components on the server need no browser globals. The package tests import it and render the components on the server without a DOM. Associations between labels, hints, errors and controls use the identifier hook of React, so the identifiers match between the server markup and the hydrated page.

Some components depend on the browser at a later time, and the README of the package names the cases. A [Dialog](../components/dialog.md) is rendered closed on the server, and a dialog that is open by default becomes modal after hydration. When a [Calendar](../components/calendar.md) is rendered on the server, the application gives a stable initial `month`, `defaultMonth` or `value`, so that the view does not depend on the current date. The links of [ContentNavigation](../components/content-navigation.md) and the skip links of [AppShell](../components/app-shell.md), [PortalHeader](../components/portal-header.md) and [PortalLayout](../components/portal-layout.md) render as fragment links on the server and on the first client render, and they are adjusted after mount. A [CopyButton](../components/copy-button.md) touches the clipboard only in answer to an activation and never during render, mount or hydration.

## Further reading

The pages of the components state the props of each component in the React table of their API section. The guide [Getting started](./getting-started.md) shows the stylesheet and the language attributes for the four ways of use, and [Button](../components/button.md) is the first component page.
