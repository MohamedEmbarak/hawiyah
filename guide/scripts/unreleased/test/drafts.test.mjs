import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { linkModules } from '../check.mjs';
import { DRAFTS_DIR, DRAFTS_ROOT, draftFiles, mergeCatalog, readDocumentDrafts, readDrafts, readListDrafts, stageDrafts } from '../drafts.mjs';
import { promote } from '../promote.mjs';

const guideDir = resolve(fileURLToPath(new URL('../../..', import.meta.url)));
const repoDir = resolve(guideDir, '..');
const entry = (id, category = 'forms') => ({
  id, name: id, labelAr: 'اسم', category, description: 'd', cssClasses: [`hw-${id}`], interaction: 'static', sourceType: 'presentational', planned: [], built: [],
});
let root;
const write = (path, text) => { mkdirSync(join(root, path, '..'), { recursive: true }); writeFileSync(join(root, path), text); };
const draft = (id, value = entry(id)) => {
  write(join(DRAFTS_DIR, `${id}.json`), JSON.stringify(value));
  write(join(DRAFTS_DIR, `${id}.md`), `# ${id}\n`);
  write(join(DRAFTS_DIR, `${id}.ar.md`), `# ${id} ar\n`);
};
const catalog = () => JSON.parse(readFileSync(join(root, 'components.json'), 'utf8')).components;
const ids = () => catalog().map((item) => item.id);
const text = (path) => readFileSync(join(root, path), 'utf8');

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'hw-unreleased-'));
  write('components.json', JSON.stringify({ name: 'x', components: [entry('button', 'actions'), entry('field'), entry('card', 'layout')] }));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('pages that wait for a release', () => {
  it('reads complete drafts and ignores the README', () => {
    draft('radio-group');
    write(join(DRAFTS_DIR, 'README.md'), 'x');
    expect(readDrafts(root)).toMatchObject({ problems: [], drafts: [{ id: 'radio-group', files: ['radio-group.md', 'radio-group.ar.md'] }] });
  });

  it('reports an incomplete, misnamed or uncategorised draft', () => {
    write(join(DRAFTS_DIR, 'list.md'), '# List\n');
    write(join(DRAFTS_DIR, 'Bad Name.md'), 'x');
    draft('quote', { ...entry('other', 'unknown'), description: undefined });
    expect(readDrafts(root).problems.sort()).toEqual([
      'Bad Name.md is not <id>.json, <id>.md or <id>.ar.md',
      'list has no list.json and no list.ar.md',
      'quote.json has no description',
      'quote.json has the category "unknown", which no component of components.json has',
      'quote.json has the id "other"',
    ]);
    expect(() => stageDrafts(root, root)).toThrow('docs/unreleased: components/');
  });

  it('places each entry after the last entry of its category', () => {
    const published = { components: [entry('button', 'actions'), entry('field'), entry('card', 'layout')] };
    expect(mergeCatalog(published, [entry('radio-group'), entry('checkbox-group')]).components.map((item) => item.id)).toEqual(['button', 'field', 'radio-group', 'checkbox-group', 'card']);
  });

  it('stages the pages and entries, and promotes them once', () => {
    draft('radio-group');
    expect(promote(root)).toEqual(['radio-group']);
    expect(ids()).toEqual(['button', 'field', 'radio-group', 'card']);
    expect(readFileSync(join(root, 'docs', 'components', 'radio-group.ar.md'), 'utf8')).toBe('# radio-group ar\n');
    expect(readdirSync(join(root, DRAFTS_DIR))).toEqual([]);
    expect(promote(root)).toEqual([]);
  });

  it('replaces the page of a published component, and its entry only when a new one is given', () => {
    write('docs/components/field.md', '# old\n');
    write(join(DRAFTS_DIR, 'field.md'), '# new\n');
    expect(readDrafts(root).problems).toEqual(['field has no field.ar.md']);
    write(join(DRAFTS_DIR, 'field.ar.md'), '# new ar\n');
    expect(readDrafts(root)).toMatchObject({ problems: [], drafts: [{ key: 'field', entry: null }] });
    draft('button', { ...entry('button', 'actions'), description: 'changed' });
    expect(promote(root)).toEqual(['button', 'field']);
    expect(ids()).toEqual(['button', 'field', 'card']);
    expect(catalog()[0].description).toBe('changed');
    expect([text('docs/components/field.md'), text('docs/components/field.ar.md')]).toEqual(['# new\n', '# new ar\n']);
    expect(readdirSync(join(root, DRAFTS_DIR))).toEqual([]);
  });

  it('holds guides and templates, a new list of them and the glossary', () => {
    write('docs/guides/index.json', JSON.stringify({ pages: ['theming'] }));
    write('docs/templates/index.json', JSON.stringify({ pages: ['form'] }));
    write('docs/templates/form.md', '# form\n');
    const pair = (dir, id) => { write(join(DRAFTS_ROOT, dir, `${id}.md`), `# ${id}\n`); write(join(DRAFTS_ROOT, dir, `${id}.ar.md`), `# ${id} ar\n`); };
    pair('guides', 'theming');
    write(join(DRAFTS_ROOT, 'guides', 'glossary.md'), '# terms\n');
    pair('templates', 'login');
    expect(readDocumentDrafts(root).problems).toEqual(['templates/login is not in the index.json of templates; add docs/unreleased/templates/index.json with the new list']);
    write(join(DRAFTS_ROOT, 'templates', 'index.json'), JSON.stringify({ pages: ['form', 'login'] }));
    expect(promote(root)).toEqual(['guide:theming', 'template:login']);
    expect(['guides/theming.md', 'guides/glossary.md', 'templates/login.ar.md'].map((file) => text(`docs/${file}`))).toEqual(['# theming\n', '# terms\n', '# login ar\n']);
    expect(JSON.parse(text('docs/templates/index.json')).pages).toEqual(['form', 'login']);
    expect(['guides', 'templates'].flatMap((dir) => readdirSync(join(root, DRAFTS_ROOT, dir)))).toEqual([]);
  });

  it('reports a guide without its Arabic page, a file that is no page and a listed template without a page', () => {
    write('docs/guides/index.json', JSON.stringify({ pages: ['theming'] }));
    write('docs/guides/theming.md', '# theming\n');
    write(join(DRAFTS_ROOT, 'guides', 'theming.md'), '# theming\n');
    write(join(DRAFTS_ROOT, 'guides', 'theming.json'), '{}');
    write(join(DRAFTS_ROOT, 'templates', 'index.json'), JSON.stringify({ pages: ['login'] }));
    expect(readDocumentDrafts(root).problems).toEqual([
      'guides/theming.json is not <id>.md or <id>.ar.md',
      'guides/theming has no theming.ar.md',
      'templates/index.json lists login, which has no page',
    ]);
  });

  it("holds changes of the lead's lists, places them beside the pages and promotes them", () => {
    const list = 'guide/scripts/equivalence/vanilla-hooks.json', exceptions = 'guide/scripts/api-tables/vocabulary-exceptions.json';
    write(list, JSON.stringify([{ component: 'tabs', attribute: 'data-a', reason: 'old' }, { component: 'card', attribute: 'data-b', reason: 'kept' }, { component: 'menu', attribute: 'data-c', reason: 'gone' }]));
    write(exceptions, JSON.stringify({ $comment: 'c', entries: [] }));
    write(join(DRAFTS_ROOT, 'lists', 'vanilla-hooks.json'), JSON.stringify({ add: [{ component: 'tabs', attribute: 'data-a', reason: 'new' }, { component: 'field', attribute: 'data-d', reason: 'added' }], remove: [{ component: 'menu', attribute: 'data-c' }] }));
    write(join(DRAFTS_ROOT, 'lists', 'vocabulary-exceptions.json'), JSON.stringify({ add: [{ file: 'docs/components/field.md', text: 'x' }] }));
    expect(promote(root)).toEqual([]);
    expect(JSON.parse(text(list)).map(({ component, reason }) => `${component} ${reason}`)).toEqual(['tabs new', 'card kept', 'field added']);
    expect(JSON.parse(text(exceptions))).toEqual({ $comment: 'c', entries: [{ file: 'docs/components/field.md', text: 'x' }] });
    expect(readdirSync(join(root, DRAFTS_ROOT, 'lists'))).toEqual([]);
  });

  it('gives the known differences of the coming version its number', () => {
    const list = 'guide/scripts/equivalence/known-differences.json', old = { id: 'a', source: 'CHANGELOG.md, 0.3.0, Known defects in 0.3.0: Old' };
    write(list, JSON.stringify([old]));
    write('guide/package.json', JSON.stringify({ dependencies: { '@hawiyah/styles': '1.0.0' } }));
    write(join(DRAFTS_ROOT, 'lists', 'known-differences.json'), JSON.stringify({ add: [{ id: 'b', source: 'CHANGELOG.md, Unreleased, Known defects: New' }] }));
    promote(root);
    expect(JSON.parse(text(list))).toEqual([old, { id: 'b', source: 'CHANGELOG.md, 1.0.0, Known defects in 1.0.0: New' }]);
  });

  it('reports a list that is none of the lead, another field in it and a removal of an entry that is not there', () => {
    write('guide/scripts/equivalence/angular-hosts.json', '[]');
    write(join(DRAFTS_ROOT, 'lists', 'other.json'), '{}');
    write(join(DRAFTS_ROOT, 'lists', 'angular-hosts.json'), JSON.stringify({ entries: [], remove: [{ component: 'tag', element: 'hw-tag' }] }));
    expect(readListDrafts(root).problems).toEqual(['lists/angular-hosts.json holds "add" and "remove" only, not entries', expect.stringMatching(/^lists\/other\.json is none of known-differences\.json, /)]);
    rmSync(join(root, DRAFTS_ROOT, 'lists', 'other.json'));
    write(join(DRAFTS_ROOT, 'lists', 'angular-hosts.json'), JSON.stringify({ remove: [{ component: 'tag', element: 'hw-tag' }] }));
    expect(() => stageDrafts(root, root)).toThrow('removes ["tag","hw-tag"], which');
  });

  it('changes nothing when no page waits', () => {
    const before = readFileSync(join(root, 'components.json'), 'utf8');
    expect(stageDrafts(root, root)).toEqual([]);
    expect(readFileSync(join(root, 'components.json'), 'utf8')).toBe(before);
  });

  it('links every module but the packages of the working tree', () => {
    for (const name of ['vue', '@types', '@hawiyah', '.bin']) mkdirSync(join(root, 'from', name), { recursive: true });
    const linked = [];
    linkModules(join(root, 'from'), join(root, 'to'), (from) => linked.push(from));
    expect(linked.sort()).toEqual([join(root, 'from', '@types'), join(root, 'from', 'vue')]);
    expect(existsSync(join(root, 'to'))).toBe(true);
  });

  it('holds valid drafts in this repository', () => {
    expect(() => draftFiles(repoDir)).not.toThrow();
  });
});
