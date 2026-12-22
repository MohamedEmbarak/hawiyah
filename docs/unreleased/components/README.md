# Component pages that wait for a release

The public guide is built from the published packages. A component that no
published version contains cannot have a page in `docs/components/` or an entry
in `components.json` yet, because the examples of its page would not compile.
Until the release its three files stay here:

- `<id>.json`: the entry of `components.json`.
- `<id>.md`: the English page, written as if it stood in `docs/components/`. A
  link to another component page is `./button.md`.
- `<id>.ar.md`: the Arabic page.

Check them against the packages of the working tree:

```sh
pnpm build:packages
cd guide && npm ci && npm run check:unreleased
```

`npm run check:unreleased -- <id>` checks one page. The Guide preview workflow of
a pull request builds the whole guide with these pages in place and compares
their examples in the four frameworks.

After the version that contains the components is published and the guide is
pinned to it, move the pages into place:

```sh
node guide/scripts/unreleased/promote.mjs
```
