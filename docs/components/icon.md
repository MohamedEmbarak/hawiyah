# Icon

Icon shows a small picture, chosen by its name, in the colour of the text around it. Beside a text it is decoration and hidden from assistive technology; with a label it is an image with that name.

## Example

`name` takes the name of a packaged icon. The text beside the icon says what the reader has to know, so the icon has no label and assistive technology skips it.

```html live example=basic static
<div class="hw-inline">
  <span class="hw-icon" data-icon="location-01" data-size="md" aria-hidden="true"></span>
  <span>King Fahd Road, Riyadh</span>
</div>
```

```tsx live example=basic
<div className="hw-inline">
  <Icon name="location-01" size="md" />
  <span>King Fahd Road, Riyadh</span>
</div>
```

```vue live example=basic
<div class="hw-inline">
  <Icon name="location-01" size="md" />
  <span>King Fahd Road, Riyadh</span>
</div>
```

```ts live example=basic framework=angular
template: `<div class="hw-inline">
  <hw-icon name="location-01" size="md" />
  <span>King Fahd Road, Riyadh</span>
</div>`
```

Icon is for a picture of up to 24px. For a larger one use [FeaturedIcon](./featured-icon.md), which places the icon on a tile. A button that shows an icon and no text is an [IconButton](./icon-button.md).

## Variants and states

### Packaged icons and own icons

The stylesheet contains more than 60 line icons for navigation and arrows, actions, status, forms and security, files, places and the display preferences of a site. The example shows four of them beside the facts of a service.

```html live example=packaged static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon" data-icon="clock-01" data-size="md" aria-hidden="true"></span>
    <span>One working day</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="globe-02" data-size="md" aria-hidden="true"></span>
    <span>Online, at any time</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="briefcase-01" data-size="md" aria-hidden="true"></span>
    <span>Owners of establishments</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="file-01" data-size="md" aria-hidden="true"></span>
    <span>Lease contract</span>
  </div>
</div>
```

```tsx live example=packaged
<div className="hw-stack">
  <div className="hw-inline">
    <Icon name="clock-01" size="md" />
    <span>One working day</span>
  </div>
  <div className="hw-inline">
    <Icon name="globe-02" size="md" />
    <span>Online, at any time</span>
  </div>
  <div className="hw-inline">
    <Icon name="briefcase-01" size="md" />
    <span>Owners of establishments</span>
  </div>
  <div className="hw-inline">
    <Icon name="file-01" size="md" />
    <span>Lease contract</span>
  </div>
</div>
```

```vue live example=packaged
<div class="hw-stack">
  <div class="hw-inline">
    <Icon name="clock-01" size="md" />
    <span>One working day</span>
  </div>
  <div class="hw-inline">
    <Icon name="globe-02" size="md" />
    <span>Online, at any time</span>
  </div>
  <div class="hw-inline">
    <Icon name="briefcase-01" size="md" />
    <span>Owners of establishments</span>
  </div>
  <div class="hw-inline">
    <Icon name="file-01" size="md" />
    <span>Lease contract</span>
  </div>
</div>
```

```ts live example=packaged framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-icon name="clock-01" size="md" />
    <span>One working day</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="globe-02" size="md" />
    <span>Online, at any time</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="briefcase-01" size="md" />
    <span>Owners of establishments</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="file-01" size="md" />
    <span>Lease contract</span>
  </div>
</div>`
```

The complete list stands in the row `data-icon` of the table under [JavaScript](#javascript) and in the type `IconName`, which `@hawiyah/core` and the packages of the frameworks export: an editor offers the names while `name` is typed. In the package `@hawiyah/styles` the README groups the names by use, under the heading Curated interface icons, and the folder dist/assets/icons holds the drawings as SVG files with the same names.

When no packaged icon fits, the application adds an icon of its own. The Platforms Code asks that such an icon follows its icon guidelines and that the platform then submits a request for its acceptance.

The icon needs a file and a CSS rule. The file is an SVG or a PNG with a transparent background. Only its shape counts, because the icon is drawn in the colour of the text. The rule sets `--hw-icon-image` for a name that the packages do not use:

```css
.hw-icon[data-icon='stamp'] {
  --hw-icon-image: url('/icons/stamp.svg');
}
```

`name` then takes this name like a packaged one. Write the address from the root of the site, as here. An address relative to the stylesheet of the application is right only when a bundler rewrites it, because the browser itself looks for the file beside the stylesheet of Hawiyah. When another host serves the file, the browser draws it only with the permission of that host, as the guide [Content policy](../guides/content-policy.md) describes.

### Size and colour

`size` takes `sm`, `md` or `lg`: 14, 20 or 24px. Without it the icon has the size that the component around it gives, such as 20px in a button, and 24px on its own.

```html live example=sizes static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon" data-icon="calendar-03" data-size="sm" aria-hidden="true"></span>
    <span>Small</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="calendar-03" data-size="md" aria-hidden="true"></span>
    <span>Medium</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="calendar-03" data-size="lg" aria-hidden="true"></span>
    <span>Large</span>
  </div>
</div>
```

```tsx live example=sizes
<div className="hw-stack">
  <div className="hw-inline">
    <Icon name="calendar-03" size="sm" />
    <span>Small</span>
  </div>
  <div className="hw-inline">
    <Icon name="calendar-03" size="md" />
    <span>Medium</span>
  </div>
  <div className="hw-inline">
    <Icon name="calendar-03" size="lg" />
    <span>Large</span>
  </div>
</div>
```

```vue live example=sizes
<div class="hw-stack">
  <div class="hw-inline">
    <Icon name="calendar-03" size="sm" />
    <span>Small</span>
  </div>
  <div class="hw-inline">
    <Icon name="calendar-03" size="md" />
    <span>Medium</span>
  </div>
  <div class="hw-inline">
    <Icon name="calendar-03" size="lg" />
    <span>Large</span>
  </div>
</div>
```

```ts live example=sizes framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-icon name="calendar-03" size="sm" />
    <span>Small</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="calendar-03" size="md" />
    <span>Medium</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="calendar-03" size="lg" />
    <span>Large</span>
  </div>
</div>`
```

Icon takes the colour of the text around it and has no option for a colour. For a picture in the colour of a status use [FeaturedIcon](./featured-icon.md), whose tone sets it.

### With a label

An icon needs a `label` when no text says what it means. The icon is then an image, and a screen reader reads the label. Name the meaning, such as "Verified", and not the picture, such as "Tick in a circle".

```html live example=label static
<div class="hw-stack">
  <div class="hw-inline">
    <span>Commercial registration</span>
    <span class="hw-icon" data-icon="checkmark-circle-02" data-size="md" role="img" aria-label="Verified"></span>
  </div>
  <div class="hw-inline">
    <span>Lease contract</span>
    <span class="hw-icon" data-icon="clock-01" data-size="md" role="img" aria-label="Under review"></span>
  </div>
</div>
```

```tsx live example=label
<div className="hw-stack">
  <div className="hw-inline">
    <span>Commercial registration</span>
    <Icon name="checkmark-circle-02" size="md" label="Verified" />
  </div>
  <div className="hw-inline">
    <span>Lease contract</span>
    <Icon name="clock-01" size="md" label="Under review" />
  </div>
</div>
```

```vue live example=label
<div class="hw-stack">
  <div class="hw-inline">
    <span>Commercial registration</span>
    <Icon name="checkmark-circle-02" size="md" label="Verified" />
  </div>
  <div class="hw-inline">
    <span>Lease contract</span>
    <Icon name="clock-01" size="md" label="Under review" />
  </div>
</div>
```

```ts live example=label framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <span>Commercial registration</span>
    <hw-icon name="checkmark-circle-02" size="md" label="Verified" />
  </div>
  <div class="hw-inline">
    <span>Lease contract</span>
    <hw-icon name="clock-01" size="md" label="Under review" />
  </div>
</div>`
```

A label reaches only the readers who use assistive technology. Where there is room, write the state as a visible text beside the icon and leave the label out.

### In a button

An icon beside the text of a [Button](./button.md) has no label, because the text names the button. The button gives the icon its colour and its size: 20px, and 16px in a small button.

```html live example=button static
<div class="hw-inline">
  <button class="hw-button" type="button" data-variant="secondary" data-size="md"><span class="hw-icon" data-icon="download-01" aria-hidden="true"></span>Download the receipt</button>
  <button class="hw-button" type="button" data-variant="outline" data-size="sm"><span class="hw-icon" data-icon="add-01" aria-hidden="true"></span>Add a document</button>
</div>
```

```tsx live example=button
<div className="hw-inline">
  <Button variant="secondary"><Icon name="download-01" />Download the receipt</Button>
  <Button variant="outline" size="sm"><Icon name="add-01" />Add a document</Button>
</div>
```

```vue live example=button
<div class="hw-inline">
  <Button variant="secondary"><Icon name="download-01" />Download the receipt</Button>
  <Button variant="outline" size="sm"><Icon name="add-01" />Add a document</Button>
</div>
```

```ts live example=button framework=angular
template: `<div class="hw-inline">
  <button hwButton variant="secondary"><hw-icon name="download-01" />Download the receipt</button>
  <button hwButton variant="outline" size="sm"><hw-icon name="add-01" />Add a document</button>
</div>`
```

### Arrows in a right-to-left page

In a right-to-left page an arrow that means forward or back points the other way. Icon turns five packaged arrows by itself: `arrow-left-01`, `arrow-left-02`, `arrow-right-01`, `arrow-right-02` and `arrow-up-right-01`. Choose the arrow that is right in a left-to-right page and use it in every language: "Next step" takes `arrow-right-02` in Arabic too. The region of the example runs from right to left.

```html live example=direction static
<div class="hw-stack" dir="rtl">
  <div class="hw-inline">
    <button class="hw-button" type="button" data-variant="secondary" data-size="md"><span class="hw-icon" data-icon="arrow-left-02" data-directional="true" aria-hidden="true"></span>Previous step</button>
    <button class="hw-button" type="button" data-variant="primary" data-size="md">Next step<span class="hw-icon" data-icon="arrow-right-02" data-directional="true" aria-hidden="true"></span></button>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="arrow-right-02" data-size="md" aria-hidden="true"></span>
    <span>The entrance is on the right side</span>
  </div>
</div>
```

```tsx live example=direction
<div className="hw-stack" dir="rtl">
  <div className="hw-inline">
    <Button variant="secondary"><Icon name="arrow-left-02" />Previous step</Button>
    <Button variant="primary">Next step<Icon name="arrow-right-02" /></Button>
  </div>
  <div className="hw-inline">
    <Icon name="arrow-right-02" size="md" directional={false} />
    <span>The entrance is on the right side</span>
  </div>
</div>
```

```vue live example=direction
<div class="hw-stack" dir="rtl">
  <div class="hw-inline">
    <Button variant="secondary"><Icon name="arrow-left-02" />Previous step</Button>
    <Button variant="primary">Next step<Icon name="arrow-right-02" /></Button>
  </div>
  <div class="hw-inline">
    <Icon name="arrow-right-02" size="md" :directional="false" />
    <span>The entrance is on the right side</span>
  </div>
</div>
```

```ts live example=direction framework=angular
template: `<div class="hw-stack" dir="rtl">
  <div class="hw-inline">
    <button hwButton variant="secondary"><hw-icon name="arrow-left-02" />Previous step</button>
    <button hwButton variant="primary">Next step<hw-icon name="arrow-right-02" /></button>
  </div>
  <div class="hw-inline">
    <hw-icon name="arrow-right-02" size="md" [directional]="false" />
    <span>The entrance is on the right side</span>
  </div>
</div>`
```

`directional` decides the other cases. Set it to `false` for an arrow that shows a direction in the world, such as the side of the entrance above. Set it to `true` for an arrow of the application that means forward or back. In HTML no arrow turns by itself: the markup writes `data-directional="true"` on each arrow that has to turn.

## API

### JavaScript

Table: Attributes of the hw-icon element

| Option | Type | Required | Default |
| --- | --- | --- | --- |
| `class` | `'hw-icon'` | `true` | — |
| `data-icon` | `'add-01' \| 'alert-02' \| 'arrow-data-transfer-vertical' \| 'arrow-down-01' \| 'arrow-down-02' \| 'arrow-left-01' \| 'arrow-left-02' \| 'arrow-right-01' \| 'arrow-right-02' \| 'arrow-up-01' \| 'arrow-up-02' \| 'arrow-up-right-01' \| 'book-open-01' \| 'briefcase-01' \| 'building-03' \| 'calendar-03' \| 'cancel-01' \| 'cancel-circle' \| 'certificate-01' \| 'checkmark-circle-02' \| 'clock-01' \| 'code' \| 'copy-01' \| 'download-01' \| 'exclamation-mark' \| 'file-01' \| 'filter-horizontal' \| 'folder-01' \| 'github' \| 'globe-02' \| 'grid-view' \| 'home-01' \| 'information-circle' \| 'layers-01' \| 'left-to-right-list-bullet' \| 'link-04' \| 'link-square-02' \| 'location-01' \| 'lock-password' \| 'menu-01' \| 'message-01' \| 'minus-sign' \| 'minus-sign-circle' \| 'moon-02' \| 'paint-board' \| 'play' \| 'reload' \| 'right-to-left-list-bullet' \| 'saudi-riyal' \| 'search-01' \| 'shield-01' \| 'sorting-05' \| 'source-code' \| 'sparkles' \| 'star' \| 'sun-03' \| 'thumbs-down' \| 'thumbs-up' \| 'tick-02' \| 'translate' \| 'upload-01' \| 'view' \| 'view-off-slash'` | `false` | — |
| `data-size` | `'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl'` | `false` | — |
| `hidden` | `boolean` | `false` | — |
| `data-directional` | `'true'` | `false` | — |

Icon has no JavaScript controller. The markup is the API: write a `span` with the class `hw-icon` and the name of the icon in `data-icon`. The markup also says what the components of the other packages add by themselves:

- An icon beside a text carries `aria-hidden="true"`. An icon without a text carries `role="img"` and an `aria-label`.
- An arrow that means forward or back carries `data-directional="true"`, whether it is packaged or an own one.

`data-size` takes `sm`, `md` or `lg`. The stylesheet also reads `xl` and `2xl`, which are 30 and 48px. The Platforms Code asks for the tile of [FeaturedIcon](./featured-icon.md) above 24px, so the components offer only the first three. An icon with the attribute `hidden` is not displayed.

Two custom properties belong to the icon. `--hw-icon-image` names the file of an own icon. `--hw-icon-size` sets the size of an icon and wins over `data-size` and over the size that the component around it gives. Set on an element that holds icons, it applies to all of them, except where a component sets it for its own icons, as the rows of [NavigationDrawer](./navigation-drawer.md) do.

An icon whose name has no rule draws nothing and keeps its place. A page that is opened as a file, without a web server, shows no icons either, because the browser does not load them.

### React

Table: Props of Icon

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `IconName` | `true` | — |
| `size` | `'sm' \| 'md' \| 'lg'` | `false` | — |
| `label` | `string` | `false` | — |
| `directional` | `boolean` | `false` | — |

Icon renders one `span` with the class `hw-icon` and takes no children. Other props, such as `className`, `id` and `ref`, reach the `span`.

`label` names the icon and makes it an image; without it the `span` carries `aria-hidden="true"`. An `aria-label` or `aria-labelledby` prop names the icon too, and `aria-label` wins over `label`. An empty label counts as none.

`IconName` also accepts any other string, for the icons of the application, so a mistyped name passes the type check. A development build reports it in the console: one warning for a name without artwork, and one when the page has no stylesheet for icons. A production build stays silent. The package also exports the type `IconProps`.

### Vue

Table: Props, events and slots of Icon

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `name` | prop | `IconName` | `true` | — |
| `size` | prop | `'sm' \| 'md' \| 'lg'` | `false` | — |
| `label` | prop | `string` | `false` | — |
| `directional` | prop | `boolean` | `false` | — |

Icon renders one `span` with the class `hw-icon`. It has no slot and emits no event. Attributes, such as `class` and `id`, reach the `span`.

`label` names the icon and makes it an image; without it the `span` carries `aria-hidden="true"`. An `aria-label` or `aria-labelledby` attribute names the icon too, and `aria-label` wins over `label`. An empty label counts as none. `directional` without a value means `true`; write `:directional="false"` to keep an arrow as it is drawn.

`IconName` also accepts any other string, for the icons of the application, so a mistyped name passes the type check. A development build reports it in the console: one warning for a name without artwork, and one when the page has no stylesheet for icons. A production build stays silent.

### Angular

Table: Inputs, outputs and content of hw-icon

| Name | Kind | Type | Required | Default |
| --- | --- | --- | --- | --- |
| `name` | input | `IconName` | `true` | — |
| `size` | input | `'sm' \| 'md' \| 'lg'` | `false` | — |
| `label` | input | `string` | `false` | — |
| `directional` | input | `boolean` | `false` | — |

`HwIconComponent` applies to `hw-icon`, and its host element is the icon: `class`, `id` and the other attributes written on it stand on the styled element. It takes no content. A CSS rule of the application selects `.hw-icon` and not `span.hw-icon`, because the host takes the place of the `span`.

`label` names the icon and makes it an image; without it the host carries `aria-hidden="true"`. An `aria-label` or `aria-labelledby` attribute on the host names the icon too, and `aria-label` wins over `label`. An empty label counts as none. `directional` without a value means `true`; write `[directional]="false"` to keep an arrow as it is drawn.

`IconName` also accepts any other string, for the icons of the application, so a mistyped name passes the type check. A development build reports it in the console: one warning for a name without artwork, and one when the page has no stylesheet for icons. A production build stays silent.

## Accessibility

Whether an icon needs a label depends on the text around it.

- Beside a text that says the same, the icon has no label. It carries `aria-hidden="true"`, and assistive technology reads the text only.
- Without such a text, the icon has a label. It carries `role="img"` and the label as its name.
- Inside a button or a link with a text, the icon has no label. Give a control that shows no text a label of its own, as [IconButton](./icon-button.md) has, and leave the icon in it without one.
- An icon takes no focus and is no control. Place an icon that the reader can press in a button or a link, whose size sets the target.
- The colour of an icon does not state a status on its own. The text beside the icon or its label states it.
- In forced colours the icon has the system colour of text, and the system colour of disabled text in a disabled button.

## RTL and localisation

Icon has no built-in text. The application writes the label in the language of the page. An arrow follows the nearest `dir` attribute around it, so a region with its own `dir` turns it even when the language does not change.

- The packaged icons other than the five arrows named above keep their orientation.
- Draw the file of an own arrow for a left-to-right page, and set `directional` for it when it means forward or back.
- Never set `directional` for an icon of text direction, such as `left-to-right-list-bullet`, for a logo, a flag or a media control, such as `play`.
- The sign of the Saudi riyal in an amount is a character of the text and not an icon. The icon `saudi-riyal` is for a place that cannot hold text; the [Saudi riyal notes](../saudi-riyal.md) describe both.

## Platforms Code reference

Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification. This section names the sources of the mapping of Icon; the evidence panel after it lists the verification evidence that components.json records and the items that remain open.

### Sources

- The packaged icons other than `saudi-riyal` are unchanged files of the Hugeicons Stroke Rounded set from one pinned commit, as the [icon notes](../nic-icons.md) record. The notes establish no visual parity with the icon library of the Platforms Code.
- The same notes map the sizes of 14, 20 and 24px to the supplied web style sheet, and they record its larger sizes of 30 and 48px.
- Rows 20 to 24 of the [checklist review](../dga-checklist-review.md) ask for unchanged icons from the icon library of the Platforms Code, for status colours in status messages only, for the Featured icon above 24px and for a request for each icon that a platform designs itself. The review assesses these rows as covered with limits: it is not proven that the packaged icons equal those of that library.
