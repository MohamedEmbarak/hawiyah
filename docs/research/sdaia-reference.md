# SDAIA website as a Platforms Code reference — 2026-12-03

The user reports that the website of the Saudi Data and AI Authority (SDAIA) has
been approved against the DGA Platforms Code. This note records how that site
applies the Platforms Code, compares each element with Hawiyah, and lists what
changed in Hawiyah as a result and what needs a decision.

The approval of the SDAIA website does not make Hawiyah approved. Hawiyah is
built to comply with the DGA Platforms Code; it is not an official DGA product
and holds no certification. The SDAIA website is a reference for patterns only.
Its stylesheets, scripts, images, icons, logos, fonts and text carry no open
licence and are not copied into this repository: every change below is
re-implemented from the Platforms Code evidence already recorded in Hawiyah and
from Hawiyah's own tokens. Nothing in Hawiyah reproduces SDAIA branding or
implies an affiliation.

## Relation to earlier research

The [NIC web reference](../nic-web-reference.md) of 2026-11-02 mapped the
template stylesheet (`global.css`) and site script (`master.js`) that SDAIA and
NIC then shared, and the reports linked from it cover each mapped component.
The SDAIA website has since been rebuilt. On the survey date it loads Bootstrap
5.3 (right-to-left build), a site stylesheet, a home-page stylesheet and an icon
font, and it renders the home page from client-side caches. This note therefore
records the current website and does not repeat the measurements of the earlier
reports where the pattern is unchanged.

The authoritative requirements remain those already recorded in Hawiyah: the
[Platforms Code checklist review](../dga-checklist-review.md) (rows cited below
as "checklist row N"), the template guidance in the
[DGA reference](../dga-reference.md#applying-the-template-guidance) and the
decoded Figma evidence in the [audit follow-up](../dga-audit-followup.md). Where
the SDAIA website and those sources disagree, the sources govern.

## Method

- Date: 2026-12-03. Browser: the Chromium-based browser pane of the Claude
  desktop app, at 1440 × 900 and 390 × 844 CSS pixels.
- Pages: the Arabic home page; an "about" content page; the news index; the
  site search results for an Arabic query; the contact page; the services guide.
- Inspected: the DOM and its ARIA attributes, computed styles, the custom
  properties declared on `:root`, every media query of the loaded stylesheets,
  and the focus rules.
- Cookies: the banner offered accept, reject and manage. Non-essential cookies
  were rejected. No form, feedback answer or search filter was submitted.
- Limits: on the survey date the server answered several scripts with an HTML
  page instead of JavaScript (strict MIME checking then refused them): the
  inner-page script, which builds the service and news lists, and the
  accessibility-panel plug-in. The service guide and news index therefore
  rendered without their lists, and the accessibility panel, the footer text-size
  buttons and the footer contrast button changed nothing. Those three are
  recorded from their markup and stylesheet rules only. At 390 px most images
  also failed to load. No screen reader was used.

## Classification

- **Matches**: Hawiyah already provides the pattern as the Platforms Code
  describes it.
- **Hawiyah differs, keep**: the SDAIA website departs from the Platforms Code,
  WCAG 2.2 or Hawiyah's contract (`CONTRACT.md`), and Hawiyah keeps its own
  behaviour.
- **Hawiyah differs, fixed**: the Platforms Code asks for something Hawiyah did
  not do; changed in this task (see [Changes](#changes-in-hawiyah)).
- **Missing**: Hawiyah has no such element. Each one is listed under
  [Decisions needed](#decisions-needed).

## Foundations

| Aspect | SDAIA website | Hawiyah | Classification |
| --- | --- | --- | --- |
| Colour | Platforms Code palette as custom properties: SA Flag scale with primary `#1B8354`, gold, lavender (tertiary), neutral, gray and the status scales; footer `#074D31`; verification bar `#F3F4F6`; text `#161616`; page background neutral 50 `#F9FAFB` | Same source values in `packages/tokens/src/tokens.css` (`--hw-palette-light-primary` `#1B8354`, `-footer` `#074D31`, `-surface-muted` `#F3F4F6`, `-text` `#161616`); gold and tertiary appear as divider roles | Matches |
| Type | IBM Plex Sans Arabic, selected by face name (separate regular, medium and bold families); heading 1 30/38 px at 390 px; section titles 22/28 px in primary green; card titles 18/28 px bold face; body 16/28 px; footer links 14/20 px; badges 12/18 px | IBM Plex Sans Arabic with weights; `--hw-text-xs` to `--hw-text-3xl` are 12, 14, 16, 18, 20, 24 and 30 px; card title 18/28 px bold ([card notes](../nic-cards.md)) | Matches; Hawiyah selects weights instead of face names |
| Spacing | 4 px scale (`2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, …`) | `--hw-space-*` on the same 4 px scale | Matches |
| Radius | 2, 4, 8, 16, 24 px and full; cards 16 px | `--hw-radius-xs` to `--hw-radius-xl` 2, 4, 8, 16, 24 px and full; cards 16 px | Matches |
| Elevation | Shadows `xs` to `3xl` | `--hw-shadow-xs` to `--hw-shadow-3xl` with the same values | Matches |
| Focus | Links: 2 px solid black outline, 2 px offset, 2 px radius. Form controls keep Bootstrap's blue 4 px glow; the menu toggle and carousel controls remove the outline | `--hw-focus-width` and `--hw-focus-offset` 3 px on every control (2 px since 2026-12-22), `--hw-color-focus-contrast` black for 2 px link and disclosure rings | Hawiyah differs, keep: one visible indicator on every control |
| Content width | Bootstrap container, 1320 px at 1440 px | `--hw-content-max` 80 rem (1280 px) from Figma Containers `50:3`–`50:5` | Hawiyah differs, keep: the decoded Platforms Code value |
| Breakpoints | Bootstrap 576, 768, 992, 1200 and 1400 px, plus site rules at 768 and 1025 px | 40, 48, 64 and 80 rem; frame widths are not official breakpoints ([DGA reference](../dga-reference.md)) | Hawiyah differs, keep |
| Direction | `lang="ar"` and `dir="rtl"` on the root; Bootstrap's right-to-left build mirrors physical properties at build time; the service carousel forces `dir="ltr"` on its track | Logical properties throughout; direction comes from the application's `dir` | Hawiyah differs, keep |
| Motion | `scroll-behavior: smooth` without reduced motion; only Bootstrap's own transitions stop under reduced motion; the mobile menu slides for 500 ms in every case | Reduced motion stops transitions and animations in every component | Hawiyah differs, keep |
| Colour schemes | No dark mode and no `forced-colors` rules; a class-based high-contrast mode of 19 `!important` rules (black background, white text, yellow links) | Light and dark modes; `forced-colors` rules in each component; no global filters ([NIC web reference](../nic-web-reference.md), CSS 3670–3788) | Hawiyah differs, keep; a contrast tool is under [Decisions needed](#decisions-needed) |

## Elements

| Element | SDAIA website (what it does and how it is built) | Hawiyah | Classification |
| --- | --- | --- | --- |
| Verification bar (digital stamp) | An `aside` named for site verification at the very top: flag image, a one-line statement, and a "how to verify" control. The control is an `a` with `role="button"`, `aria-expanded` and `aria-controls` but no `href` or `tabindex`, so it cannot be reached with the keyboard. The panel states the `gov.sa` domain and HTTPS rules and links the DGA registration record in a new window, with no new-window text | [SiteVerification](../components/site-verification.md): native `details`, configurable domain, HTTPS and registration statements, new-window text | Matches the structure; Hawiyah differs, keep: a native summary is focusable and announces its state |
| Secondary actions beside the stamp | None on the SDAIA bar. Checklist row 46 allows at most two secondary elements, such as sharing or accessibility tools, beside the stamp | SiteVerification had no region for them; children rendered inside the closed panel | Hawiyah differs, fixed: `actions` region |
| Sign-in bar | A green bar under the stamp with one sign-in link | PortalHeader `actions`, or the application's own bar | Matches through composition |
| Header and navigation | Logo link; top-level items; a search item that opens a modal; a language item written as a `javascript:` link that shows the Latin abbreviation of the other language | [PortalHeader](../components/portal-header.md): brand, links, groups, notice and actions | Matches; the language link is application content, and Hawiyah's guidance keeps it an ordinary link |
| Mega menu | Bootstrap dropdowns. The trigger is an `a` with an `href`, `data-bs-toggle` and `aria-expanded`; the panel is a grid of up to four columns of 25 % each; column titles are `div` elements, not headings; each link repeats its text in a `title` | PortalHeader `groups`: one native disclosure per item, titled groups as columns, an overview link that keeps the top-level address ([portal navigation](../nic-portal-navigation.md)) | Matches; Hawiyah differs, keep: the overview link stays reachable and group titles are text, not `title` duplicates |
| Mobile navigation (390 px) | A hamburger button of 24 × 24 px named in English on the Arabic page. It opens a fixed panel of 85 % width from the inline start with an overlay and a body scroll lock. `aria-expanded` stays `false` after opening and focus stays on the page | PortalHeader collapses below 48 rem; [NavigationDrawer](../components/navigation-drawer.md) is a native modal dialog with `data-side="start"` and focus return | Hawiyah differs, keep: state, name, focus and target size |
| Hero | A `section` with the page's only `h1` | Home template hero ([home template](../templates/home.md)) | Matches |
| Services carousel | A track with `dir="ltr"` that repeats cloned slides for an endless loop. The clones contain links, so each service is reachable twice and read twice. Previous and next buttons are named; slide dots are named but hidden at 1440 px; no autoplay. Each card holds a logo image, a title in a `div` styled as a heading, a hidden category badge, and an icon link whose hidden text names the service | [Carousel](../components/carousel.md): manual, polite position status, `aria-disabled` at a bound, optional `loop` without clones, inert hidden slides; [ServiceCard](../components/service-card.md) | Matches the pattern; Hawiyah differs, keep: no duplicated slides |
| Tabs | Bootstrap pills with `tablist`, `tab` and `tabpanel` roles on anchors, roving `tabindex`, an image and a text name in each tab | [Tabs](../components/tabs.md) | Matches |
| News and event cards | Whole-card links with a category badge, a date in a `small` element (day/month/year, not a `time` element) and an `h3` title. No visible call to action | [Card](../components/card.md) action variant; dates as `time` with `dateTime` in [Timeline](../components/timeline.md) and [NotificationList](../components/notification-list.md). Checklist row 118 asks actionable cards for a clear call to action; the Hawiyah guide composes one | Matches the pattern; Hawiyah differs, keep: machine-readable dates and an explicit action |
| Participation cards | Bordered, centred cards with an `h3`, a four-line excerpt and an icon link with hidden text | Card `data-variant="border"`, line-clamp utilities ([foundations](../nic-foundations.md)) | Matches |
| Statistics | None on the home page on the survey date; a statistics page is linked from the footer and did not render | [Stat](../components/stat.md) | Not compared |
| Quick links | A footer group of important links, most opening in a new window with an external icon and a `title`, without new-window text | PortalFooter `groups` with `external` and `externalLabel` ([footer notes](../nic-footer.md)) | Matches; Hawiyah differs, keep: new-window text for assistive technology |
| Footer | Background `#074D31`. Groups: main pages in two columns, important links, social links (icon buttons with hidden text), and accessibility tools. Group titles are `div` elements. Bottom row: copyright, last-modified line, partner logos | [PortalFooter](../components/portal-footer.md): named `nav` groups with headings, support, legal text and links, partners | Matches; Hawiyah differs, keep: headings and named regions |
| Accessibility tools | Two mechanisms. The footer has four icon controls (high contrast, larger text, reset, smaller text) written as `a` elements with `href="#?"` or `javascript:;`. A fixed, round 60 px button opens a third-party accessibility overlay. On the survey date both scripts failed to load, so none of them had an effect | No component. Hawiyah supports `forced-colors`, browser zoom and text spacing, and does not apply global filters to applications | Missing |
| Page feedback ("was this page useful?") | A question with two buttons. A live line reports the share of visitors who answered yes and a total (the total read zero beside a non-zero share). After an answer: a list of reasons for that answer as checkboxes, with an instruction to pick one or two; an "other reason" checkbox that reveals a 250-character text field named only by its placeholder; send and cancel buttons; error texts for an empty, invalid or too long reason; a `role="status"` acknowledgement and an "already answered" status | [Feedback](../components/feedback.md): two pressed-state buttons, a comment field, a send button and a status. The [DGA reference](../dga-reference.md#applying-the-template-guidance) records the template guidance: Yes/No with optional specific reasons (checklist rows 33–34, 161–163) | Hawiyah differs, fixed: optional reasons per answer. The aggregate line and the cancel button are under [Decisions needed](#decisions-needed) |
| Last-modified line | A paragraph in the footer's bottom row that reads as the date and time of the last modification. The value changed between two page loads minutes apart, so it reports the time the page was rendered, not when its content changed. Not a `time` element | No component. The template guidance says modification dates communicate freshness and should be meaningful dates, not the current date ([DGA reference](../dga-reference.md#applying-the-template-guidance)) | Missing |
| Share links | None on the inspected pages; the toolbar slot of inner pages was empty. The footer holds "follow us" social links only | No component. Checklist row 46 allows sharing as a secondary element of the stamp | Missing |
| Breadcrumb | A server-rendered path of `span` elements separated by a slash character, inside a `div`; the first item is the Latin organisation name; the current page is a `span` without `aria-current`; an image skip link named in English | [Breadcrumb](../components/breadcrumb.md): `nav` with an ordered list, `aria-current="page"` on a non-interactive current item (checklist rows 125–129) | Hawiyah differs, keep |
| Page header | Breadcrumb above the `h1`, then an empty toolbar slot | [PageHeader](../components/page-header.md) | Matches |
| Search | The header item opens a Bootstrap modal with a visually hidden heading, a search field with an icon, a clear button and an icon submit button, and a row of suggested queries. The field and the clear button are named in English and the submit button by `title` only. Results show a category, a linked `h3` with the matched words in `strong`, an excerpt and the address; paging is a list of links in which the current page is an anchor without `href` | [SearchField](../components/search-field.md) with clear button and suggestions, [search template](../templates/search.md) with filters, sorting and [Pagination](../components/pagination.md) ([search notes](../nic-search.md)) | Matches; Hawiyah differs, keep: names come from the application in the page language |
| Forms | The contact form has five fields named only by placeholders that start with an asterisk; no `label`, no `required` attribute and no `autocomplete`. Validation was not exercised | [Field](../components/field.md): visible label, required marker, hint and error linked by `aria-describedby` (checklist rows 140–143, 173–176) | Hawiyah differs, keep |
| Alerts and cookie notice | No inline alert on the inspected pages. The cookie notice is a centred overlay with accept all, reject all and manage; the manage view lists four categories with switches (the essential one checked and disabled) and confirm and reject buttons; its close button is a "×" character without a name | [CookieConsent](../components/cookie-consent.md) reports accept or reject and notifies a preferences action; preferences compose [Dialog](../components/dialog.md) and [Switch](../components/switch.md); [Alert](../components/alert.md) and [ToastRegion](../components/toast-region.md) cover notifications (checklist rows 69–75, 164–167) | Matches through composition |
| Back to top | A fixed round 60 px button named "back to top of the page" that appears after scrolling, at the inline start | No component | Missing |
| Skip link | None on the home page; inner pages have only the breadcrumb's own skip link | Skip links in [AppShell](../components/app-shell.md), PortalHeader and [PortalLayout](../components/portal-layout.md) | Hawiyah differs, keep |
| Chat | A live-chat button and a chatbot toggle (a `div` named in English) fixed at the inline end; at 390 px they cover content | Out of scope: a service integration, not a component ([integrations](../integrations.md)) | Not applicable |

### Right-to-left and mobile behaviour

At 1440 px the header holds the logo, eight top-level items, search and the
language item in one row; the mega menu opens below the header across the
container. At 390 px the verification statement wraps to two lines, the sign-in
bar keeps its own row, the logo is centred and the menu button sits at the
inline end; the 60 px floating buttons for chat and accessibility overlap the
content at the inline end and inline start. The footer groups become two narrow
columns. The right-to-left layout comes from Bootstrap's mirrored build rather
than logical properties, and several English names appear inside the Arabic
interface. Hawiyah keeps logical properties, takes every name from the
application and leaves the language of each name to it.

## Changes in Hawiyah

Both changes are in the packages, with focused tests, and are listed under
Unreleased in the [changelog](../../CHANGELOG.md). The component pages in
`docs/components/` and the two guides render the published packages only (see
[Decisions needed](#decisions-needed)), so they document these additions when a
release ships them.

1. **SiteVerification secondary actions** (checklist row 46). A new
   `hw-verification-actions` region follows the disclosure inside the `aside`,
   at the inline end of the verification row, and stays visible while the panel
   is closed. React takes an `actions` prop, Vue an `actions` slot and Angular
   content marked `hwVerificationActions`; in HTML the region is ordinary markup.
   The application supplies at most two secondary elements, such as a share
   link or a link to its accessibility tools, with their names. The region is
   rendered only when it has content.
2. **Feedback reasons** (template guidance and checklist rows 33–34). Feedback
   takes optional `yesReasons` and `noReasons`, each a list of
   `{value, label}`. After an answer, the reasons for that answer appear as a
   fieldset of checkboxes, named by the required `reasonsLabel`, before the
   comment field. While either list is given, the value carries
   `reasons: string[]`, the checked values in list order; changing the answer
   empties it. In HTML the reasons are authored fieldsets marked
   `data-hw-feedback-reasons="yes"` and `"no"`, and the vanilla controller adds
   `setReasons(reasons)`; core adds `toggleOption`, which the adapters
   share to keep list order. The comment field keeps the role of the free
   "other reason" text.

## Decisions needed

These items need a decision before they are implemented. None of them is
guessed in this task.

1. **New components and the published-package rule.** Both guides render only
   the published packages: `site/` compiles the live examples of
   `docs/components/<id>.md` against the pinned 0.3.0 packages, and the tests of
   `guide/` require 85 catalogue entries, each with a target in every published
   adapter. A new catalogue entry with its component pages would therefore fail
   the `guide/` checks and show examples in the deployed guide that 0.3.0 cannot
   render. Decide whether new components wait for the next release, or whether
   the guides learn to skip entries that the pinned version does not export.
   The same applies to documenting the two changes above in `docs/components/`.
2. **Last-modified line.** A generic pattern from the template guidance. It could
   be a new component (a label, an ISO date and a date text that the
   application formats, rendered as `time`), or an optional row of PortalFooter
   or PageHeader. The date must come from the content, not from the render.
3. **Accessibility tools (text size and contrast).** Checklist row 46 allows
   them as a secondary element of the stamp, and the SDAIA footer offers them.
   Hawiyah decided earlier not to apply global filters to applications. A
   component would need a policy for what it changes (the root font size, a
   `data-hw-mode` contrast theme), where the choice is stored, and how it
   interacts with browser zoom and `forced-colors`.
4. **Share links.** Allowed by checklist row 46. A component would need a list
   of services and their share addresses, icons for brands outside the
   Platforms Code icon set, and a decision on the Web Share API. Brand icons
   have their own terms.
5. **Back to top.** Present on the SDAIA website, not found as a Platforms Code
   requirement in the recorded evidence.
6. **Feedback extras.** The SDAIA widget also shows the share of visitors who
   found the page useful, a cancel button, a limit of one or two reasons and an
   "already answered" status. None is found in the recorded Platforms Code
   evidence; the application can compose the aggregate and the status today.
