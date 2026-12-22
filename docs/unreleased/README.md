# Pages that wait for a release

The public guides are built from the published packages, so `docs/components/`,
`docs/guides/` and `docs/templates/` describe the published version. A page about
something newer would promise what a reader cannot install, and its examples would
not compile. Until the release such pages stay here, in the same three folders:

| File | Holds |
|---|---|
| `components/<id>.md`, `components/<id>.ar.md` | The English and the Arabic page, written as if they stood in `docs/components/`. A link to another component page is `./button.md`. |
| `components/<id>.json` | The entry of `components.json`. A new component needs it; a published one only when its entry changes. |
| `guides/<id>.md`, `templates/<id>.md` and their `.ar.md` | A changed guide or template, or a new one. |
| `guides/index.json`, `templates/index.json` | The new list of pages, when it changes. |
| `guides/glossary.md` | The glossary, when it changes. |
| `lists/<name>.json` | Changes of a list of the lead, such as `known-differences.json` of `guide/scripts/equivalence/`, that only the coming version needs: `{ "add": [], "remove": [] }`. `add` holds whole entries; one with the key of a present entry replaces it. `remove` holds the key fields of entries that are no longer needed. A known difference of the coming version cites `CHANGELOG.md, Unreleased, Known defects: <text>`; the release gives that section its number. |

A page of a published component, guide or template replaces the published page at
the release. Start from the published page and write it for the coming version,
without words such as "after 0.3.0".

Check the pages against the packages of the working tree:

```sh
pnpm build:packages
cd guide && npm ci && npm run check:unreleased
```

`npm run check:unreleased -- <id>` checks one component page, `guide:<id>` a guide
and `template:<id>` a template. The Guide preview workflow builds the whole guide
with these pages in place and compares their examples in the four frameworks: for
a pull request, and for a push to a `feature/` branch that changes this folder.

After the version is published and the guide is pinned to it, move the pages into
place:

```sh
node guide/scripts/unreleased/promote.mjs
```
