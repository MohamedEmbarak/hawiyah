# Versions, support and deprecation

This policy takes effect with 1.0.0. Until then every 0.x release may change an
API, and the changelog says how to move.

## What a version number means

The seven packages share one version and are released together. Install the same
version of each. From 1.0.0 they follow [semantic versioning](https://semver.org):

| Release | May contain |
|---|---|
| Patch (1.0.x) | Fixes that keep the API, the class names and the variables. A fix may correct a wrong size, colour, role or accessible name. |
| Minor (1.x.0) | New components, props, events, variants, classes and variables; deprecations; a new framework major next to the supported ones. |
| Major (x.0.0) | Removals, renames, changed defaults and dropped framework versions, each with a line in the migration table of the changelog. |

## What the API is

- What the entry points of the packages export, with its types. A path or a
  symbol marked internal is not part of it, such as `@hawiyah/core/internal`,
  which the adapters of the same version share.
- Props, inputs, events, models, slots, projection markers and refs.
- The `hw-` classes, their elements and state attributes, and the `--hw-`
  properties that `@hawiyah/styles/parts.json` lists, as do the tables of the
  [styles README](../packages/styles/README.md#stable-class-and-state-api).
- The public variables of `@hawiyah/tokens`, the `data-hw-*` hooks that the
  documentation names, and the documented HTML of the vanilla recipes.
- The keyboard behaviour and the roles and names given to assistive technology.

Not part of it: a class or a property that the list does not have, also when it
begins with `hw-` or `--hw-`; elements and attributes that the documentation does
not name, the ids that an adapter generates, the exact pixels of a component, and
the artwork of an icon whose name stays. Select components by their listed
classes, not by their position in the markup.

## Supported versions

| Dependency | Supported from |
|---|---|
| React and React DOM | 19.0 |
| Vue | 3.5 |
| Angular | 22.0 |
| RxJS (Angular only) | 7.8 |

The peer dependencies state the same ranges. CI builds a clean consumer of the
packed packages on the current versions and on the oldest ones
(`pnpm check:packages --minimum`): it loads every entry point, renders the
components on the server and checks the type declarations. The browser tests run
on the current versions only.

The latest minor release of the current major receives fixes. The previous major
receives security fixes for six months after the next one is released.

## Deprecation

A name is not removed in the release that replaces it. It stays, works as before
and is marked `@deprecated` with its replacement for at least one minor release
and three months, and it is removed in the next major. In development, a
deprecated prop or option warns once in the console. The changelog lists each one
under "Deprecated". An element whose class gets another name carries both classes
until the next major.

## Pre-releases

A version such as `1.0.0-rc.1` is published under the `next` dist-tag and does not
move `latest`. Between release candidates an API changes only to correct a defect.
