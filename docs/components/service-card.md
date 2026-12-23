# ServiceCard

ServiceCard summarises one service in an article: a title with an optional category, a description, a list of facts and one action. The application owns the destination and the action; the card does not start the service itself.

## Example

The title names the service. The category, the description and the facts help a reader compare services, and the action is a link whose text names the service.

Use ServiceCard for one service among others. For the page of the service itself use [ServiceDetails](./service-details.md), and for other content, such as the state of a request, use [Card](./card.md).

```html live example=basic differences=service-card-angular-variant-icon
<article class="hw-card hw-service-card">
  <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Documents</span><h3>Copy of a document</h3></div></header>
  <div class="hw-card-body">
    <p>Request a certified copy of a document held on your record.</p>
    <dl class="hw-description-list"><div><dt>Duration</dt><dd>3 days</dd></div><div><dt>Fee</dt><dd>Free</dd></div></dl>
  </div>
  <footer class="hw-card-footer"><a class="hw-link" href="/services/document-copy">Request a copy of a document</a></footer>
</article>
```

```tsx live example=basic
<ServiceCard
  title="Copy of a document"
  category="Documents"
  description="Request a certified copy of a document held on your record."
  metadata={[
    { term: 'Duration', description: '3 days' },
    { term: 'Fee', description: 'Free' },
  ]}
  href="/services/document-copy"
  actionLabel="Request a copy of a document"
/>
```

```vue live example=basic
<ServiceCard
  title="Copy of a document"
  category="Documents"
  description="Request a certified copy of a document held on your record."
  :metadata="[
    { term: 'Duration', description: '3 days' },
    { term: 'Fee', description: 'Free' },
  ]"
  href="/services/document-copy"
  action-label="Request a copy of a document"
/>
```

```ts live example=basic framework=angular
template: `<hw-service-card
  title="Copy of a document"
  category="Documents"
  description="Request a certified copy of a document held on your record."
  [metadata]="[
    { term: 'Duration', description: '3 days' },
    { term: 'Fee', description: 'Free' },
  ]"
  href="/services/document-copy"
  actionLabel="Request a copy of a document"
/>`
```

## Variants and states

### Cards in a list of services

Place the cards of a group in a [Grid](./grid.md) below the heading of the group. The cards of a row have the same height, and their actions stand at the bottom. Give each card the same facts in the same order, so that a reader can compare the services. The heading of the group names the category here, so the cards leave it out.

The title is a third-level heading unless `headingLevel` sets another level. Choose the level below the heading of the group: here that heading is at the third level, so the cards take level 4.

```html live example=list differences=service-card-angular-variant-icon
<section class="hw-stack">
  <h3>Commercial licences</h3>
  <div class="hw-grid" style="--hw-layout-min-item: 16rem; --hw-layout-columns: auto-fit">
    <article class="hw-card hw-service-card">
      <header class="hw-card-header"><div><h4>New licence</h4></div></header>
      <div class="hw-card-body">
        <p>Apply for a licence for a new activity at one address.</p>
        <dl class="hw-description-list"><div><dt>Duration</dt><dd>3 days</dd></div><div><dt>Fee</dt><dd>Free</dd></div></dl>
      </div>
      <footer class="hw-card-footer"><a class="hw-link" href="/licences/new">Apply for a new licence</a></footer>
    </article>
    <article class="hw-card hw-service-card">
      <header class="hw-card-header"><div><h4>Licence renewal</h4></div></header>
      <div class="hw-card-body">
        <p>Renew a licence before it expires.</p>
        <dl class="hw-description-list"><div><dt>Duration</dt><dd>1 day</dd></div><div><dt>Fee</dt><dd>Free</dd></div></dl>
      </div>
      <footer class="hw-card-footer"><a class="hw-link" href="/licences/renewal">Renew a licence</a></footer>
    </article>
    <article class="hw-card hw-service-card">
      <header class="hw-card-header"><div><h4>Licence cancellation</h4></div></header>
      <div class="hw-card-body">
        <p>Close an activity and cancel its licence.</p>
        <dl class="hw-description-list"><div><dt>Duration</dt><dd>2 days</dd></div><div><dt>Fee</dt><dd>Free</dd></div></dl>
      </div>
      <footer class="hw-card-footer"><a class="hw-link" href="/licences/cancellation">Cancel a licence</a></footer>
    </article>
  </div>
</section>
```

```tsx live example=list
import { Grid, ServiceCard } from '@hawiyah/react';

const services = [
  {
    title: 'New licence',
    description: 'Apply for a licence for a new activity at one address.',
    metadata: [{ term: 'Duration', description: '3 days' }, { term: 'Fee', description: 'Free' }],
    href: '/licences/new',
    actionLabel: 'Apply for a new licence',
  },
  {
    title: 'Licence renewal',
    description: 'Renew a licence before it expires.',
    metadata: [{ term: 'Duration', description: '1 day' }, { term: 'Fee', description: 'Free' }],
    href: '/licences/renewal',
    actionLabel: 'Renew a licence',
  },
  {
    title: 'Licence cancellation',
    description: 'Close an activity and cancel its licence.',
    metadata: [{ term: 'Duration', description: '2 days' }, { term: 'Fee', description: 'Free' }],
    href: '/licences/cancellation',
    actionLabel: 'Cancel a licence',
  },
];

export default function Example() {
  return (
    <section className="hw-stack">
      <h3>Commercial licences</h3>
      <Grid minItemWidth="16rem">
        {services.map((service) => (
          <ServiceCard key={service.href} headingLevel={4} {...service} />
        ))}
      </Grid>
    </section>
  );
}
```

```vue live example=list
<script setup lang="ts">
import { Grid, ServiceCard } from '@hawiyah/vue';

const services = [
  {
    title: 'New licence',
    description: 'Apply for a licence for a new activity at one address.',
    metadata: [{ term: 'Duration', description: '3 days' }, { term: 'Fee', description: 'Free' }],
    href: '/licences/new',
    actionLabel: 'Apply for a new licence',
  },
  {
    title: 'Licence renewal',
    description: 'Renew a licence before it expires.',
    metadata: [{ term: 'Duration', description: '1 day' }, { term: 'Fee', description: 'Free' }],
    href: '/licences/renewal',
    actionLabel: 'Renew a licence',
  },
  {
    title: 'Licence cancellation',
    description: 'Close an activity and cancel its licence.',
    metadata: [{ term: 'Duration', description: '2 days' }, { term: 'Fee', description: 'Free' }],
    href: '/licences/cancellation',
    actionLabel: 'Cancel a licence',
  },
];
</script>

<template>
  <section class="hw-stack">
    <h3>Commercial licences</h3>
    <Grid min-item-width="16rem">
      <ServiceCard v-for="service in services" :key="service.href" v-bind="service" :heading-level="4" />
    </Grid>
  </section>
</template>
```

```ts live example=list framework=angular
import { Component } from '@angular/core';
import { HwGridComponent, HwServiceCardComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwGridComponent, HwServiceCardComponent],
  template: `
    <section class="hw-stack">
      <h3>Commercial licences</h3>
      <hw-grid minItemWidth="16rem">
        @for (service of services; track service.href) {
          <hw-service-card
            [headingLevel]="4"
            [title]="service.title"
            [description]="service.description"
            [metadata]="service.metadata"
            [href]="service.href"
            [actionLabel]="service.actionLabel"
          />
        }
      </hw-grid>
    </section>
  `,
})
export class ExampleComponent {
  readonly services = [
    {
      title: 'New licence',
      description: 'Apply for a licence for a new activity at one address.',
      metadata: [{ term: 'Duration', description: '3 days' }, { term: 'Fee', description: 'Free' }],
      href: '/licences/new',
      actionLabel: 'Apply for a new licence',
    },
    {
      title: 'Licence renewal',
      description: 'Renew a licence before it expires.',
      metadata: [{ term: 'Duration', description: '1 day' }, { term: 'Fee', description: 'Free' }],
      href: '/licences/renewal',
      actionLabel: 'Renew a licence',
    },
    {
      title: 'Licence cancellation',
      description: 'Close an activity and cancel its licence.',
      metadata: [{ term: 'Duration', description: '2 days' }, { term: 'Fee', description: 'Free' }],
      href: '/licences/cancellation',
      actionLabel: 'Cancel a licence',
    },
  ];
}
```

### Icon

An icon before the title marks the kind of service. The card draws a tile around it, so give the card an [Icon](./icon.md): a [FeaturedIcon](./featured-icon.md) would bring a second tile. Assistive technology skips the whole region, including a label of the icon, so the title and the category have to name the service.

```html live example=icon differences=service-card-angular-variant-icon
<article class="hw-card hw-service-card">
  <header class="hw-card-header"><div class="hw-service-card-icon" aria-hidden="true"><span class="hw-icon" data-icon="file-01" aria-hidden="true"></span></div><div><span class="hw-badge" data-tone="neutral">Documents</span><h3>Document status</h3></div></header>
  <div class="hw-card-body">
    <p>Check the status of a document request.</p>
  </div>
  <footer class="hw-card-footer"><a class="hw-link" href="/services/document-status">Check the status of a document request</a></footer>
</article>
```

```tsx live example=icon
<ServiceCard
  title="Document status"
  category="Documents"
  description="Check the status of a document request."
  icon={<Icon name="file-01" />}
  href="/services/document-status"
  actionLabel="Check the status of a document request"
/>
```

```vue live example=icon
<ServiceCard
  title="Document status"
  category="Documents"
  description="Check the status of a document request."
  href="/services/document-status"
  action-label="Check the status of a document request"
>
  <template #icon><Icon name="file-01" /></template>
</ServiceCard>
```

```ts live example=icon framework=angular
template: `<hw-service-card
  title="Document status"
  category="Documents"
  description="Check the status of a document request."
  href="/services/document-status"
  actionLabel="Check the status of a document request"
>
  <hw-icon hwServiceIcon name="file-01" />
</hw-service-card>`
```

### Custom action

The link that the card renders from `href` looks like a link in a text. For another look or for a command, the application supplies the action itself: a link with the look of a button where the action leads to another page, or a [Button](./button.md) where it starts something on this page. The two actions of the example look alike, and the element tells assistive technology which of them is a link and which is a button.

A custom action takes the place of the link, so such a card needs neither `href` nor `actionLabel`. It is the `action` prop in React, the `action` slot in Vue and content marked `hwServiceAction` in Angular.

```html live example=action differences=service-card-angular-variant-icon
<div class="hw-grid" style="--hw-layout-min-item: 16rem; --hw-layout-columns: auto-fit">
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><h3>Address registration</h3></div></header>
    <div class="hw-card-body"><p>Register the address of your establishment.</p></div>
    <footer class="hw-card-footer"><a class="hw-button" href="/services/address" data-variant="secondary" data-size="md">Register an address</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><h3>Profile update</h3></div></header>
    <div class="hw-card-body"><p>Update the contact details on your profile.</p></div>
    <footer class="hw-card-footer"><button class="hw-button" type="button" data-variant="secondary" data-size="md">Start update</button></footer>
  </article>
</div>
```

```tsx live example=action
<Grid minItemWidth="16rem">
  <ServiceCard
    title="Address registration"
    description="Register the address of your establishment."
    action={<a className="hw-button" href="/services/address" data-variant="secondary" data-size="md">Register an address</a>}
  />
  <ServiceCard
    title="Profile update"
    description="Update the contact details on your profile."
    action={<Button variant="secondary">Start update</Button>}
  />
</Grid>
```

```vue live example=action
<Grid min-item-width="16rem">
  <ServiceCard title="Address registration" description="Register the address of your establishment.">
    <template #action><a class="hw-button" href="/services/address" data-variant="secondary" data-size="md">Register an address</a></template>
  </ServiceCard>
  <ServiceCard title="Profile update" description="Update the contact details on your profile.">
    <template #action><Button variant="secondary">Start update</Button></template>
  </ServiceCard>
</Grid>
```

```ts live example=action framework=angular
template: `<hw-grid minItemWidth="16rem">
  <hw-service-card title="Address registration" description="Register the address of your establishment.">
    <a hwButton hwServiceAction variant="secondary" href="/services/address">Register an address</a>
  </hw-service-card>
  <hw-service-card title="Profile update" description="Update the contact details on your profile.">
    <button hwButton hwServiceAction variant="secondary">Start update</button>
  </hw-service-card>
</hw-grid>`
```

### Service that is not available

A card without `href` and without a custom action only informs. Use it while a service cannot be started, and state the reason or the date in words, because nothing else in the card tells it.

```html live example=unavailable differences=service-card-angular-variant-icon
<article class="hw-card hw-service-card">
  <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Documents</span><h3>Correction of a document</h3></div></header>
  <div class="hw-card-body">
    <p>Ask for the correction of a document held on your record.</p>
    <dl class="hw-description-list"><div><dt>Availability</dt><dd>Suspended until 4 April</dd></div></dl>
  </div>
</article>
```

```tsx live example=unavailable
<ServiceCard
  title="Correction of a document"
  category="Documents"
  description="Ask for the correction of a document held on your record."
  metadata={[{ term: 'Availability', description: 'Suspended until 4 April' }]}
/>
```

```vue live example=unavailable
<ServiceCard
  title="Correction of a document"
  category="Documents"
  description="Ask for the correction of a document held on your record."
  :metadata="[{ term: 'Availability', description: 'Suspended until 4 April' }]"
/>
```

```ts live example=unavailable framework=angular
template: `<hw-service-card
  title="Correction of a document"
  category="Documents"
  description="Ask for the correction of a document held on your record."
  [metadata]="[{ term: 'Availability', description: 'Suspended until 4 April' }]"
/>`
```

### Appearance

`featured` draws a border and a line at the top in the primary colour, for the one service of a page that most readers look for. `outlined` draws a thin border in place of the shadow. `compact` leaves less space between the title, the body and the action. The values `flat`, `elevated` and `ghost` of [Card](./card.md) work here as well. A reader who does not see the colour learns nothing from it, so the first card also says in its category why it stands out.

React takes the values of Card in `variant`, and `featured` and `compact` in the attribute `data-variant`. In Vue write every value in `data-variant`, as in the markup. In Angular the input `variant` takes all of them.

```html live example=appearance differences=service-card-angular-variant-icon
<div class="hw-grid" style="--hw-layout-min-item: 16rem; --hw-layout-columns: auto-fit">
  <article class="hw-card hw-service-card" data-variant="featured">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Most requested</span><h3>Document renewal</h3></div></header>
    <div class="hw-card-body"><p>Renew a document before it expires.</p></div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/document-renewal">Renew a document</a></footer>
  </article>
  <article class="hw-card hw-service-card" data-variant="outlined">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Documents</span><h3>Document delivery</h3></div></header>
    <div class="hw-card-body"><p>Have a document sent to your address.</p></div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/document-delivery">Request a document delivery</a></footer>
  </article>
  <article class="hw-card hw-service-card" data-variant="compact">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">Documents</span><h3>Document check</h3></div></header>
    <div class="hw-card-body"><p>Check whether a document is still valid.</p></div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/document-check">Check a document</a></footer>
  </article>
</div>
```

```tsx live example=appearance
<Grid minItemWidth="16rem">
  <ServiceCard
    data-variant="featured"
    title="Document renewal"
    category="Most requested"
    description="Renew a document before it expires."
    href="/services/document-renewal"
    actionLabel="Renew a document"
  />
  <ServiceCard
    variant="outlined"
    title="Document delivery"
    category="Documents"
    description="Have a document sent to your address."
    href="/services/document-delivery"
    actionLabel="Request a document delivery"
  />
  <ServiceCard
    data-variant="compact"
    title="Document check"
    category="Documents"
    description="Check whether a document is still valid."
    href="/services/document-check"
    actionLabel="Check a document"
  />
</Grid>
```

```vue live example=appearance
<Grid min-item-width="16rem">
  <ServiceCard
    data-variant="featured"
    title="Document renewal"
    category="Most requested"
    description="Renew a document before it expires."
    href="/services/document-renewal"
    action-label="Renew a document"
  />
  <ServiceCard
    data-variant="outlined"
    title="Document delivery"
    category="Documents"
    description="Have a document sent to your address."
    href="/services/document-delivery"
    action-label="Request a document delivery"
  />
  <ServiceCard
    data-variant="compact"
    title="Document check"
    category="Documents"
    description="Check whether a document is still valid."
    href="/services/document-check"
    action-label="Check a document"
  />
</Grid>
```

```ts live example=appearance framework=angular
template: `<hw-grid minItemWidth="16rem">
  <hw-service-card
    variant="featured"
    title="Document renewal"
    category="Most requested"
    description="Renew a document before it expires."
    href="/services/document-renewal"
    actionLabel="Renew a document"
  />
  <hw-service-card
    variant="outlined"
    title="Document delivery"
    category="Documents"
    description="Have a document sent to your address."
    href="/services/document-delivery"
    actionLabel="Request a document delivery"
  />
  <hw-service-card
    variant="compact"
    title="Document check"
    category="Documents"
    description="Check whether a document is still valid."
    href="/services/document-check"
    actionLabel="Check a document"
  />
</hw-grid>`
```

## API

### JavaScript

Table: Attributes of the hw-service-card element

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `class` | `'hw-service-card'` | `true` | — |
| `data-variant` | `'compact' \| 'featured'` | `false` | — |

ServiceCard has no JavaScript controller: the markup is the API. Write an `article` with the classes `hw-card` and `hw-service-card`, and in it the three parts of a card.

A `header` with the class `hw-card-header` holds one `div`. In this `div` stand the category, in a `span` with the class `hw-badge`, and the heading with the title, which is not a link. An optional icon stands before the `div`, in a `div` of its own with the class `hw-service-card-icon` and `aria-hidden="true"`.

A `div` with the class `hw-card-body` holds the description in a `p` and the facts in a `dl` with the class `hw-description-list`, in which a `div` groups each `dt` with its `dd`.

A `footer` with the class `hw-card-footer` holds the action. Leave the `footer` out of a card without an action.

`data-variant` takes `featured` and `compact`, and also the values of [Card](./card.md). Without it the card has the default appearance.

### React

Table: Props of ServiceCard

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `ReactNode` | `true` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | — |
| `category` | `ReactNode` | `false` | — |
| `description` | `ReactNode` | `false` | — |
| `metadata` | `readonly DescriptionItem[]` | `false` | — |
| `icon` | `ReactNode` | `false` | — |
| `href` | `string` | `false` | — |
| `actionLabel` | `string` | `false` | — |
| `action` | `ReactNode` | `false` | — |
| `target` | `string` | `false` | — |
| `rel` | `string` | `false` | — |
| `variant` | `'default' \| 'flat' \| 'elevated' \| 'outlined' \| 'ghost'` | `false` | — |
| `disabled` | `boolean` | `false` | — |

`title` is the only required prop, and `headingLevel` is 3 unless it is set. `title`, `description`, `category` and the `term` and `description` of each item of `metadata` take any React node. The card places `description` in a `p`, so give it text or inline elements. An empty `metadata` renders no list. The children follow the facts in the body.

With `href` the card renders a [Link](./link.md) in the footer. `actionLabel` is its whole text, and the type asks for it with `href`. `action` takes the place of this link, and `href` then has no effect. A card with neither of them has no footer.

`target` and `rel` are written on the `article` and do not reach the link. Where the action opens a new window, pass a [Link](./link.md) with `external` as `action`, and say so in its text.

`disabled` greys the card and cancels a click on the link, but it does not make the action unavailable. The link keeps its address and stays in the tab order, assistive technology is not told about the state, and the handler of a custom action still runs. For a service that is not available, leave out `href` and `action` instead, as under [Service that is not available](#service-that-is-not-available).

The other attributes of an `article`, such as `className` and `id`, reach the element.

### Vue

Table: Props, events and slots of ServiceCard

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `title` | prop | `string` | `true` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `category` | prop | `string` | `false` | — |
| `description` | prop | `string` | `false` | — |
| `metadata` | prop | `readonly DescriptionItem[]` | `false` | — |
| `href` | prop | `string` | `false` | — |
| `actionLabel` | prop | `string` | `false` | — |
| `icon` | slot | — | `false` | — |
| `default` | slot | — | `false` | — |
| `action` | slot | — | `false` | — |

`title` is the only required prop. The texts are strings; the `description` of an item of `metadata` also takes a VNode. An empty `metadata` renders no list. The `icon` slot fills the tile in the header, and the default slot follows the facts in the body.

With `href` the card renders a [Link](./link.md) in the footer, and `actionLabel` is its whole text. The type does not ask for `actionLabel`; where it is missing, the console reports it in development and the link has no name. The `action` slot takes the place of this link. A card with neither of them has no footer.

Where the action opens a new window, put a [Link](./link.md) with `external` into the `action` slot, and say so in its text.

The attributes that are not props reach the `article`. Among them is `data-variant`, which sets the appearance.

### Angular

Table: Inputs, outputs and content of hw-service-card

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `title` | input | `string` | `true` | — |
| `headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `category` | input | `string` | `false` | `''` |
| `description` | input | `string` | `false` | `''` |
| `metadata` | input | `readonly HwDescriptionItem[]` | `false` | `[]` |
| `href` | input | `string` | `false` | `''` |
| `actionLabel` | input | `string` | `false` | `''` |
| `variant` | input | `'default' \| 'flat' \| 'elevated' \| 'outlined' \| 'ghost' \| 'compact' \| 'featured'` | `false` | `'default'` |
| `[hwServiceIcon]` | content | — | `false` | — |
| `*` | content | — | `false` | — |
| `[hwServiceAction]` | content | — | `false` | — |

`HwServiceCardComponent` applies to `hw-service-card` and renders the `article` inside it. `title` is the only required input. All texts are strings, including the `term` and the `description` of each item of `metadata`. An empty `metadata` renders no list. Content marked `hwServiceIcon` fills the tile in the header, and other content follows the facts in the body.

With `href` the card renders a link in the footer, and `actionLabel` is its whole text. The compiler does not ask for `actionLabel`; where it is missing, the console reports it in development and the link has no name. Content marked `hwServiceAction` takes the place of this link.

To give a destination the look of a button, mark an `a` element with `hwButton` and `hwServiceAction` and write its `href`. Where the action opens a new window, make it a [Link](./link.md): mark the `a` element with `hwLink`, `external` and `hwServiceAction`, and say so in its text.

`variant` is written to `data-variant` of the `article`, the default value included. The region of the icon and the footer are always rendered, and the stylesheet hides them while they are empty. Attributes that are not inputs, such as `class` and `id`, stay on `hw-service-card`.

## Accessibility

ServiceCard is an `article` whose header holds the title as a heading. The card as a whole is not interactive. Its action is a native link or the element that the application supplies, and the keyboard works as on that element.

- The title is not a link, so the action is the only stop of <kbd>Tab</kbd> in the card unless the application adds other links or buttons to the body.
- The text of the link is its accessible name, and the card adds nothing to it. Name the service in it, such as "Request a copy of a document": several cards that all say "Apply" give a reader who goes through the links alone no way to tell them apart.
- Set `headingLevel` to the level below the heading above the cards, so that the outline of the page has no gap. The title looks the same at every level.
- The region of the icon is hidden from assistive technology. Write in words what the icon stands for.
- The facts are a `dl`, in which each term stands in one group with its description.
- The appearance of the card tells assistive technology nothing. State in words, in the description or in the facts, that a service is suspended or closed.
- A card has one action. Further actions belong on the page that the action opens.

## RTL and localisation

ServiceCard has no built-in text. The application writes the title, the category, the description, the facts and the text of the action in the language of the page. The card follows the direction of the page, so the icon, the title and the action start at the reading start in Arabic and in English.

- A fact is printed as the application writes it. The application chooses the numerals and the unit of a duration or a fee.
- The text of the action is a whole phrase in each language. The card does not join it from parts.
- Titles and descriptions wrap. The other cards of the row take the height of the longest one, so a language with longer texts needs no layout of its own.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of ServiceCard; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- ServiceCard is listed among the platform patterns of the component scope in the [coverage notes](../coverage.md). It is composed of the card, the badge, the description list and the link of the library.
- The padding, the radius and the shadow are those of Card, which the [card notes](../nic-cards.md) map to the supplied Platforms Code style sheet. The notes record no card for a service and no counterpart of `featured` and `compact`.
- The [foundation reference](../dga-reference.md) records the facts that the service template gives about a service: the audience, the duration, the channels, the cost, the contact and the way to common questions. It also records that the components do not invent such facts; `metadata` takes them from the application.
- Row 118 of the [checklist review](../dga-checklist-review.md) asks for clear call-to-action buttons on cards that a reader can act on, and leaves them optional on cards that only inform. The footer of ServiceCard is the place for this action: the link that the card renders from `href` has the look of a link, and a custom action can have the look of a button.
