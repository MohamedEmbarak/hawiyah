# NIC card composition

The default DGA/custom profile maps the card section of the
[NIC web reference](nic-web-reference.md): 16px padding/radius, 24px gap at
768px and wider (16px below), medium shadow, 18px/28px bold title and
16px/24px regular description. The root owns padding/gap; header, body and
footer do not add a second layer of spacing. Empty regions are hidden.

Use `variant="outlined"` for the source bordered card and `variant="flat"`
for its shadowless option. Existing `elevated` and `ghost` options remain.
Vanilla uses the equivalent `data-variant` attribute. Original Hawiyah styling
retains its palette, radius and padded slots.

## Parts

A card has the parts it needs and no others. They stand in this order:

| Part | `Card` in React; slot in Vue | `hw-card` | Composed | Class |
| --- | --- | --- | --- | --- |
| Picture or video | `media` | `[hwCardMedia]` | `CardMedia`, `[hwCardMedia]` | `hw-card-media` |
| Featured icon | `icon` | `icon` | `CardIcon`, `hw-card-icon` | `hw-card-icon` |
| Title | `title` | `title` | `CardTitle`, `[hwCardTitle]` | `hw-card-title` |
| Description | `description` | `description` | `CardDescription`, `[hwCardDescription]` | `hw-card-description` |
| Own content of the head | `header` | `[hwCardHeader]` | `CardHeader`, `[hwCardHeader]` | `hw-card-header` |
| At most two icon buttons, or one menu | `actions` | `[hwCardActions]` | `actions` of `CardHeader`, `[hwCardActions]` | `hw-card-actions` |
| Content | children | content | `CardBody`, `[hwCardBody]` | `hw-card-body` |
| Part that opens | `details` | `[hwCardDetails]` | | `hw-card-details` |
| Foot | `footer` | `[hwCardFooter]` | `CardFooter`, `[hwCardFooter]` | `hw-card-footer` |

`title`, `description` and `icon` are properties in every framework. For another
arrangement the application writes the composed parts itself inside `CardRoot`
(Angular `[hwCardRoot]`); both ways give the same markup.

- The title is a heading: `headingLevel` is 3 without a value and follows the outline
  of the page, never the size. Its id is `{id of the card}-title`.
- The picture reaches the edges of the card. It is content, so its image has an
  alternative text, which is empty when the picture only decorates. `ratio`, such as
  `16/9`, gives it a place that it fills. `mediaPlacement` is `top`, `bottom` or `start`;
  at the start it stands beside the text, and above it where there is no room for both.
  The card does not clip the picture, because that would cut focus rings and open panels.
- The icon is decoration and hidden from assistive technology. A tone with a meaning is
  for a status only, and a badge or a word says the same.
- In Angular the picture, the actions and the part that opens need the import of their
  directives: the card draws their place only when they are there. A development warning
  names a directive that is missing.

## A card that leads somewhere

`href` makes the card one link, with optional `target` and `rel`. With `actionLabel` the
link is a button in the foot. Prefer this form: checklist row 118 requires a visible CTA
on actionable cards. Without it the title is the link, and an arrow after it says so.
In both forms the root is an `article` and holds one link, `.hw-card-link`, whose area is
the whole card. A screen reader hears that one link: the text of the button with the title
of the card, so the buttons of several cards may have the same words. Tab/Enter navigation,
modifier clicks and context menus are those of a native link. Other controls in the card
stay usable: a link in the foot, a button in the corner. Text under the area of the link
cannot be selected with the pointer.

`disabled` removes the destination, sets disabled link semantics, leaves the tab order and
blocks the click callback of the card. With `disabledReason` the reason stands below the
description, and the link keeps its place in the tab order so that the reason is read with
it. Reactive updates restore the destination.

`CardLink`, in Angular `a[hwCardLink]`, is the link of an application that composes the
card. In the title it is the title; elsewhere it looks like a secondary button.
Angular's `routerLink` works on the same anchor. For other routers use
`bindLinkNavigation` of `@hawiyah/core`.

The older whole-card form, an authored `<a class="hw-card hw-card-action">` without other
controls inside, keeps its look. The vanilla disabled-link recipe omits `href` and uses
`role="link" aria-disabled="true"` with `tabindex="-1"`, or with `tabindex="0"` when
`aria-describedby` names a visible reason. Application event handlers must also respect
the disabled state.

```html
<article class="hw-card hw-card-action" data-variant="outlined">
  <header class="hw-card-header" data-orientation="vertical">
    <h2 class="hw-card-title" id="permit-title">رخصة البناء</h2>
    <div class="hw-card-description">تعرف على المتطلبات والخطوات.</div>
  </header>
  <footer class="hw-card-footer">
    <a class="hw-button hw-card-link" id="permit-action" data-variant="secondary" href="/services/permit" aria-labelledby="permit-action permit-title">عرض المتطلبات</a>
  </footer>
</article>
```

A card of several unrelated destinations has no `href`: its links and buttons are
ordinary content. A command is a real button; a styling class alone does not turn an
article into one.

## A card that opens

`details` adds a part that the reader opens, with its button before it. `expandLabel` and
`collapseLabel` are the two texts of the button and both are required; without them the part
is open and has no button. The button is read with the title. `expanded`,
`defaultExpanded` and the change notification follow the other components with a state. A
closed part is `hidden="until-found"`: where a browser knows the value, its search finds the
text and opens the card. A card is one link or it opens, never both. In a grid of cards that open
set `align-items: start`, else every card of the row grows with the open one.

In HTML the hook `data-hw="card"` (`createCard`) runs the same button and region:

```html
<article class="hw-card" data-hw="card" data-hw-expand-label="عرض الرسوم" data-hw-collapse-label="إخفاء الرسوم">
  <header class="hw-card-header" data-orientation="vertical"><h3 class="hw-card-title">رسوم الرخصة</h3></header>
  <div class="hw-card-expand"><button type="button" class="hw-button" data-variant="link" data-size="sm">عرض الرسوم</button></div>
  <div class="hw-card-details">200 ريال لكل دور.</div>
</article>
```

Leave `hidden` out of the markup, so that the part shows on a page without script.

## A group of cards

Equal cards are a list named by the heading above them: `ul.hw-grid` with `role="list"`,
which Safari needs once the markers are gone, and `aria-labelledby`; in Vue
`<Grid as="ul">`, in Angular `<ul hwGrid>`. Each `li` holds one card. The cards of one row
are as high as the row, and their feet stand on one line, so the buttons line up. The
buttons may have the same words, because each is read with the title of its card.

## Appearance

The semantic colors `--hw-color-card`, `--hw-color-card-text`,
`--hw-color-card-hover`, `--hw-color-card-border` and
`--hw-color-focus-contrast` are customizable. Under the pointer a card that leads
somewhere takes the hover fill and the large shadow; an outlined one takes a stronger edge
in place of the shadow. The focus ring goes around the card and changes nothing else.
Dark hover uses Neutral 700 and dark focus uses white to retain contrast; these are
explicit adaptations of the source's fixed light hover/black focus rules. A disabled card
takes `--hw-color-disabled` with `--hw-color-on-disabled` for all of its text, and an outlined
one keeps an edge. Forced-colors uses system colors. The part that opens moves with the
tokens of Accordion, or at once with reduced motion.

Changed on 2026-12-23: the dark border of a card is that of other boxes, `#6C737F`.
The former `#D2D6DB` was nearly as strong as the text of the card. A card with `href` is an
`article` that holds the link; it was an anchor around everything. Focus no longer takes the
hover fill away.

Real consumer examples are available at `?preview=nic`. Scoped browser checks
cover RTL/LTR, 320/390/768/1440px, slot spacing, typography, hover/focus,
disabled/reactive links, keyboard navigation, original/custom themes and axe.
`tests/host/card.spec.ts` checks the parts, the area of the link, the picture at 280, 480 and
900px of card width, and the part that opens, in the four adapters.
