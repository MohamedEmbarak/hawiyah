---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Guide: the editor first, the steps on call

Scope: the whole public guide in `site/` (one page, no routing). Mode: operate (with a short reading drawer).

Audience and job: agency front-end developers who must follow the DGA Platforms Code. They pick their framework, install, see a component or a whole page working and copy code that runs. Full reference stays in the GitHub Markdown.

Content: a one-sentence brief, five steps (install, import styles, use a component, language and direction, theme), one live editor fed by the live examples of `docs/components/*.md` and `docs/templates/*.md` (with their `*.ar.md`) in four frameworks. Toggles: framework, language, direction, mode, density. No theme switch: the DGA palette is the default, with a hint that it can be customized.

Constraints: Arabic first, English equal; light mode is the DGA default; formal compliance wording; packages pinned at 0.3.0; no restyling of `hw-` elements.

## Direction contract

THESIS: The guide is the editor. It opens on a whole composed service page running live, with the code and the page it renders side by side. The five steps are a drawer the developer opens from one obvious button, and closes by clicking outside it to see the code: choosing a step puts the editor into the state that step explains. It refuses the category default of a docs site with a separate playground page and per-component routes, and it does not ask the reader to scroll a column to drive the editor.

OWN-WORLD: unchanged. The DGA Platforms Code light palette through Hawiyah tokens: white bars and drawer, gray-50 editor field, green 1B8354 for the open step, selection and the one primary action (the guide button), gray-200 hairlines. IBM Plex Sans Arabic for interface text, IBM Plex Mono for code, the outlined هوية wordmark. Chrome is built from hw- components; the drawer is the Hawiyah Drawer.

STORY: The developer sees a service page in Arabic, right to left, already running beside its code. They search any component or page template by its Arabic or English name, flip language, direction, mode and density and watch the container line spell out the attributes that do it, switch framework, drag the split to give the preview or the code more room, and copy one file or all of them. When they need the setup, they press the guide button: the drawer shows the steps, a step shows the command or snippet, and closing the drawer rings the controls that step explains.

FIRST VIEWPORT: The editor fills the viewport under the portal header. One row of component controls (the guide button with its step count, previous, a component picker that opens on a category browser (page templates, then platform components) and searches every category by name and synonym, next, example, documentation), one row of preview settings (language, direction, mode, density), the container line with the theme hint, then the code (framework, file tabs, TS or JS, status, Copy, Copy all) on the start side, a splitter, and the preview on the end side, each at full height. On a first visit the guide drawer is open over the editor. Primary action: the guide button; then the component picker.

FORM: Editor with a step drawer (workbench and modal side sheet). Signature move: closing the drawer on a step rings each control the step explains, one ring per control, and the guide button pulses once to show where the steps live; switching direction mirrors the preview.

Assumptions (marked, not confirmed by the user): the drawer opens by itself on the first visit only (remembered once closed) and on the header's "Get started" link; below 64rem the page stacks the preview first, then the settings, the container line and the code, because the published toggle groups take the full width on a phone; the rings show on wide screens only.

FINISH: unreviewed and undocumented is unfinished; this build ends with a check at 1870, 1440, 1280, 1024 and 390 pixels in Arabic and English, and DESIGN.md updated to the shipped layout.
