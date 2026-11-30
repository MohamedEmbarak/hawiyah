# State and component lifecycle

A component is created, connected to the page, updated and removed, and at each stage one party owns its DOM and one party owns its value. This guide states those owners for the vanilla controllers and for the React, Vue and Angular adapters.

## The four stages

The stages are the same in every way of use, and the party that performs each of them differs. In the vanilla way the application writes the markup and a controller enhances it. In the three frameworks the component renders its own elements.

Table: The stages of a component in each way of use

| Stage | JavaScript | React | Vue | Angular |
| --- | --- | --- | --- | --- |
| Create | `createTabs` or another factory of `@hawiyah/vanilla`, or `enhance()` for every element with a `data-hw` hook, on markup that the application wrote. | The component renders its own elements, and React owns them. | The component renders native elements with Vue rendering. | The component renders native HTML from its template, and Angular owns state and DOM. |
| Connect | When the elements exist. A root may be enhanced before it is inserted into the document. | A dialog that is open by default is rendered closed on the server and becomes modal after hydration. | A server-rendered open dialog becomes modal after mounting. | A server render leaves a dialog closed, and the browser opens it during view initialization. |
| Update | The application calls a method of the controller, such as `select()` of [Tabs](../components/tabs.md). The options and the DOM structure of a controller are fixed. | The application passes new props. | The application passes new props or a new `v-model` value. | The application writes new inputs or changes the form model. |
| Dispose | `destroy()` of the controller, such as the one of [Tabs](../components/tabs.md), or the function that `enhance()` returned. | The component is unmounted. An open dialog closes and focus returns to its trigger when that element is still connected. | The component is unmounted. An open dialog closes and focus returns to its trigger when that element is still connected. | The component is destroyed. An open dialog closes and focus returns to its trigger when that element is still connected. |

The Connect cells of the three frameworks describe the [Dialog](../components/dialog.md), and the Connect cell of JavaScript describes `createTabs`, which looks for each panel inside its root. The sections below state each stage and the source of its rule.

## Vanilla controllers

A vanilla controller is the object that a factory of `@hawiyah/vanilla` returns. The factory takes an element and enhances the markup inside it, and the application later destroys the controller. The application owns the markup before the controller runs, and the controller owns the attributes and the generated nodes it writes until it is destroyed.

### Create and connect

`enhance()` of `@hawiyah/vanilla` creates a controller for every descendant of the element it receives that carries a supported `data-hw` hook, and for the element itself when it carries one, and it returns one function that releases them all. Without an argument it enhances the document. Call it after the elements exist.

```js title="src/view.js"
import { enhance } from '@hawiyah/vanilla';

const root = document.querySelector('#application');
const destroy = enhance(root);

// Before the application subtree is removed:
destroy();
```

A controller that needs options is created directly. A direct controller and automatic enhancement are not mixed on one element.

```js title="src/tabs.js"
import { createTabs } from '@hawiyah/vanilla';

const tabs = createTabs(document.querySelector('#request-tabs'), {
  overflow: 'scroll',
  onValueChange: value => console.log(value),
});

// When the application is torn down:
tabs.destroy();
```

Repeated `enhance()` calls on the same element are reference counted: a second call shares the existing controller, each returned function releases only its own registration, and the last release destroys the controller. A direct controller is destroyed by its owner, which is the code that created it.

### Update

The options and the DOM structure of a controller are fixed when it is created. To change either, destroy the controller, change the markup or the options, and create it again. A disabled option attribute may change while the controller is active.

The controller exposes the state it holds and methods that change it. The controller of [Tabs](../components/tabs.md) has `value` and `select()`, and `select()` notifies only when it changed the selection. The `setValue()` method of the controller of [Search field](../components/search-field.md) synchronises the controller with a value that the application wrote and notifies nothing.

### Dispose

Every controller, such as the one of [Tabs](../components/tabs.md), has `destroy()`. It restores the attributes and the original input values that the controller changed, removes the nodes and the listeners it generated, and closes a dialog that the controller opened. All of these methods are idempotent, and the function returned by `enhance()` releases once. When a release fails, `enhance()` still releases every other controller and then throws the first error.

Destroying the controller of a [Dialog](../components/dialog.md) closes the dialog it opened and returns focus to the trigger when that element is still connected. A dialog that was already open before the controller was created stays open.

Destroy before the subtree is replaced or removed, so that the attributes and the original input values are restored while the elements are still the application's.

## Who owns a value

A value has one owner at a time. The application owns it when the application passes it in and applies every change that the component reports. The component owns it when the application passes only an initial value. The two are called controlled and uncontrolled.

Table: The ownership of a value in each way of use

| Way | Controlled by the application | Owned by the component |
| --- | --- | --- |
| JavaScript | [Tabs](../components/tabs.md): the application calls `select()` and reads `value`. | [Tabs](../components/tabs.md): the `value` option is the initial selection and the reader's choice changes it. |
| React | [Tabs](../components/tabs.md): `value` with `onValueChange`. [Collapsible](../components/collapsible.md): `open` with `onOpenChange`. | [Tabs](../components/tabs.md): `defaultValue`. [Collapsible](../components/collapsible.md): `defaultOpen`. |
| Vue | [Tabs](../components/tabs.md) and [Collapsible](../components/collapsible.md): `v-model`. | Without `v-model` the component keeps internal state that `defaultValue` initializes, as in [Tabs](../components/tabs.md) and [Collapsible](../components/collapsible.md). A prop left undefined is uncontrolled. |
| Angular | [Tabs](../components/tabs.md): `[(value)]`. A value control, such as [Combobox](../components/combobox.md): the form model of an Angular Forms directive. [Collapsible](../components/collapsible.md): `[(open)]`. | [Combobox](../components/combobox.md): the `value` input sets the initial selection and the component owns it afterwards. Angular has no input for a default value. |

The page of each component lists the exact names of its own members.

### Controlled values

When a value is controlled, the application applies every change that the component reports. A controlled [Combobox](../components/combobox.md) in React reports `onValueChange`, including its empty string when the reader edits the selection, and the application applies it. A controlled control whose application ignores the call shows and submits the application's value again.

In Vue, a change made by the application is never echoed as an event: [Collapsible](../components/collapsible.md) emits `update:modelValue` for the toggle of the reader. In React, `onOpenChange` of a [Combobox](../components/combobox.md) notifies reader actions only, never a change of the `open` prop.

In Angular, a value control takes an Angular Forms directive such as ngModel, or alternatively `[(value)]`, and the two are not bound on the same control. State other than the value has no controlled-only mode: an input written once, such as `open` of [Collapsible](../components/collapsible.md), is the initial state, and the component applies the reader's change and reports it through its change output. Bind `[(open)]` to keep the field of the application in step.

### Uncontrolled values

An uncontrolled component starts from an initial value and then owns it. A [Collapsible](../components/collapsible.md) starts closed, and the initial state is the native `open` attribute in the vanilla markup, `defaultOpen` in React, `defaultValue` in Vue and `open` in Angular. In the example the collapsible is open when the page loads, and from then on the reader's toggle changes it and the application writes nothing.

```html live example=open differences=collapsible-adapter-markup
<details class="hw-collapsible" open>
  <summary>Processing time</summary>
  <div><p>A request is reviewed within five working days of submission.</p></div>
</details>
```

```tsx live example=open
<Collapsible label="Processing time" defaultOpen>
  <p>A request is reviewed within five working days of submission.</p>
</Collapsible>
```

```vue live example=open
<Collapsible label="Processing time" default-value>
  <p>A request is reviewed within five working days of submission.</p>
</Collapsible>
```

```ts live example=open framework=angular
template: `<hw-collapsible label="Processing time" [open]="true">
  <p>A request is reviewed within five working days of submission.</p>
</hw-collapsible>`
```

### Form reset

A native reset of the owning form is a value change made by the form. Every way of use returns the control to a reset target and reports at most once, and only when the reset changed the value.

- JavaScript: each form controller, such as [Combobox](../components/combobox.md), returns to the values authored when it was created, and secondary state is cleared. `hw:change` and the change callback option fire once, and only when the reset changed the state. A controller that is not a form control, such as the one of [Tabs](../components/tabs.md), takes no part in a reset.
- React: a composite control, such as [Combobox](../components/combobox.md), returns to `defaultValue`, else to its empty value, and calls `onValueChange` once when the value changed, also when it is controlled.
- Vue: a value control, such as [Combobox](../components/combobox.md), returns to `defaultValue`, else to its empty value, and emits its update event once when the value changed. When `v-model` is bound and the update is ignored, the next tick writes the bound value back to the native controls.
- Angular: with an Angular Forms directive the form model owns the value and the component changes nothing itself. Without one, the value returns to the value the component held after its first inputs, and the `valueChange` output of a value control, such as [Combobox](../components/combobox.md), emits it once. To reset from code, use the reset methods of Angular Forms.

## One owner per DOM subtree

Each element has one owner, and a second party that changes it breaks the first one's account of it. The owners are fixed by the way of use.

- React owns all the elements that its components render. No vanilla controller is mounted into a React tree.
- Vue renders native elements with Vue rendering, and Angular owns state and DOM.
- The [Getting started](../guides/getting-started.md) guide states that no vanilla controller is mounted into the tree of a React, Vue or Angular component.
- The input group of Angular tracks the presence of a value in the projected native controls after Angular renders, and it needs no vanilla enhancer.
- In the vanilla way, the application owns the markup and a controller owns what it writes into that markup. A direct controller and automatic enhancement are not mixed on one element, and a controller is destroyed before the application replaces its subtree.
- In the vanilla way, a component without a controller, such as the alert, the chip and the notification list, has no state of its own. The application owns its state and removes what it dismisses.

## Cleanup on removal

Removing a component has three parts: the controller or listener is released, a transient state is closed, and focus goes somewhere that still exists.

### Release what the application created

A controller or a helper that the application created is released by the application. The vanilla controllers and `enhance()` are described above. The helper `bindLinkNavigation` of `@hawiyah/core` adds one delegated click listener for a client-side router and renders nothing. The application calls it and no component does, and the handle it returns removes the listener when the application releases it. An application that imports these helpers lists `@hawiyah/core` among its own dependencies. Each adapter pairs the helper with its own removal hook. The React and Vue lines belong in the root component: the function body of the React component, where navigate is the function of the application's router, and the script setup of the Vue component.

```tsx
import { useEffect } from 'react';
import { bindLinkNavigation } from '@hawiyah/core';

useEffect(() => {
  const links = bindLinkNavigation(document, { navigate: ({ path }) => { navigate(path); } });
  return () => links.destroy();
}, [navigate]);
```

```js
import { onBeforeUnmount, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { bindLinkNavigation } from '@hawiyah/core';

const router = useRouter();
let links;
onMounted(() => { links = bindLinkNavigation(document, { navigate: ({ path }) => { void router.push(path); } }); });
onBeforeUnmount(() => links?.destroy());
```

```ts title="src/app.ts"
import { afterNextRender, Component, DestroyRef, inject } from '@angular/core';
import { Router } from '@angular/router';
import { bindLinkNavigation } from '@hawiyah/core';

@Component({ /* ... */ })
export class App {
  constructor() {
    const router = inject(Router), destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const links = bindLinkNavigation(document, { navigate: ({ path }) => { void router.navigateByUrl(path); } });
      destroyRef.onDestroy(() => links.destroy());
    });
  }
}
```

Each example binds the helper once, in the browser, after the component is mounted. Core reads no browser global when a module is evaluated.

### Close transient state

A dialog is the transient state that most often outlives its caller. Closing a [Dialog](../components/dialog.md) returns focus to the element that opened it when that element is still connected. When the dialog is destroyed or unmounted while open, every way of use closes it and returns focus the same way: the vanilla controller when it is destroyed, React in the cleanup of an effect, Vue before it unmounts, and Angular in its destroy hook. A result that arrives after a component is gone is dropped: the [Copy button](../components/copy-button.md) reports nothing after it is unmounted in React and Vue, and nothing after it is destroyed in Angular, and only the latest activation counts.

### Keep focus

When a control removes its own item, focus must go to a neighbour that remains. The helper `prepareRemovalFocus` of `@hawiyah/core` is called before the removal and returns a function that the application runs after it. When focus was on the control and the control is gone, focus moves to the control of the next item, else of the previous one, and when the last item goes the application places focus, or the optional fallback element receives it.

```js
import { prepareRemovalFocus } from '@hawiyah/core';

// container is the list, button the remove control that has focus, chip its item.

const restore = prepareRemovalFocus(container, button, { item: '.hw-chip', control: 'button' });
chip.remove();
restore();
```

The dismissal of an [Alert](../components/alert.md) follows the same rule. The alert never hides itself, so the application removes it and sends focus to what the message was about, never leaving it on the body.

## Events

A component reports a change to the application, and the way it reports it depends on the way of use. The report states the new value or state, and a component reports a change that the reader made.

Table: How each way of use reports a change

| Way | Value | Open state |
| --- | --- | --- |
| JavaScript | [Tabs](../components/tabs.md): the `onValueChange` option, and a bubbling `hw:change` event on the root with the value in `detail`. | [Dialog](../components/dialog.md): the `onOpenChange` option, and `hw:change` with the open state in `detail`. |
| React | [Tabs](../components/tabs.md): `onValueChange`. | [Dialog](../components/dialog.md): `onOpenChange`. |
| Vue | [Tabs](../components/tabs.md): the `update:modelValue` event, which `v-model` binds. | [Dialog](../components/dialog.md): the `update:open` event, which `v-model` on `open` binds. |
| Angular | [Tabs](../components/tabs.md): the `valueChange` output. | [Dialog](../components/dialog.md): the `openChange` output. |

In the vanilla way the detail of `hw:change` differs by controller. The [Combobox](../components/combobox.md) event carries one of three details: the value and the label of the option when the selection changed, the open state when the popup opened or closed, and the query text for every accepted input event, which is typed text only. A selection, a reset or a script write notifies no query. A listener tells the details apart by testing for the member that it needs.

```js
root.addEventListener('hw:change', event => {
  if ('value' in event.detail) {
    // The selection changed.
  }
});
```

Three rules follow from the sources. A change is reported once and only when it changed the value, so a reset that leaves a value as it was reports nothing. In Vue, a change that the application wrote itself is not reported back, and neither is a change of the `open` prop of a [Combobox](../components/combobox.md) in React. When the application owns a value, it applies the change that the component reports.
