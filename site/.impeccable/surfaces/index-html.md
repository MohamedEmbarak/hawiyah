---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Guide: steps beside the editor

Scope: the whole public guide in `site/` (one page, no routing). Mode: operate (with a short reading column).

Audience and job: agency front-end developers who must follow the DGA Platforms Code. They pick their framework, install, see a component working and copy code that runs. Full reference stays in the GitHub Markdown.

Content: brief, five steps (install, import styles, use a component, language and direction, theme), one live editor fed by `docs/components/*.md` and `*.ar.md` live examples in four frameworks. Toggles: framework, language with direction, mode, density. No theme switch: the DGA palette is the default, with a hint that it can be customized.

Constraints: Arabic first, English equal; light mode is the DGA default; formal compliance wording; packages pinned at 0.3.0; no restyling of `hw-` elements.

## Direction contract

THESIS: The guide is a tutorial whose steps operate the editor: reaching a step puts the one live editor into the state that step explains. It refuses the category default of a docs site with a separate playground page and per-component routes.

OWN-WORLD: The DGA Platforms Code light palette through Hawiyah tokens: white reading column, gray-50 editor field, green 1B8354 for the step rail, selection and primary action, gray-200 hairlines. IBM Plex Sans Arabic for interface text, IBM Plex Mono for code, the outlined هوية wordmark. Chrome is built from hw- components.

STORY: The developer learns what Hawiyah is in one sentence, installs for their framework, imports the stylesheet once, picks any component from one dropdown, flips language, direction, mode and density, sees that DGA is the default theme and can be customized, copies working code, and follows links to the GitHub Markdown.

FIRST VIEWPORT: Start side: a reading column (up to 34rem) with the headline, a one-sentence brief and the vertical rail of steps 1 to 5, the active step tinted and the steps already read marked; step 1 shows in full and the rail continues below the fold. End side: a sticky full-height editor in three bars, each beside what it changes: the component bar (component select with previous/next, example select, documentation link, theme hint), the preview settings bar over the preview (language, direction, mode, density), and the code bar (framework switch, file tabs, status, Copy) over the code. Primary action: the component select at the head of the editor.
  Amended after the finish review. The user asked for "the simplest guide" with "a brief and an interactive ide", and for full documentation to be "forwarded towards the GitHub mds": the steps keep their command and snippet, so five full steps do not fit above the fold; the rail, the halo and the completed marks carry the sequence instead. The single toolbar became three bars because at 1440px one bar wrapped onto three rows.

FORM: Steps beside the editor (split spine), position 2 on the second grounded list; seed:9a19149432901ab8. Signature move: the step in view drives the editor and haloes the control it explains; switching direction mirrors the preview, each element gliding to its mirrored place.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
