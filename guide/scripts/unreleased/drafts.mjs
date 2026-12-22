// Pages that wait for a release.
//
// The guides are pinned to the published packages, so docs/components/, docs/guides/
// and docs/templates/ describe the published version. What describes the source
// after it stays in docs/unreleased/ until the release, in the same three folders:
//
//   components/<id>.json    the entry of components.json (a new component, or an entry that changed)
//   components/<id>.md      the English page, written as if it stood in docs/components/
//   components/<id>.ar.md   the Arabic page
//   guides/, templates/     <id>.md and <id>.ar.md; index.json when the list of pages changed
//   guides/glossary.md      the glossary, when it changed
//
// A page of a published component, guide or template replaces the published page.
// The preview build (scripts/preview/build-preview.mjs) and check:unreleased place
// the drafts into a copy of the repository that uses the packages of the working
// tree. promote.mjs moves them into place when the version is published.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const DRAFTS_ROOT = join('docs', 'unreleased');
export const DRAFTS_DIR = join(DRAFTS_ROOT, 'components');
const FILE = /^([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(\.json|\.md|\.ar\.md)$/;
/** The fields of an entry that the guide reads. */
const REQUIRED = ['id', 'name', 'labelAr', 'category', 'description', 'cssClasses', 'interaction', 'sourceType', 'planned', 'built'];
/** The page lists that have an index.json, and the files beside them that are no page. */
const LISTS = [{ dir: 'guides', kind: 'guide', single: ['glossary.md'] }, { dir: 'templates', kind: 'template', single: [] }];

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

export function readCatalog(repoDir) {
  return readJson(join(repoDir, 'components.json'));
}

/** The files of one folder of docs/unreleased/ as a map from id to suffixes; a name of another form is a problem. */
function scan(dir, forms, problems, skip = []) {
  const found = new Map();
  for (const name of existsSync(dir) ? readdirSync(dir).sort() : []) {
    if (name === 'README.md' || skip.includes(name)) continue;
    const match = FILE.exec(name);
    if (!match || !forms.includes(match[2])) problems.push(`${name} is not ${forms.map((suffix) => `<id>${suffix}`).join(', ').replace(/, ([^,]*)$/, ' or $1')}`);
    else found.set(match[1], [...(found.get(match[1]) ?? []), match[2]]);
  }
  return found;
}

const absentFiles = (id, suffixes, needed) => {
  const missing = needed.filter((suffix) => !suffixes.includes(suffix));
  return missing.length ? `${id} has no ${missing.map((suffix) => `${id}${suffix}`).join(' and no ')}` : '';
};

/** The components: { drafts: [{ key, id, entry, files }], problems }. A draft of a published component needs an entry only when the entry changes. */
export function readDrafts(repoDir, catalog = readCatalog(repoDir)) {
  const dir = join(repoDir, DRAFTS_DIR);
  const problems = [];
  const known = new Set(catalog.components.map((item) => item.id));
  const categories = new Set(catalog.components.map((item) => item.category));
  const drafts = [];
  for (const [id, suffixes] of scan(dir, ['.json', '.md', '.ar.md'], problems)) {
    const missing = absentFiles(id, suffixes, known.has(id) ? ['.md', '.ar.md'] : ['.json', '.md', '.ar.md']);
    if (missing) { problems.push(missing); continue; }
    const files = [`${id}.md`, `${id}.ar.md`];
    if (!suffixes.includes('.json')) { drafts.push({ key: id, id, entry: null, files }); continue; }
    let entry;
    try {
      entry = readJson(join(dir, `${id}.json`));
    } catch (error) { problems.push(`${id}.json cannot be read: ${error.message}`); continue; }
    if (entry.id !== id) problems.push(`${id}.json has the id "${entry.id}"`);
    const absent = REQUIRED.filter((field) => entry[field] === undefined);
    if (absent.length) problems.push(`${id}.json has no ${absent.join(', ')}`);
    if (entry.category !== undefined && !categories.has(entry.category)) problems.push(`${id}.json has the category "${entry.category}", which no component of components.json has`);
    drafts.push({ key: id, id, entry, files });
  }
  return { drafts, problems };
}

/** The guides and templates: { documents: [{ key, id, dir, files }], extra: [{ dir, file }], problems }. */
export function readDocumentDrafts(repoDir) {
  const problems = [];
  const documents = [];
  const extra = [];
  for (const { dir, kind, single } of LISTS) {
    const from = join(repoDir, DRAFTS_ROOT, dir);
    const own = [];
    const found = scan(from, ['.md', '.ar.md'], own, ['index.json', ...single]);
    problems.push(...own.map((problem) => `${dir}/${problem}`));
    for (const file of ['index.json', ...single]) if (existsSync(join(from, file))) extra.push({ dir, file });
    const list = [join(from, 'index.json'), join(repoDir, 'docs', dir, 'index.json')].find((file) => existsSync(file));
    const ids = list ? readJson(list).pages : [];
    for (const [id, suffixes] of found) {
      const missing = absentFiles(id, suffixes, ['.md', '.ar.md']);
      if (missing) { problems.push(`${dir}/${missing}`); continue; }
      if (!ids.includes(id)) problems.push(`${dir}/${id} is not in the index.json of ${dir}; add docs/unreleased/${dir}/index.json with the new list`);
      documents.push({ key: `${kind}:${id}`, id, dir, files: [`${id}.md`, `${id}.ar.md`] });
    }
    for (const id of ids) if (!found.has(id) && !existsSync(join(repoDir, 'docs', dir, `${id}.md`))) problems.push(`${dir}/index.json lists ${id}, which has no page`);
  }
  return { documents, extra, problems };
}

/** The catalogue with the drafts' entries: a published component keeps its place, a new one follows the last entry of its category. */
export function mergeCatalog(catalog, entries) {
  const components = [...catalog.components];
  for (const entry of entries) {
    const own = components.findIndex((item) => item.id === entry.id);
    if (own >= 0) { components[own] = entry; continue; }
    const last = components.findLastIndex((item) => item.category === entry.category);
    components.splice(last < 0 ? components.length : last + 1, 0, entry);
  }
  return { ...catalog, components };
}

/** Every file of docs/unreleased/ that a release moves, relative to the repository, with the file it becomes; an entry becomes part of components.json. */
export function draftFiles(repoDir) {
  const components = readDrafts(repoDir);
  const lists = readDocumentDrafts(repoDir);
  const problems = [...components.problems.map((problem) => `components/${problem}`), ...lists.problems];
  if (problems.length) throw new Error(`docs/unreleased: ${problems.join('; ')}`);
  const pages = (dir, file) => ({ from: join(DRAFTS_ROOT, dir, file), to: join('docs', dir, file) });
  return {
    keys: [...components.drafts, ...lists.documents].map(({ key }) => key),
    entries: components.drafts.flatMap(({ entry }) => entry ?? []),
    files: [
      ...components.drafts.flatMap(({ files }) => files.map((file) => pages('components', file))),
      ...lists.documents.flatMap(({ dir, files }) => files.map((file) => pages(dir, file))),
      ...lists.extra.map(({ dir, file }) => pages(dir, file)),
    ],
    entryFiles: components.drafts.filter(({ entry }) => entry).map(({ id }) => join(DRAFTS_DIR, `${id}.json`)),
  };
}

/** Writes the drafts of `repoDir` into `targetDir`, which holds components.json and docs/. Returns the keys of the pages, as check:page takes them. */
export function stageDrafts(repoDir, targetDir) {
  const { keys, entries, files } = draftFiles(repoDir);
  for (const { from, to } of files) {
    mkdirSync(join(targetDir, to, '..'), { recursive: true });
    writeFileSync(join(targetDir, to), readFileSync(join(repoDir, from)));
  }
  if (entries.length) writeFileSync(join(targetDir, 'components.json'), `${JSON.stringify(mergeCatalog(readCatalog(targetDir), entries), null, 2)}\n`);
  return keys;
}
