// Reads the live examples of docs/components/<id>.md and <id>.ar.md, and of the
// page templates in docs/templates/<id>.md and <id>.ar.md, completes each block
// to a whole file per framework (the wrap helpers of the Angular guide),
// precompiles React, Vue and Angular with the same compile core the editor
// worker uses, and writes:
//   public/data/catalog.json            components, categories, example titles
//   public/data/examples/<id>.json      sources and precompiled modules
// The docs write React and Vue in TypeScript. The JavaScript version of a file is
// the same file with its types removed; it is stored (as `js`) only where the
// editor cannot derive it itself, that is where the file has type annotations.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sucrase from 'sucrase';
import * as sfc from '@vue/compiler-sfc';
import ts from 'typescript';
import { wrapAngular, wrapReact, wrapVanilla, wrapVue } from './wrap.mjs';
import { compileAngular, compileReact, compileVue } from '../../src/compile/core.js';

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, '../..');
const repo = resolve(site, '..');
const docsDir = join(repo, 'docs', 'components');
const templatesDir = join(repo, 'docs', 'templates');

/** The page templates, in the order of the list; the first one opens the guide. */
const TEMPLATES = [
  { id: 'service', en: 'Service page', ar: 'صفحة خدمة' },
  { id: 'form', en: 'Service request form', ar: 'نموذج طلب خدمة' },
  { id: 'home', en: 'Home page of a portal', ar: 'الصفحة الرئيسية لبوابة' },
  { id: 'search', en: 'Search results', ar: 'نتائج البحث' },
];
const outDir = join(site, 'public', 'data');

const LANG_OF_BLOCK = { html: 'vanilla', tsx: 'react', jsx: 'react', vue: 'vue' };

/** Groups of live blocks of one Markdown page, in page order. */
export function parsePage(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let title = null;
  let intro = null;
  let heading = null;
  let lastParagraph = null;
  let paragraph = [];
  const groups = new Map();

  const flush = () => {
    if (paragraph.length === 0) return;
    const value = paragraph.join(' ').trim();
    paragraph = [];
    if (/^(\||Table:|[-*] |\d+\. |>)/.test(value)) return;
    lastParagraph = value;
    if (intro === null && title !== null && heading === null) intro = value;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const fence = /^(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      flush();
      const marker = fence[1];
      const info = fence[2].trim();
      const body = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith(marker)) {
        body.push(lines[i]);
        i += 1;
      }
      const live = /^(\w+)\s+live\s+example=([a-z][a-z0-9-]*)(.*)$/.exec(info);
      if (!live) continue;
      const [, lang, name, rest] = live;
      const framework = lang === 'ts' && /framework=angular/.test(rest) ? 'angular' : LANG_OF_BLOCK[lang];
      if (!framework) continue;
      let group = groups.get(name);
      if (!group) {
        group = { name, heading, note: lastParagraph, width: null, blocks: {} };
        groups.set(name, group);
      }
      const width = /\bwidth=(\d+)/.exec(rest);
      if (width) group.width = Number(width[1]);
      group.blocks[framework] = body.join('\n');
      continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      flush();
      if (h[1].length === 1) title = h[2].trim();
      else heading = h[2].trim();
      lastParagraph = null;
      continue;
    }
    if (line.trim() === '') {
      flush();
      continue;
    }
    paragraph.push(line.trim());
  }
  flush();
  return { title, intro, groups: [...groups.values()] };
}

const FRAGMENT = /\n {4}<>\n([\s\S]*)\n {4}<\/>\n/;

/** Drops the fragment the wrapper adds when the snippet has a single root element. */
function unwrapFragment(source) {
  const match = FRAGMENT.exec(source);
  if (!match) return source;
  const file = ts.createSourceFile('App.tsx', `const x = <>${match[1]}</>;`, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
  let fragment = null;
  const find = (node) => { if (!fragment && ts.isJsxFragment(node)) fragment = node; else ts.forEachChild(node, find); };
  find(file);
  if (!fragment) return source;
  const roots = fragment.children.filter((child) => !(ts.isJsxText(child) && child.text.trim() === ""));
  if (roots.length !== 1 || !(ts.isJsxElement(roots[0]) || ts.isJsxSelfClosingElement(roots[0]))) return source;
  const body = match[1].split('\n').map((line) => line.replace(/^ {2}/, '')).join('\n');
  return source.replace(match[0], '\n' + body + '\n');
}

const VUE_TS_SCRIPT = '<script setup lang="ts">';

/** Removes the types of a TypeScript source, keeping every line where it was. */
function stripTypes(source, jsx) {
  const out = sucrase.transform(source, {
    transforms: jsx ? ['typescript', 'jsx'] : ['typescript'],
    jsxRuntime: 'preserve',
    keepUnusedImports: true,
    disableESTransforms: true,
    filePath: jsx ? 'App.tsx' : 'App.ts',
  }).code;
  const before = source.split('\n');
  // Sucrase blanks the removed tokens in place; on a line it changed, close the gaps they leave.
  return out
    .split('\n')
    .map((line, i) => (line === before[i] ? line : line.replace(/^(\s*)(.*?)\s*$/, (_, indent, rest) => indent + rest.replace(/ {2,}/g, ' ').replace(/ +([,;)\]])/g, '$1'))))
    .join('\n');
}

/** The JavaScript version of a React or Vue file. */
export function toJavaScript(framework, source) {
  if (framework === 'react') return stripTypes(source, true);
  return source.replace(/<script setup lang="ts">([\s\S]*?)<\/script>/, (_, body) => `<script setup>${stripTypes(body, false)}</script>`);
}

/** What the editor derives by itself: the same text, without lang="ts" on a Vue script. */
export const plainJavaScript = (framework, source) => (framework === 'vue' ? source.replace(VUE_TS_SCRIPT, '<script setup>') : source);

function wrapGroup(group) {
  const files = {};
  const problems = [];
  if (group.blocks.vanilla !== undefined) files.vanilla = { source: wrapVanilla(group.blocks.vanilla).files['index.html'] };
  if (group.blocks.react !== undefined) {
    const wrapped = wrapReact(group.blocks.react, site);
    files.react = { source: unwrapFragment(wrapped.source.replace('export default function Example()', 'export default function App()')) };
  }
  if (group.blocks.vue !== undefined) files.vue = { source: wrapVue(group.blocks.vue, site).source };
  if (group.blocks.angular !== undefined) {
    const wrapped = wrapAngular(group.blocks.angular, site, { className: 'App', selector: 'app-root' });
    if (wrapped.source) files.angular = { source: wrapped.source };
    else problems.push(`angular: ${wrapped.errors.map((e) => e.message).join('; ')}`);
  }
  for (const [framework, file] of Object.entries(files)) {
    if (framework !== 'react' && framework !== 'vue') continue;
    try {
      const js = toJavaScript(framework, file.source);
      if (js !== plainJavaScript(framework, file.source)) file.js = js;
      // The JavaScript version has to run as it is shown.
      if (framework === 'react') compileReact(sucrase, js, false);
      else compileVue(sfc, sucrase, js);
    } catch (error) {
      problems.push(`${framework} (JavaScript): ${error.message}`);
    }
  }
  for (const [framework, file] of Object.entries(files)) {
    try {
      if (framework === 'react') file.compiled = compileReact(sucrase, file.source);
      if (framework === 'vue') {
        const out = compileVue(sfc, sucrase, file.source);
        file.compiled = out.code;
        if (out.css) file.css = out.css;
      }
      if (framework === 'angular') file.compiled = compileAngular(ts, file.source);
    } catch (error) {
      problems.push(`${framework}: ${error.message}`);
    }
  }
  return { files, problems };
}

/** Unique, readable titles: the section heading, with the example name when two groups share it. */
function titles(groups) {
  const counts = new Map();
  for (const group of groups) counts.set(group.heading, (counts.get(group.heading) ?? 0) + 1);
  return groups.map((group) => {
    const heading = /^(Example|مثال)$/.test(group.heading ?? '') ? (group.heading === 'مثال' ? 'المثال الأساسي' : 'Basic example') : (group.heading ?? group.name);
    return counts.get(group.heading) > 1 ? `${heading} · ${group.name}` : heading;
  });
}

export function buildExamples({ log = console.log } = {}) {
  const catalogue = JSON.parse(readFileSync(join(repo, 'components.json'), 'utf8'));
  const categories = JSON.parse(readFileSync(join(here, 'categories.json'), 'utf8'));
  rmSync(join(outDir, 'examples'), { recursive: true, force: true });
  mkdirSync(join(outDir, 'examples'), { recursive: true });
  const available = new Set(readdirSync(docsDir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/(\.ar)?\.md$/, '')));
  const sources = [
    ...TEMPLATES.map((template, rank) => ({
      id: `template-${template.id}`,
      name: template.en,
      nameAr: template.ar,
      category: 'templates',
      rank,
      doc: `docs/templates/${template.id}.md`,
      enPath: join(templatesDir, `${template.id}.md`),
      arPath: join(templatesDir, `${template.id}.ar.md`),
    })),
    ...catalogue.components.filter((entry) => available.has(entry.id)).map((entry) => ({
      id: entry.id,
      name: entry.name,
      nameAr: entry.labelAr ?? entry.name,
      category: entry.category,
      rank: 0,
      doc: `docs/components/${entry.id}.md`,
      enPath: join(docsDir, `${entry.id}.md`),
      arPath: join(docsDir, `${entry.id}.ar.md`),
    })),
  ];
  const components = [];
  let problemCount = 0;
  for (const entry of sources) {
    const { enPath, arPath } = entry;
    if (!existsSync(enPath) || !existsSync(arPath)) continue;
    const en = parsePage(readFileSync(enPath, 'utf8'));
    const ar = parsePage(readFileSync(arPath, 'utf8'));
    const arByName = new Map(ar.groups.map((g) => [g.name, g]));
    const groups = en.groups.filter((g) => arByName.has(g.name));
    if (groups.length === 0) continue;
    const enTitles = titles(groups);
    const arTitles = titles(groups.map((g) => arByName.get(g.name)));
    const examples = {};
    const notes = {};
    const list = [];
    groups.forEach((group, index) => {
      const arGroup = arByName.get(group.name);
      const wrappedEn = wrapGroup(group);
      const wrappedAr = wrapGroup(arGroup);
      for (const problem of [...wrappedEn.problems, ...wrappedAr.problems]) {
        problemCount += 1;
        log(`  ${entry.id}/${group.name} ${problem}`);
      }
      examples[group.name] = { en: wrappedEn.files, ar: wrappedAr.files };
      notes[group.name] = { en: group.note, ar: arGroup.note };
      const item = { id: group.name, title: { en: enTitles[index], ar: arTitles[index] } };
      const width = group.width ?? arGroup.width;
      if (width) item.width = width;
      list.push(item);
    });
    writeFileSync(join(outDir, 'examples', `${entry.id}.json`), JSON.stringify({ id: entry.id, intro: { en: en.intro, ar: ar.intro }, notes, examples }));
    components.push({
      id: entry.id,
      name: entry.name,
      nameAr: entry.nameAr,
      category: entry.category,
      rank: entry.rank,
      doc: entry.doc,
      examples: list,
    });
  }
  const version = JSON.parse(readFileSync(join(site, 'node_modules', '@hawiyah', 'styles', 'package.json'), 'utf8')).version;
  const order = Object.keys(categories.en);
  components.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category) || a.rank - b.rank || a.name.localeCompare(b.name));
  writeFileSync(join(outDir, 'catalog.json'), JSON.stringify({ version, categories, components }));
  const templateCount = components.filter((c) => c.category === 'templates').length;
  log(`examples: ${components.length - templateCount} components and ${templateCount} templates, ${components.reduce((n, c) => n + c.examples.length, 0)} examples, ${problemCount} problems`);
  return { components, problemCount };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) buildExamples();
