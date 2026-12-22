import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { linkModules } from '../check.mjs';
import { DRAFTS_DIR, mergeCatalog, readDrafts, stageDrafts } from '../drafts.mjs';
import { promote } from '../promote.mjs';

const repoDir = resolve(fileURLToPath(new URL('../../../..', import.meta.url)));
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
const ids = () => JSON.parse(readFileSync(join(root, 'components.json'), 'utf8')).components.map((item) => item.id);

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'hw-unreleased-'));
  write('components.json', JSON.stringify({ name: 'x', components: [entry('button', 'actions'), entry('field'), entry('card', 'layout')] }));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('component pages that wait for a release', () => {
  it('reads complete drafts and ignores the README', () => {
    draft('radio-group');
    write(join(DRAFTS_DIR, 'README.md'), 'x');
    expect(readDrafts(root)).toMatchObject({ problems: [], drafts: [{ id: 'radio-group', files: ['radio-group.md', 'radio-group.ar.md'] }] });
  });

  it('reports an incomplete, misnamed, published or uncategorised draft', () => {
    write(join(DRAFTS_DIR, 'list.md'), '# List\n');
    write(join(DRAFTS_DIR, 'Bad Name.md'), 'x');
    draft('field');
    draft('quote', { ...entry('other', 'unknown'), description: undefined });
    expect(readDrafts(root).problems.sort()).toEqual([
      'Bad Name.md is not <id>.json, <id>.md or <id>.ar.md',
      'field is already in components.json; move the text of its draft into docs/components/',
      'list has no list.json and no list.ar.md',
      'quote.json has no description',
      'quote.json has the category "unknown", which no component of components.json has',
      'quote.json has the id "other"',
    ]);
    expect(() => stageDrafts(root, root)).toThrow('docs/unreleased/components: ');
  });

  it('places each entry after the last entry of its category', () => {
    const catalog = { components: [entry('button', 'actions'), entry('field'), entry('card', 'layout')] };
    expect(mergeCatalog(catalog, [entry('radio-group'), entry('checkbox-group')]).components.map((item) => item.id)).toEqual(['button', 'field', 'radio-group', 'checkbox-group', 'card']);
  });

  it('stages the pages and entries, and promotes them once', () => {
    draft('radio-group');
    expect(promote(root)).toEqual(['radio-group']);
    expect(ids()).toEqual(['button', 'field', 'radio-group', 'card']);
    expect(readFileSync(join(root, 'docs', 'components', 'radio-group.ar.md'), 'utf8')).toBe('# radio-group ar\n');
    expect(readdirSync(join(root, DRAFTS_DIR))).toEqual([]);
    expect(promote(root)).toEqual([]);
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
    expect(readDrafts(repoDir).problems).toEqual([]);
  });
});
