# Portal layout

Import the standalone `HwPortalLayoutComponent` to get the header, optional
secondary navigation, breadcrumb, focusable main container and footer together.

```html
<hw-portal-layout lang="ar" dir="rtl" brand="هوية"
  skipLabel="انتقل إلى المحتوى" menuLabel="القائمة" navigationLabel="التنقل الرئيسي"
  secondaryLabel="التنقل الثانوي" breadcrumbLabel="مسار التنقل" footerLabel="روابط التذييل"
  [headerProps]="header" [secondaryNavigation]="links"
  [breadcrumbs]="breadcrumbs" [footerProps]="footer">
  <h1>الخدمات</h1>
</hw-portal-layout>
```

```ts
links = [{ label: 'الخدمات', href: '/services', current: true }];
breadcrumbs = [{ label: 'الرئيسية', href: '/' }, { label: 'الخدمات' }];
header: HwPortalLayoutHeaderProps = { homeHref: '/', links: this.links };
footer: HwPortalLayoutFooterProps = { externalLabel: 'يفتح في نافذة جديدة', links: [{ label: 'الخصوصية', href: '/privacy' }] };
```

Inputs: `brand`, `brandLabel`, `headerProps`, `footerProps`,
`secondaryNavigation`, `breadcrumbs`, `mainId`, `dir` and the texts below.
`headerProps` carries the data of `hw-portal-header`: `homeHref`, `links`,
`navigationId` and `headingLevel`. `footerProps` carries the data and texts of
`hw-portal-footer`: `links`, `groups`, `legalLinks`, `legalLinksLabel`,
`supportLabel`, `description`, `copyright`, `externalLabel`, `headingLevel`, and a
`brand` or `brandLabel` of its own. React and Vue use the same shape.

## Text is supplied by the application

The layout has no default text, language or direction.

- Required in every use: `skipLabel` (the layout always has a main target, so its
  skip link is always rendered), `menuLabel`, `navigationLabel` and
  `footerProps.externalLabel` (screen-reader text added to footer links marked `external`).
  All but `navigationLabel` can come from `provideHawiyah` instead.
- Required with the data that switches the part on: `secondaryLabel` with
  `secondaryNavigation`, `breadcrumbLabel` with `breadcrumbs`, `footerLabel` with
  `footerProps.links`.
- A missing text renders nothing in its place and is reported once in
  development with the prefix `Hawiyah:`.
- `dir` is rendered only when it is supplied. There is no `lang` input: `lang` is
  an ordinary attribute that the application sets on `hw-portal-layout` or on
  an ancestor. Language and direction remain independent.

The brand is the application's content and may be artwork alone. `brand` is
optional plain text for the header and the footer; projected `[hwBrand]` artwork
can stand without it, and no brand text is printed unless `brand` is supplied.
`brandLabel` is written as `aria-label` on the brand link, which is how artwork
without text gets its accessible name; with visible brand text and no
`brandLabel`, nothing is added. An empty `homeHref` renders the brand as a
`div.hw-portal-brand`, not a link; `brandLabel` then gives it `role="img"` and
its name. In development, a brand with no text, no accessible
name and no image `alt` is reported after the first render in a browser.

The layout passes `brand` and `brandLabel` to its footer as well. Angular
projects a node once, so the footer does not repeat the `[hwBrand]` artwork:
project a second copy as `[hwFooterBrand]` content, which `brandLabel` then
names. Without brand text or footer artwork the footer brand block stays empty
and unnamed.

```html
<hw-portal-layout brandLabel="هوية، الصفحة الرئيسية" skipLabel="انتقل إلى المحتوى"
  menuLabel="القائمة" navigationLabel="التنقل الرئيسي" [footerProps]="footer">
  <svg hwBrand viewBox="0 0 120 32" aria-hidden="true"><!-- brand artwork --></svg>
  <svg hwFooterBrand viewBox="0 0 120 32" aria-hidden="true"><!-- the same artwork for the footer --></svg>
  <h1>الخدمات</h1>
</hw-portal-layout>
```

## Above the header

The skip link is the first element of the layout. Content marked `hwPortalTop`
follows it, over the full width of the page: the stamp of the platform, the question
about cookies, then a notice for the whole site, in this order. Put content that
belongs to the text column in an `hw-container`. Each part is a landmark with a name
of its own; the region (`div.hw-portal-layout-top`) has no role, is always rendered and
is hidden by the stylesheet while nothing is projected. The region scrolls away; only
the header can stay in view.

```html
<hw-portal-layout …>
  <ng-container hwPortalTop>
    <hw-site-verification [label]="stamp.label" … />
    @if (!cookies.answered) {<hw-container><hw-cookie-consent … (consent)="save($event)" /></hw-container>}
    @if (closing) {<hw-container><hw-alert role="region" aria-label="تنبيه" tone="warning">{{ closing }}</hw-alert></hw-container>}
  </ng-container>
  <h1>الخدمات</h1>
</hw-portal-layout>
```

Decide on the server whether the question and the notice are shown, for example from
a cookie of the request: a part that appears after the first paint moves the page
under the reader.

The skip link is rendered as `#mainId` on the server and on the first client
render, and keeps resolving to the current document under any `<base href>` from
the reader's first interaction. `mainId` and `headerProps.navigationId` are generated by the
application's `HwIdSource` when omitted, identically on the server and during
hydration; pass explicit values when markup or tests depend on them.

Content projection: `[hwPortalTop]` for what stands above the header, `[hwBrand]` for brand artwork in the header, `[hwFooterBrand]`
for brand artwork in the footer, `[hwPortalNotice]` for a notice above the brand row, `[hwPortalActions]` for header actions, `[hwFooterSupport]` and `[hwFooterPartners]` for the support and partner regions of the footer, `[hwPortalFooter]` for additional footer content, default for
main page content.

The notice is application content, for example a beta or maintenance message. It
has no text input, no role and no `aria-` attribute of its own:

```html
<hw-portal-layout brand="هوية" skipLabel="انتقل إلى المحتوى" menuLabel="القائمة"
  navigationLabel="التنقل الرئيسي" [headerProps]="header" [footerProps]="footer">
  <p hwPortalNotice>هذه نسخة تجريبية من الخدمة.</p>
  <button hwPortalActions hwButton variant="ghost" type="button">تسجيل الدخول</button>
  <h1>الخدمات</h1>
</hw-portal-layout>
```

Inside `header.hw-portal-header` the order is: the skip link of a standalone header
with `mainId` (the skip link of a layout stands before its header), `div.hw-portal-notice`, the brand, the menu toggle, the navigation and
`div.hw-portal-header-actions`. Focusable content of the notice is reached
before the brand. Angular cannot tell whether content was projected, so both
containers are always rendered and `@hawiyah/styles` hides an empty one. The
actions container has one class in every adapter, `hw-portal-header-actions`;
it replaces `hw-portal-actions`, which the stylesheet still styles for one
release. The header is not sticky, and its actions may wrap onto a second row
on a narrow screen. `HwSecondaryNavComponent` is independently available with
`items` and `label`, which is required unless `aria-label` or `aria-labelledby` is
written on the element (both are forwarded to its `nav`). It uses ordinary links
with `aria-current`, not tab/menu roles.

Standalone `HwPortalHeaderComponent` requires `menuLabel` and `navigationLabel`,
takes the same `brand`, `brandLabel` and `homeHref`, and renders its skip link
only when `mainId` names a target, which then needs `skipLabel`. It projects
`[hwBrand]`, `[hwPortalNotice]` and, as its default content, the actions. Standalone
`HwPortalFooterComponent` requires `externalLabel`; `navigationLabel`,
`legalLinksLabel` and `supportLabel` are required with `links`, `legalLinks` and
projected `[hwFooterSupport]` content, and its support section is shown only for
that content; without it the section stays in the document with the `hidden`
attribute, no heading and no name. `brandLabel` names projected `[hwFooterBrand]`
artwork or the brand text: it is written as `aria-label` with `role="group"` on
`.hw-portal-footer-brand-marks`, which holds the artwork followed by the `brand`
text, and only while that group has either. The outer `.hw-portal-footer-brand`
and the description inside it carry no role and no name. Escape closes the mobile
disclosure and focuses its toggle; link selection, outside press and focus
leaving close it. One press on another group heading opens that group and closes
the open one, with mouse, touch and pen. Tab remains native and desktop links stay
visible.

The open state of the mobile menu is `[(open)]` on `hw-portal-header`:
`(openChange)` reports each change the reader makes, once, and a value the
application writes is not reported back. Close the menu after a client-side route
change by setting it to false, or call `close()` on a template reference, which
also closes the open group:

```html
<hw-portal-header #header [(open)]="menuOpen" menuLabel="القائمة" navigationLabel="التنقل الرئيسي" [links]="links" />
```

```ts
router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => { this.menuOpen = false; });
```

`hw-portal-layout` does not pass `open` to its header, because an object input
cannot report a change; compose `hw-portal-header` directly where the state is needed. Each header
gets a distinct navigation ID unless supplied explicitly. No vanilla controller
is attached to Angular-owned DOM.

The 48rem mobile breakpoint is a Hawiyah adaptation. Shared tokens support DGA,
Hawiyah and custom themes. No animation is added by this layout. Source-informed
composition does not establish exact visual parity or DGA certification.

## Mobile navigation bar

Use `variant="mobile"` on `SecondaryNav` (React/Vue) or `hw-secondary-nav`
(Angular). Items accept an optional decorative `icon` name from the bundled icon
stylesheet, such as `home-01`, `search-01` or `menu-01`; item labels and the
`label` of the navigation remain required.
Vanilla uses `data-variant="mobile"` and the same semantic HTML:

```html
<nav class="hw-secondary-nav" data-variant="mobile" aria-label="تنقل الجوال">
  <ul>
    <li><a href="/" aria-current="page"><span class="hw-icon" data-icon="home-01" aria-hidden="true"></span><span>الرئيسية</span></a></li>
    <li><a href="/services"><span class="hw-icon" data-icon="search-01" aria-hidden="true"></span><span>الخدمات</span></a></li>
  </ul>
</nav>
```

The bar uses equal-width items, 24 px icons, a 70 px minimum height, wrapped labels
and a top current-page indicator. It is in normal flow and does not cover page
content. Safe-area bottom padding accommodates mobile devices; the source OS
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
