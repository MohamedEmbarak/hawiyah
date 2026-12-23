# FeaturedIcon

FeaturedIcon shows an icon on a tile of 32 to 56px, in the colour of a tone. It is decoration beside a title or a text, and it takes the place of Icon where a picture is larger than 24px.

## Example

The tile stands beside the title of a service. The title says what the service is, so the tile is hidden from assistive technology.

```html live example=basic static
<div class="hw-inline">
  <span class="hw-icon-background" data-variant="featured" data-size="lg" aria-hidden="true"><span class="hw-icon" data-icon="building-03"></span></span>
  <strong>Renew a commercial registration</strong>
</div>
```

```tsx live example=basic
<div className="hw-inline">
  <FeaturedIcon icon="building-03" size="lg" />
  <strong>Renew a commercial registration</strong>
</div>
```

```vue live example=basic
<div class="hw-inline">
  <FeaturedIcon icon="building-03" size="lg" />
  <strong>Renew a commercial registration</strong>
</div>
```

```ts live example=basic framework=angular
template: `<div class="hw-inline">
  <hw-featured-icon icon="building-03" size="lg" />
  <strong>Renew a commercial registration</strong>
</div>`
```

Use [Icon](./icon.md) for a picture of up to 24px, such as one in a button or beside a line of text. The tile is not a control: a button that shows an icon and no text is an [IconButton](./icon-button.md).

## Variants and states

### Tone

`tone` sets the colour of the tile. `primary` and `neutral` are for general content, and a tile without `tone` is `primary`. The other four belong to a status, so use them only where the text beside the tile states that status.

```html live example=tones static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="primary" aria-hidden="true"><span class="hw-icon" data-icon="briefcase-01"></span></span>
    <span>Services for establishments</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="neutral" aria-hidden="true"><span class="hw-icon" data-icon="folder-01"></span></span>
    <span>Archived requests</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="info" aria-hidden="true"><span class="hw-icon" data-icon="information-circle"></span></span>
    <span>The request is under review</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="success" aria-hidden="true"><span class="hw-icon" data-icon="checkmark-circle-02"></span></span>
    <span>The registration is renewed</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="warning" aria-hidden="true"><span class="hw-icon" data-icon="alert-02"></span></span>
    <span>The registration expires soon</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="danger" aria-hidden="true"><span class="hw-icon" data-icon="cancel-circle"></span></span>
    <span>The request is rejected</span>
  </div>
</div>
```

```tsx live example=tones
<div className="hw-stack">
  <div className="hw-inline">
    <FeaturedIcon icon="briefcase-01" tone="primary" />
    <span>Services for establishments</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="folder-01" tone="neutral" />
    <span>Archived requests</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="information-circle" tone="info" />
    <span>The request is under review</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="checkmark-circle-02" tone="success" />
    <span>The registration is renewed</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="alert-02" tone="warning" />
    <span>The registration expires soon</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="cancel-circle" tone="danger" />
    <span>The request is rejected</span>
  </div>
</div>
```

```vue live example=tones
<div class="hw-stack">
  <div class="hw-inline">
    <FeaturedIcon icon="briefcase-01" tone="primary" />
    <span>Services for establishments</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="folder-01" tone="neutral" />
    <span>Archived requests</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="information-circle" tone="info" />
    <span>The request is under review</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="checkmark-circle-02" tone="success" />
    <span>The registration is renewed</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="alert-02" tone="warning" />
    <span>The registration expires soon</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="cancel-circle" tone="danger" />
    <span>The request is rejected</span>
  </div>
</div>
```

```ts live example=tones framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-featured-icon icon="briefcase-01" tone="primary" />
    <span>Services for establishments</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="folder-01" tone="neutral" />
    <span>Archived requests</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="information-circle" tone="info" />
    <span>The request is under review</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="checkmark-circle-02" tone="success" />
    <span>The registration is renewed</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="alert-02" tone="warning" />
    <span>The registration expires soon</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="cancel-circle" tone="danger" />
    <span>The request is rejected</span>
  </div>
</div>`
```

Table: Tones of FeaturedIcon

| Tone | Used for |
| --- | --- |
| `primary` | A service, a section or another part of the content that the page presents. |
| `neutral` | Content that stands back, such as an archive or a help text. |
| `info` | A fact about the state of something, such as a request under review. |
| `success` | A step or a request that is completed. |
| `warning` | A matter that needs attention before it becomes a problem, such as a registration that expires soon. |
| `danger` | A failure, a rejection or a loss of data. |

The object `toneIcons` of `@hawiyah/core` names one packaged icon for each status, and the example uses these icons.

### Size

`size` takes `sm`, `md`, `lg` or `xl`: a tile of 32, 40, 48 or 56px with an icon of 16, 20, 24 or 28px. Without it the tile has 40px. A long text beside the tile does not make it narrower.

```html live example=sizes static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="sm" aria-hidden="true"><span class="hw-icon" data-icon="calendar-03"></span></span>
    <span>Small</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="md" aria-hidden="true"><span class="hw-icon" data-icon="calendar-03"></span></span>
    <span>Medium</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="lg" aria-hidden="true"><span class="hw-icon" data-icon="calendar-03"></span></span>
    <span>Large</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="xl" aria-hidden="true"><span class="hw-icon" data-icon="calendar-03"></span></span>
    <span>Extra large</span>
  </div>
</div>
```

```tsx live example=sizes
<div className="hw-stack">
  <div className="hw-inline">
    <FeaturedIcon icon="calendar-03" size="sm" />
    <span>Small</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="calendar-03" size="md" />
    <span>Medium</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="calendar-03" size="lg" />
    <span>Large</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="calendar-03" size="xl" />
    <span>Extra large</span>
  </div>
</div>
```

```vue live example=sizes
<div class="hw-stack">
  <div class="hw-inline">
    <FeaturedIcon icon="calendar-03" size="sm" />
    <span>Small</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="calendar-03" size="md" />
    <span>Medium</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="calendar-03" size="lg" />
    <span>Large</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="calendar-03" size="xl" />
    <span>Extra large</span>
  </div>
</div>
```

```ts live example=sizes framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-featured-icon icon="calendar-03" size="sm" />
    <span>Small</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="calendar-03" size="md" />
    <span>Medium</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="calendar-03" size="lg" />
    <span>Large</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="calendar-03" size="xl" />
    <span>Extra large</span>
  </div>
</div>`
```

### Style and shape

`iconStyle` takes `light`, `outline` or `dark`: a soft ground in the colour of the tone, a border without a ground, or a ground filled with the colour of the tone. `shape` takes `circle` or `square`, which has rounded corners. Without them the tile is a circle with a soft ground. Give all tiles of a list or a page the same style and shape, so that only the icon and the tone tell them apart.

```html live example=styles static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="lg" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-style="outline" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-style="dark" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span>Circle</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-shape="square" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-style="outline" data-shape="square" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-style="dark" data-shape="square" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span>Square</span>
  </div>
</div>
```

```tsx live example=styles
<div className="hw-stack">
  <div className="hw-inline">
    <FeaturedIcon icon="book-open-01" size="lg" />
    <FeaturedIcon icon="book-open-01" size="lg" iconStyle="outline" />
    <FeaturedIcon icon="book-open-01" size="lg" iconStyle="dark" />
    <span>Circle</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="book-open-01" size="lg" shape="square" />
    <FeaturedIcon icon="book-open-01" size="lg" iconStyle="outline" shape="square" />
    <FeaturedIcon icon="book-open-01" size="lg" iconStyle="dark" shape="square" />
    <span>Square</span>
  </div>
</div>
```

```vue live example=styles
<div class="hw-stack">
  <div class="hw-inline">
    <FeaturedIcon icon="book-open-01" size="lg" />
    <FeaturedIcon icon="book-open-01" size="lg" icon-style="outline" />
    <FeaturedIcon icon="book-open-01" size="lg" icon-style="dark" />
    <span>Circle</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="book-open-01" size="lg" shape="square" />
    <FeaturedIcon icon="book-open-01" size="lg" icon-style="outline" shape="square" />
    <FeaturedIcon icon="book-open-01" size="lg" icon-style="dark" shape="square" />
    <span>Square</span>
  </div>
</div>
```

```ts live example=styles framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-featured-icon icon="book-open-01" size="lg" />
    <hw-featured-icon icon="book-open-01" size="lg" iconStyle="outline" />
    <hw-featured-icon icon="book-open-01" size="lg" iconStyle="dark" />
    <span>Circle</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="book-open-01" size="lg" shape="square" />
    <hw-featured-icon icon="book-open-01" size="lg" iconStyle="outline" shape="square" />
    <hw-featured-icon icon="book-open-01" size="lg" iconStyle="dark" shape="square" />
    <span>Square</span>
  </div>
</div>`
```

## API

### JavaScript

Table: Attributes of the hw-icon-background element

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `class` | `'hw-icon-background'` | `true` | — |
| `data-size` | `'sm' \| 'lg' \| 'xl' \| 'xs'` | `false` | — |
| `data-shape` | `'square'` | `false` | — |
| `data-variant` | `'featured'` | `false` | — |
| `data-tone` | `'danger' \| 'error' \| 'info' \| 'neutral' \| 'success' \| 'warning'` | `false` | — |
| `data-style` | `'outline' \| 'dark'` | `false` | — |

FeaturedIcon has no JavaScript controller. The markup is the API: write a `span` with the class `hw-icon-background` and `data-variant="featured"`, and inside it a `span` with the class `hw-icon` and the name of the icon in `data-icon`. The outer `span` carries `aria-hidden="true"`, or `role="img"` and an `aria-label` when no text stands beside it.

Every other attribute is optional. Without `data-size`, `data-tone`, `data-style` and `data-shape` the tile has 40px, the tone `primary`, the style `light` and the shape `circle`. The table names only the values that change this look; the markup may also write the others, such as `md`. `data-tone="error"` is another word for `danger`.

An element without `data-variant="featured"` is another recipe of the same class: a circle of 48px in the colour of success, or of 30px with `data-size="xs"`.

### React

Table: Props of FeaturedIcon

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `icon` | `IconName` | `true` | — |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl'` | `false` | — |
| `tone` | `'neutral' \| 'primary' \| 'info' \| 'success' \| 'warning' \| 'danger'` | `false` | — |
| `iconStyle` | `'light' \| 'outline' \| 'dark'` | `false` | — |
| `shape` | `'circle' \| 'square'` | `false` | — |
| `directional` | `boolean` | `false` | — |

`icon` takes a packaged name or an icon of the application, and `directional` decides whether it turns, as [Icon](./icon.md) describes. `size`, `tone`, `iconStyle` and `shape` have no default in the component, because the stylesheet gives them: `md`, `primary`, `light` and `circle`. The prop is named `iconStyle`, because `style` is the inline style of the element.

FeaturedIcon renders a `span` with the class `hw-icon-background` that holds the icon, and takes no children. Other props, such as `className`, `id` and `ref`, reach the outer `span`. An `aria-label` or `aria-labelledby` prop makes the tile an image with that name. The package exports the type `FeaturedIconProps`.

### Vue

Table: Props, events and slots of FeaturedIcon

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `icon` | prop | `IconName` | `true` | — |
| `size` | prop | `'sm' \| 'md' \| 'lg' \| 'xl'` | `false` | — |
| `tone` | prop | `'neutral' \| 'primary' \| 'info' \| 'success' \| 'warning' \| 'danger'` | `false` | — |
| `iconStyle` | prop | `'light' \| 'outline' \| 'dark'` | `false` | — |
| `shape` | prop | `'circle' \| 'square'` | `false` | — |
| `directional` | prop | `boolean` | `false` | — |

`icon` takes a packaged name or an icon of the application, and `directional` decides whether it turns, as [Icon](./icon.md) describes. `size`, `tone`, `iconStyle` and `shape` have no default in the component, because the stylesheet gives them: `md`, `primary`, `light` and `circle`. The prop is named `iconStyle`, because `style` is the inline style of the element.

FeaturedIcon renders a `span` with the class `hw-icon-background` that holds the icon. It has no slot and emits no event. Attributes, such as `class` and `id`, reach the outer `span`. An `aria-label` or `aria-labelledby` attribute makes the tile an image with that name.

### Angular

Table: Inputs, outputs and content of hw-featured-icon

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `icon` | input | `IconName` | `true` | — |
| `size` | input | `'sm' \| 'md' \| 'lg' \| 'xl'` | `false` | — |
| `tone` | input | `'neutral' \| 'primary' \| 'info' \| 'success' \| 'warning' \| 'danger'` | `false` | — |
| `iconStyle` | input | `'light' \| 'outline' \| 'dark'` | `false` | — |
| `shape` | input | `'circle' \| 'square'` | `false` | — |
| `directional` | input | `boolean` | `false` | — |

`HwFeaturedIconComponent` applies to `hw-featured-icon`, and its host element is the tile: `class`, `id` and the other attributes written on it stand on the styled element. It takes no content.

`icon` takes a packaged name or an icon of the application, and `directional` decides whether it turns, as [Icon](./icon.md) describes. `size`, `tone`, `iconStyle` and `shape` have no default in the component, because the stylesheet gives them: `md`, `primary`, `light` and `circle`. The input is named `iconStyle`, because `style` is the inline style of the element. An `aria-label` or `aria-labelledby` attribute on the host makes the tile an image with that name.

## Accessibility

The tile is decoration and carries `aria-hidden="true"`: assistive technology skips it and reads the title or the text beside it.

- State a status in the text. The tone and the icon repeat it for readers who see them and do not replace it.
- A tile without a text beside it needs a name: write an `aria-label` on it. The component then writes `role="img"` as well; in HTML the markup carries both.
- The tile takes no focus and is no control. For an action use a [Button](./button.md) or an [IconButton](./icon-button.md).
- A tile announces nothing when it appears. A message that appears while the reader works belongs in an [Alert](./alert.md).
- In forced colours the tile has a line around it in the system colour of text, and its icon has the same colour.

## RTL and localisation

FeaturedIcon has no built-in text. The title, the text and an `aria-label` are written by the application in the language of the page.

- In a row the tile stands at the start of the reading direction: on the left in English and on the right in Arabic, without a change of the code.
- The five arrows that [Icon](./icon.md) turns by itself turn on a tile too in React, Vue and Angular. Set `directional` to `false` to keep an arrow as it is drawn, and to `true` to turn an arrow of the application. In HTML the inner `span` of an arrow that turns carries `data-directional="true"`.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of FeaturedIcon; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The sizes of the tile and of its icon, the radii, the six roles, the three treatments and the two shapes follow the Featured icon of the supplied Figma file. The [Featured icon notes](../dga-featured-icons.md) list the values and the nodes they were read from.
- The set names two roles Brand and Gray, which are the tones `primary` and `neutral` here. The colours are the semantic colours of the theme and differ in part from the recorded fills; the notes describe the differences and establish no visual parity with a native Figma render.
- Row 23 of the [checklist review](../dga-checklist-review.md) asks for the Featured icon above 24px, without a change of its colours and sizes. Row 22 keeps the status colours for messages about a status.
