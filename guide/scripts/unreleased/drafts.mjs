// Component pages that wait for a release.
//
// The guide is pinned to the published packages, so a component that no published
// version contains cannot have a page in docs/components/ or an entry in
// components.json: every example of such a page would fail to compile. Until the
// release its three files stay in docs/unreleased/components/:
//
//   <id>.json    the entry of components.json
//   <id>.md      the English page, written as if it stood in docs/components/
//   <id>.ar.md   the Arabic page
//
// The preview build (scripts/preview/build-preview.mjs) and check:unreleased place
// the drafts into a copy of the repository that uses the packages of the working
// tree. promote.mjs moves them into place when the version is published.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const DRAFTS_DIR = join('docs', 'unreleased', 'components');
const FILE = /^([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(\.json|\.md|\.ar\.md)$/;
/** The fields of an entry that the guide reads. */
const REQUIRED = ['id', 'name', 'labelAr', 'category', 'description', 'cssClasses', 'interaction', 'sourceType', 'planned', 'built'];

export function readCatalog(repoDir) {
  return JSON.parse(readFileSync(join(repoDir, 'components.json'), 'utf8'));
}

/**
 * The drafts of the repository, in id order: { drafts: [{ id, entry, files }], problems }.
 * A draft is complete when its entry and both pages exist.
 */
export function readDrafts(repoDir, catalog = readCatalog(repoDir)) {
  const dir = join(repoDir, DRAFTS_DIR);
  const problems = [];
  const found = new Map();
  for (const name of existsSync(dir) ? readdirSync(dir).sort() : []) {
    if (name === 'README.md') continue;
    const match = FILE.exec(name);
    if (!match) problems.push(`${name} is not <id>.json, <id>.md or <id>.ar.md`);
    else found.set(match[1], [...(found.get(match[1]) ?? []), match[2]]);
  }
  const known = new Set(catalog.components.map((item) => item.id));
  const categories = new Set(catalog.components.map((item) => item.category));
  const drafts = [];
  for (const [id, suffixes] of found) {
    const missing = ['.json', '.md', '.ar.md'].filter((suffix) => !suffixes.includes(suffix));
    if (missing.length) { problems.push(`${id} has no ${missing.map((suffix) => `${id}${suffix}`).join(' and no ')}`); continue; }
    let entry;
    try {
      entry = JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8'));
    } catch (error) { problems.push(`${id}.json cannot be read: ${error.message}`); continue; }
    if (entry.id !== id) problems.push(`${id}.json has the id "${entry.id}"`);
    if (known.has(id)) problems.push(`${id} is already in components.json; move the text of its draft into docs/components/`);
    const absent = REQUIRED.filter((field) => entry[field] === undefined);
    if (absent.length) problems.push(`${id}.json has no ${absent.join(', ')}`);
    if (entry.category !== undefined && !categories.has(entry.category)) problems.push(`${id}.json has the category "${entry.category}", which no component of components.json has`);
    drafts.push({ id, entry, files: [`${id}.md`, `${id}.ar.md`] });
  }
  return { drafts, problems };
}

/** The catalogue with the drafts' entries, each after the last entry of its category. */
export function mergeCatalog(catalog, entries) {
  const components = [...catalog.components];
  for (const entry of entries) {
    const last = components.findLastIndex((item) => item.category === entry.category);
    components.splice(last < 0 ? components.length : last + 1, 0, entry);
  }
  return { ...catalog, components };
}

/** Writes the drafts of `repoDir` into `targetDir`, which holds components.json and docs/components/. Returns the ids. */
export function stageDrafts(repoDir, targetDir) {
  const { drafts, problems } = readDrafts(repoDir);
  if (problems.length) throw new Error(`docs/unreleased/components: ${problems.join('; ')}`);
  const pages = join(targetDir, 'docs', 'components');
  mkdirSync(pages, { recursive: true });
  for (const { files } of drafts) for (const file of files) writeFileSync(join(pages, file), readFileSync(join(repoDir, DRAFTS_DIR, file)));
  if (drafts.length) writeFileSync(join(targetDir, 'components.json'), `${JSON.stringify(mergeCatalog(readCatalog(targetDir), drafts.map(({ entry }) => entry)), null, 2)}\n`);
  return drafts.map(({ id }) => id);
}
