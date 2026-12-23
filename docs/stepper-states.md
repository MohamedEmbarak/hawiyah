# Stepper state and styling

Stepper is a progress indicator: an ordered list with `hw-stepper` on the list,
`hw-step` on each item and `aria-current="step"` on the current item, or on the
link or button that holds its name. The application owns progress and decides
when a previous step is complete. The list name is application text: pass
`label` (for example `label="التقدم"`), or an `aria-label` / `aria-labelledby`
(Angular forwards both to the list). The component has no default name.

Complete and upcoming steps also carry a visually hidden state text, so the
state does not depend on the check mark or colour: the required texts
`completeLabel` and `upcomingLabel` (vanilla: options or
`data-hw-complete-label` / `data-hw-upcoming-label` on the list) are rendered as
`span.hw-sr-only` after each step's label; the current step has none, because
`aria-current="step"` exposes it. Do not write the state into the step label.

The same public state values work across the native adapters and static HTML:
`complete` (previous), `current` (active), `upcoming` (pending) and `error` (needs
attention). Changes to the controlled index update the previous and current states in
either direction; there is no hidden history or automatic advancement on field edits.

A step with the explicit status `error` shows an exclamation mark and needs
`errorLabel` as its state text. It is not complete. At the place of the reader it is
still the current step, so it carries both the error and `aria-current="step"`. Say
what is wrong in the description of the step and in the error summary of the form.

## Steps the reader can go to

Without an address and without a listener the names are plain text, with no tab stop.
Two ways make them controls:

| Way | React | Vue | Angular | Vanilla |
| --- | --- | --- | --- | --- |
| A page for each step | `item.href` | `item.href` | `item.href` | `<a class="hw-step-trigger" href>` around the name |
| A choice that the application answers | `onStepSelect(value)` | `@step-select` | `(stepSelected)` | `onStepSelect(value)`, or `<button type="button" class="hw-step-trigger">`, with `hw:change` and `detail.stepSelect` |

Complete steps, wrong ones and the current one are controls. An upcoming step is one
only with `selectable: true` as well (vanilla: `data-hw-selectable="true"`), and
`selectable: false` keeps the name of any step plain text. The control holds the label
and the state text, so its name is "Documents Completed", and it takes over
`aria-current`. The whole step is its target. The current step keeps its control, so the
focus stays where it is when the application moves on; choosing it reports nothing. A
press that opens a link in another tab is not reported either. After a choice the
application sets the next `current` and moves the focus to the heading of that step.

## Layout

The steps stand side by side from 40rem and below each other under it, inside
StepProgress, and at every width with `orientation="vertical"` (vanilla:
`data-orientation="vertical"` on the list). Side by side, steps that find no room go on
in a second row. Vertical is the layout for long labels.
The description stands under the name. `labelPlacement="bottom"` (vanilla:
`data-label-placement="bottom"`) puts both under the marker of steps that stand side by
side. `formatValue(value)` prints the numbers in the markers, for example in Arabic
digits; vanilla authors can write `data-hw-step-number` on each step instead.

## Controlled progress

| Adapter | API |
| --- | --- |
| React, Vue, Angular | `items`, string `current` matching `item.value` or `activeIndex?: number`, optional `item.status` |
| Vanilla | Semantic static list markup and `createStepper(list, { activeIndex, label, completeLabel, upcomingLabel, errorLabel })`, `setActiveIndex(index)`, `refresh()`, `destroy()` |

`activeIndex` is zero-based and takes precedence over the adapter's existing
`current` prop/input. `-1` means not started (all upcoming); the item count means
all complete. An absent `activeIndex` preserves the existing `current` behavior.
Non-integers, non-finite numbers and values outside `[-1, itemCount]` resolve to
not started. Explicit `status: 'complete' | 'current' | 'upcoming' | 'error'` on an item
has the highest precedence, including at the not-started and all-complete boundaries.
Keep explicit statuses coherent so at most one item is current.

React and Vue:

```tsx
const items = [
  { value: 'details', label: 'البيانات' },
  { value: 'review', label: 'المراجعة' },
  { value: 'send', label: 'الإرسال' },
];
// React; use :items="items" :active-index="activeIndex" label="التقدم"
// complete-label="مكتملة" upcoming-label="قادمة" in Vue.
<Stepper items={items} activeIndex={1} label="التقدم" completeLabel="مكتملة" upcomingLabel="قادمة" />
```

Angular:

```html
<hw-stepper [items]="items" [activeIndex]="1" label="التقدم" completeLabel="مكتملة" upcomingLabel="قادمة" />
```

Vanilla:

```html
<ol class="hw-stepper" data-hw="stepper" data-active-index="1" aria-label="التقدم"
    data-hw-complete-label="مكتملة" data-hw-upcoming-label="قادمة">
  <li class="hw-step"><span>البيانات</span></li>
  <li class="hw-step"><span>المراجعة</span></li>
  <li class="hw-step"><span>الإرسال</span></li>
</ol>
```

Use either the existing `enhance()` lifecycle for declarative markup or create
the controller directly when the application needs to change progress:

```ts
import { createStepper } from '@hawiyah/vanilla';
const progress = createStepper(list, { activeIndex: 1, completeLabel: 'مكتملة', upcomingLabel: 'قادمة' });
progress.setActiveIndex(2);
// After changing direct list items or their data-status overrides:
progress.refresh();
// Before unmounting:
progress.destroy();
```

The vanilla controller updates only direct `li.hw-step` children. It leaves label
content, nested lists and focus untouched. `data-status` is the optional explicit
override; `data-state` is its rendered output, and an authored `data-state="error"`
stays. Without an index, initial progress is inferred from the first item with
`aria-current="step"` or `data-state="current"`. The controller preserves an existing
accessible name and restores what it changed on destruction. `refresh()` reads changed items
and overrides; `setActiveIndex()` updates progress. Static HTML without a
controller can continue setting `data-state` and `aria-current` directly.

## Styling active, previous and pending steps

Scope custom properties on a list, an Angular component host, or a parent theme.
Without them the marker and the line of a complete step have the primary text color of
the theme, the current marker its primary color, in light and dark mode.

Each prefix below accepts these suffixes:

| Prefix | State |
| --- | --- |
| `--hw-step-current-` | Current/active item |
| `--hw-step-complete-` | Previous/completed item |
| `--hw-step-upcoming-` | Pending item |

| Suffix | Controls |
| --- | --- |
| `color` | Label text color |
| `weight` | Label font weight |
| `background` | Marker background |
| `marker-color` | Number in the marker, of the current and of an upcoming step. The tick of a complete step is cut out of its marker, so it shows what is under it |
| `border` | Marker border color |
| `connector` | Line after this item |

`--hw-step-current-ring` additionally accepts a `box-shadow` value; there is none
without it. For example, these settings distinguish active and previous steps while
following the selected theme:

```css
.application-progress {
  --hw-step-current-background: var(--hw-color-surface);
  --hw-step-current-marker-color: var(--hw-color-primary-text);
  --hw-step-current-border: var(--hw-color-primary);
  --hw-step-current-ring: 0 0 0 4px var(--hw-color-primary-subtle);
  --hw-step-complete-color: var(--hw-color-primary-text);
}
```

The existing `data-state` selectors also support application CSS for individual
states. Keep contrast sufficient in all themes; retain numbers/check marks and
`aria-current` and the rendered state text so color is not the only distinction. In
forced colors the markers, their signs and the lines are drawn in system colors. The
layout follows the direction of the text. State changes introduce no animation. This is
an API/style extension, not evidence of official DGA certification or a new visual
parity claim. A mobile progress ring that is composed separately remains application
owned and must be updated alongside the list. StepProgress composes the list and the
ring and keeps both on the same step.
