// Members of the package sources that no published version has (unreleased.json).
// Step 30 accepts that an API table leaves them out, so that one page passes both
// against the published packages and in a preview build from the local tarballs.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_UNRELEASED = join(here, 'unreleased.json');

/** The list with the pin it is compared with: the @hawiyah/core dependency of guide/package.json. */
export function readUnreleased(file = DEFAULT_UNRELEASED, packageFile = resolve(here, '..', '..', 'package.json')) {
  const list = JSON.parse(readFileSync(file, 'utf8'));
  return { published: list.published, components: list.components ?? {}, pin: JSON.parse(readFileSync(packageFile, 'utf8')).dependencies?.['@hawiyah/core'] };
}

/** The unreleased member names of one component in one adapter. */
export function unreleasedNames(list, id, framework) {
  return new Set(list?.components?.[id]?.[framework] ?? []);
}

/**
 * The list belongs to one published version. A pin on another version means that
 * the release has happened, so every entry is removed. A preview build pins
 * tarballs (file:...), which no published version describes; it is not judged here.
 */
export function unreleasedProblems(list) {
  const ids = Object.keys(list?.components ?? {});
  if (!ids.length || !/^\d/.test(String(list.pin)) || list.pin === list.published) return [];
  return [`names members that ${list.published} does not have, and guide/package.json pins ${list.pin}; `
    + `remove the entries of ${ids.join(', ')} and write their API tables again (npm run content:api-tables -- <id> --write)`];
}
