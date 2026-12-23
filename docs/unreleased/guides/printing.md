# Printing

A page that is built with Hawiyah can go on paper as it is, because the stylesheet holds rules for print. This guide says what they leave out, open and keep, how a page decides otherwise for one element, and how the page of a confirmation gets its print button.

## What paper shows

The rules are part of styles.css and apply in all four ways of use. Paper has the light colours of the theme, also when the page is in dark mode, and no coloured surface stands behind text. The size of the paper and its margins stay with the reader.

Table: What the stylesheet does with the parts of a page

| On paper | Parts |
| --- | --- |
| Left out: navigation | Skip links, [Breadcrumb](../components/breadcrumb.md), [Secondary nav](../components/secondary-nav.md), [Side navigation](../components/side-navigation.md), [Navigation drawer](../components/navigation-drawer.md), [Mobile top bar](../components/mobile-top-bar.md) and [Pagination](../components/pagination.md). |
| Left out: what asks, reports or lies over the page | [Site verification](../components/site-verification.md), [Cookie consent](../components/cookie-consent.md), [Toast region](../components/toast-region.md), [Feedback](../components/feedback.md), [Filter panel](../components/filter-panel.md), open menus, popovers and lists, a toolbar and every button. |
| Reduced | The [Portal header](../components/portal-header.md) to its brand, and the [Portal footer](../components/portal-footer.md) to its legal line. |
| Printed in full | The closed questions of an [Accordion](../components/accordion.md), a closed [Collapsible](../components/collapsible.md), every slide of a [Carousel](../components/carousel.md), and a table, a text field or another area that scrolls on the screen. |
| Moved | A sticky header stands at the top of the first page only, and a side column comes after the main column. |
| Printed with its colour | Icons, badges, the value of a progress bar or a meter, the marks of a stepper and of a timeline, and the chosen options of a form. |

[Tabs](../components/tabs.md) print the open panel. An open [Dialog](../components/dialog.md) or [Drawer](../components/drawer.md) prints alone and in full length, because it covers everything else. A new page does not begin inside a card, a table row or a picture, nor between a heading and what follows it, and the head of a table comes again on each page. In a text with the class `hw-prose`, a link whose address begins with http has the address behind it.

## Deciding for one element

The attribute `data-hw-print` works on any element, in all four ways of use.

Table: Values of data-hw-print

| Attribute | Purpose |
| --- | --- |
| `data-hw-print="hide"` | The element is not printed. |
| `data-hw-print="only"` | The element is printed and is not on the screen, for a sentence that only a reader of the paper needs. |
| `data-hw-print="show"` | A part that the stylesheet leaves out is printed, for example a side navigation that serves as the table of contents. A button inside that part stays out. |

```html title="opening-hours.html"
<p data-hw-print="hide">Choose a branch to see its opening hours.</p>
<p data-hw-print="only">The current opening hours are on www.example.gov.sa.</p>
```

A colour that the application sets itself keeps its value on paper. The dark colour of a brand therefore stands in the function light-dark(), which gives the first colour on paper, or in a rule inside @media screen.

```css title="src/agency-theme.css"
[data-hw-theme="custom"],
[data-hw-theme="custom"] [data-hw-mode] {
  --hw-color-primary: light-dark(#1754a6, #7fb2f0);
  --hw-color-on-primary: light-dark(#ffffff, #0b1f3a);
}
```

The variables that createThemeVariables returns stand in a `style` attribute, so they apply on paper as they are. Those of the mode system are pairs of this kind, and light on paper. [Themes and typography](../guides/theming.md) shows how an application writes a theme into its stylesheet instead.

## A print button

A print button is a [Button](../components/button.md) that calls the function print of the browser. There is no component for it. The button needs a script, so it appears when the script runs: a page of the server without its script has no button that does nothing. Paper leaves it out like every other button.

The function below is the same in all four ways of use, and is valid as JavaScript and as TypeScript. The stylesheet prints a closed question open with the pseudo-element ::details-content, which Chrome and Edge before version 131, Safari before 18.4 and Firefox before 143 do not know. In those browsers the function opens the questions while the page is printed. A reader who prints from the menu of such a browser gets them as they are on the screen.

```js title="print-page.js"
export function printPage() {
  if (!CSS.supports('selector(::details-content)')) {
    const closed = [...document.querySelectorAll('.hw-accordion-item:not([open]), .hw-collapsible:not([open])')];
    const printing = new AbortController();
    // The components take no notice, so the page is afterwards as it was before.
    addEventListener('toggle', event => event.stopImmediatePropagation(), { capture: true, signal: printing.signal });
    closed.forEach(details => details.setAttribute('open', ''));
    addEventListener('afterprint', () => {
      closed.forEach(details => details.removeAttribute('open'));
      setTimeout(() => printing.abort());
    }, { once: true });
  }
  window.print();
}
```

```html title="confirmation.html"
<button class="hw-button" type="button" data-variant="secondary" data-size="md" id="print" hidden>Print</button>
<script type="module" src="/scripts/print-button.js"></script>
```

```js title="scripts/print-button.js"
import { printPage } from './print-page.js';

const button = document.getElementById('print');
button.addEventListener('click', printPage);
button.hidden = false;
```

```tsx title="src/PrintButton.tsx"
import { useEffect, useState } from 'react';
import { Button } from '@hawiyah/react';
import { printPage } from './print-page';

export function PrintButton() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready && <Button variant="secondary" onClick={printPage}>Print</Button>;
}
```

```vue title="src/PrintButton.vue"
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Button } from '@hawiyah/vue';
import { printPage } from './print-page';

const ready = ref(false);
onMounted(() => { ready.value = true; });
</script>

<template>
  <Button v-if="ready" variant="secondary" @click="printPage">Print</Button>
</template>
```

```ts title="src/app/print-button.ts"
import { afterNextRender, Component, signal } from '@angular/core';
import { HwButtonDirective } from '@hawiyah/angular';
import { printPage } from './print-page';

@Component({
  selector: 'app-print-button',
  imports: [HwButtonDirective],
  template: `@if (ready()) {<button hwButton variant="secondary" (click)="print()">Print</button>}`,
})
export class PrintButton {
  protected readonly ready = signal(false);
  protected readonly print = printPage;
  constructor() { afterNextRender(() => this.ready.set(true)); }
}
```

## The page of a confirmation

A printed confirmation is kept as a receipt, so it states what the screen leaves to the browser: the date of the request and the address of the page. [Confirmation panel](../components/confirmation-panel.md) prints its heading, the reference number and the next steps, and leaves out the copy button and the actions.

```html title="confirmation.html"
<section class="hw-confirmation" data-tone="success" aria-labelledby="sent-title">
  <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>
  <h1 class="hw-confirmation-title" id="sent-title" tabindex="-1">Request sent</h1>
  <p class="hw-confirmation-reference"><span>Request number</span> <bdi class="hw-confirmation-reference-value">HW-2026-004512</bdi></p>
  <div class="hw-confirmation-content">
    <p>Sent on <time datetime="2026-03-12">12 March 2026</time>.</p>
    <p data-hw-print="only">The state of the request is on www.example.gov.sa/requests.</p>
  </div>
</section>
```

In React, Vue and Angular the two paragraphs are the content of the component. The date is the one that the server recorded, not the day on which the page is printed.

## Sources

The statements of this guide are checked in a browser on a confirmation, on the page of a service, on a table of a hundred rows and on an article, in Arabic and in English, from light and from dark mode. The PDF files come from Chromium; Firefox and WebKit show the same rules in their print preview for tests. On the paper of a printer nothing was checked.
