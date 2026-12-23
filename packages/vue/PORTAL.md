# Portal layout

`PortalLayout` composes `PortalHeader`, optional `SecondaryNav`, `Breadcrumb`,
a focusable main container and `PortalFooter`. It renders `dir` only when the
application passes one, and it never sets `lang`.

```vue
<script setup lang="ts">
import { PortalLayout } from '@hawiyah/vue';
import '@hawiyah/styles/styles.css';
const links = [{ label: 'الخدمات', href: '/services', current: true }];
</script>
<template>
  <PortalLayout dir="rtl" brand="هوية" :header-props="{ homeHref: '/', links }" :secondary-navigation="links"
    :breadcrumbs="[{ label: 'الرئيسية', href: '/' }, { label: 'الخدمات', current: true }]"
    skip-label="انتقل إلى المحتوى" menu-label="القائمة" navigation-label="التنقل الرئيسي"
    secondary-label="التنقل الثانوي" breadcrumb-label="مسار التنقل" footer-label="روابط التذييل"
    external-label="(يفتح في نافذة جديدة)" :footer-props="{ links: [{ label: 'الخصوصية', href: '/privacy' }] }">
    <h1>الخدمات</h1>
  </PortalLayout>
</template>
```

Props: `brand`, `brandLabel`, `headerProps`, `footerProps`, `secondaryNavigation`,
`breadcrumbs`, `mainId`, `dir` and the texts. `headerProps` carries the data of
`PortalHeader`: `homeHref`, `links`, `navigationId`, `headingLevel`, and `open`,
`defaultOpen` and `onUpdate:open` for the mobile menu. `footerProps` carries the
data and texts of `PortalFooter`: `links`, `groups`, `legalLinks`,
`legalLinksLabel`, `supportLabel`, `description`, `copyright`, `externalLabel` and
`headingLevel`. Their types are `PortalLayoutHeaderProps` and
`PortalLayoutFooterProps`; React and Angular use the same shape. Required text:
`skipLabel`, `menuLabel` and `navigationLabel` always; `secondaryLabel` when
`secondaryNavigation` is given; `breadcrumbLabel` when `breadcrumbs` are given;
`footerLabel` (the footer's `navigationLabel`) when `footerProps.links` are given; and
`externalLabel` when a link of the header, the secondary navigation or the footer is marked
`external` (`footerProps.externalLabel` gives the footer words of its own).
`mainId` uses Vue `useId` by default. Slots: `brand`, `notice`, `actions`, `support`,
`partners`, `footer` and default (page content). `notice` and `actions` are forwarded
to the header, `support`, `partners` and `footer` to the footer, and `brand` to both.

`PortalHeader` alone also takes `v-model:open` / `defaultOpen`: the open state of
the navigation below 48rem. The toggle, Escape (focus returns to the toggle), an
outside press, focus leaving the header and a navigation link each change it
once, and a controlled value is followed as given, so an application can close
the menu after a client-side route change. In `PortalLayout` the same state is
`:header-props="{ open, 'onUpdate:open': value => open = value }"`. In the menu, one
press on another group heading opens it and closes the
open one; the press itself closes nothing.

## Text is supplied by the application

The shell ships no built-in strings and does not read `lang` or a locale. Every
label above is application text (`skipLabel`, `menuLabel` and `externalLabel` can
come from `createHawiyah`); a missing required label renders nothing in
its place (the attribute is omitted) and warns once in development with a
`Hawiyah:` console message.

## Brand

The brand is application content. Pass plain text with `brand`, artwork through
the `brand` slot, or both. A brand made of artwork alone takes its accessible
name from `brandLabel`, which is written as `aria-label` on the brand link. When
`homeHref` is empty the brand is a `div` (no link, `href` or link role), and
`brandLabel` gives it `role="img"` and its `aria-label`; without `brandLabel` it
has neither. When visible brand text is supplied and `brandLabel` is
absent, nothing is added. In development, after mounting in a browser, a brand
with no text, no `aria-label` and no image with a non-empty `alt` warns that it
needs `brandLabel`. `PortalFooter` follows the same rules, and renders its
support section only when its `support` slot is supplied.

```vue
<PortalLayout brand-label="هوية، الصفحة الرئيسية" skip-label="انتقل إلى المحتوى"
  menu-label="القائمة" navigation-label="التنقل الرئيسي" :footer-props="{ externalLabel: 'يفتح في نافذة جديدة' }">
  <template #brand><img src="/logo.svg" alt="" width="96" height="40" /></template>
  <h1>الخدمات</h1>
</PortalLayout>
```

## Header and secondary navigation

Standalone `PortalHeader` takes `brand`, `brandLabel`, `homeHref`, `links`,
required `navigationLabel` and `menuLabel`, and `navigationId`. Its `notice` slot
(for example the official-site notice) renders in `div.hw-portal-notice`, a direct
child of the header between the skip link and the brand; it is application
content with no text requirement, role or ARIA attribute. The `actions` slot renders
in `div.hw-portal-header-actions` after the navigation (`hw-portal-actions` is
replaced by `hw-portal-header-actions`); each container is rendered only when its
slot is given. Reading and tab order: skip link, notice, brand, menu toggle,
navigation, actions. Its skip link is
rendered only when `mainId` names a target; `skipLabel` is then required. The
skip link is a packaged fragment link: it is rendered as `href="#id"` on the
server and on first render, and from the first interaction after mounting it
resolves against the current document under any `<base href>`. Escape returns
focus to the toggle; selection, outside press and focus leaving close the mobile
disclosure. Tab is native. Desktop links remain visible. `SecondaryNav` uses
`items`, a `label` (or `aria-label` / `aria-labelledby`) and ordinary page links
with `aria-current`, not menu/tablist semantics. Below 48rem they stand in one row that
scrolls, with the current page in view, and from there in as many rows as they need;
`overflow="scroll"` or `overflow="wrap"` fixes one of the two.

The links of the header, of its branches and of `SecondaryNav` are
`{label, href, current?, external?, badge?, badgeLabel?}`. `external` opens a new tab and needs
`externalLabel`; such a link is never the current page. A `badge` stands after the label, and a
screen reader reads `badgeLabel` in its place. The slot `item` (`{item, index, level, current}`)
draws the inside of a link of a branch (`level` 2) and of `SecondaryNav` (`level` 1), before its
badge, with the words that name the link.

The 48rem mobile breakpoint is Hawiyah policy. Shared tokens preserve DGA, Hawiyah
and custom themes. The shell introduces no animations. Source-informed
composition does not establish pixel parity or DGA certification.

## Mobile navigation bar

Use `variant="mobile"` on `SecondaryNav`. Items accept an optional decorative `icon` name from the bundled icon
stylesheet, such as `home-01`, `search-01` or `menu-01`; labels remain required.
The markup:

```html
<nav class="hw-secondary-nav" data-variant="mobile" aria-label="تنقل الجوال">
  <ul>
    <li><a href="/" aria-current="page"><span class="hw-icon" data-icon="home-01" aria-hidden="true"></span><span>الرئيسية</span></a></li>
    <li><a href="/requests"><span class="hw-navigation-icon"><span class="hw-icon" data-icon="file-01" aria-hidden="true"></span><span class="hw-indicator-mark" data-tone="neutral" aria-hidden="true">3</span></span><span>طلباتي</span><span class="hw-sr-only"> 3 طلبات مفتوحة</span></a></li>
  </ul>
</nav>
```

A `badge` stands on the corner of the icon, or after the label when there is no icon;
`badgeLabel` is what a screen reader reads in its place.

The bar uses equal-width items, 24 px icons, a 70 px minimum height, wrapped labels
and a top current-page indicator. It is in normal flow and does not cover page
content. `placement="bottom"` keeps the bar below 48rem
at the lower edge of the window; from 48rem, in a low window and on paper it
stands in the page. The bar is then the last child of the element that holds the whole page. It writes its
height, so that floating buttons, messages and the control that has the focus stay clear of it.
Safe-area bottom padding accommodates mobile devices; the source OS
home indicator is not reproduced. The application owns route/current updates.
These are page links, not content tabs: preserve native Tab/Enter navigation.

DGA/custom color transitions use `--hw-duration-tab-bar: 300ms` and
`--hw-ease-tab-bar: cubic-bezier(0, 0, 0.58, 1)`. Hawiyah remains immediate by
default. Reduced motion removes transitions; forced colors retains the selected
top border and keyboard focus. Hover does not mark a route selected.

Source Mobile `8332:24202` → `8332:24242` → `8332:24282` supports color changes,
not a sliding indicator or tab-panel animation. Semantic colors adapt to theme;
icon color follows the label, since imported icon override endpoints were not
resolved. Arabic width differs from English in the source, so no fixed item
width is imposed. This is a source-informed composition, not certified parity.
