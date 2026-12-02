// Prepares everything the preview frame and the editor load at run time, from
// the installed (published) packages only:
//   public/runtime/modules/     React, Vue, Angular and the @hawiyah adapters as
//                               shared ES modules, addressed by an import map
//   public/runtime/compilers/   Sucrase, the Vue SFC compiler and TypeScript,
//                               loaded by the editor worker on the first edit
//   public/runtime/styles/      the published dist of @hawiyah/styles
//   public/runtime/runner.js    the preview runner (copied from preview/)
//   public/preview.html         the preview document with its import map
//   public/404.html             sends addresses of the earlier guide to this one
//   public/data/                the examples (scripts/examples/build-examples.mjs)
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildExamples } from './examples/build-examples.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, '..');
const require = createRequire(join(site, 'package.json'));
const repo = resolve(site, '..');
const publicDir = join(site, 'public');
const runtimeDir = join(publicDir, 'runtime');
const cacheDir = join(site, '.cache', 'entries');

/** Specifiers the examples may import, by framework. */
export const SPECIFIERS = [
  '@hawiyah/vanilla', '@hawiyah/core', '@hawiyah/tokens',
  'react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', '@hawiyah/react',
  'vue', '@hawiyah/vue',
  '@angular/core', '@angular/common', '@angular/compiler', '@angular/platform-browser', '@angular/forms',
  'rxjs', 'rxjs/operators', '@hawiyah/angular',
];
const COMMONJS = new Set(['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime']);
const packageDir = (name) => join(site, 'node_modules', ...name.split('/'));
const safeName = (specifier) => specifier.replace(/^@/, '').replace(/[/]/g, '__');

function writeEntries() {
  rmSync(cacheDir, { recursive: true, force: true });
  mkdirSync(cacheDir, { recursive: true });
  const entries = {};
  for (const specifier of SPECIFIERS) {
    const file = join(cacheDir, `${safeName(specifier)}.js`);
    let body;
    if (COMMONJS.has(specifier)) {
      // esbuild cannot see the names of a CommonJS module: list them explicitly.
      const names = Object.keys(require(specifier)).filter((name) => /^[A-Za-z_$][\w$]*$/.test(name) && name !== 'default');
      body = `import __m from '${specifier}';\nexport default __m;\nexport const { ${names.join(', ')} } = __m;\n`;
    } else {
      body = `export * from '${specifier}';\n`;
    }
    writeFileSync(file, body);
    entries[safeName(specifier)] = file;
  }
  return entries;
}

async function bundleModules() {
  const entries = writeEntries();
  const outdir = join(runtimeDir, 'modules');
  await build({
    entryPoints: entries,
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    outdir,
    chunkNames: 'chunks/[name]-[hash]',
    legalComments: 'eof',
    alias: { vue: 'vue/dist/vue.esm-bundler.js' },
    define: {
      'process.env.NODE_ENV': '"production"',
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
    logLevel: 'warning',
  });
  const imports = {};
  for (const specifier of SPECIFIERS) imports[specifier] = `./runtime/modules/${safeName(specifier)}.js`;
  return { imports };
}

async function bundleCompilers() {
  const outdir = join(runtimeDir, 'compilers');
  mkdirSync(outdir, { recursive: true });
  const sucraseEntry = join(cacheDir, 'sucrase-entry.js');
  writeFileSync(sucraseEntry, "export { transform } from 'sucrase';\n");
  await build({
    entryPoints: { sucrase: sucraseEntry },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    outdir,
    legalComments: 'eof',
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'warning',
  });
  const sfcDir = packageDir('@vue/compiler-sfc');
  cpSync(join(sfcDir, 'dist', 'compiler-sfc.esm-browser.js'), join(outdir, 'compiler-sfc.js'));
  const tsDir = packageDir('typescript');
  cpSync(join(tsDir, 'lib', 'typescript.js'), join(outdir, 'typescript.js'));
  cpSync(join(tsDir, 'LICENSE.txt'), join(outdir, 'typescript.LICENSE.txt'));
}

function copyStyles() {
  const stylesDir = packageDir('@hawiyah/styles');
  cpSync(join(stylesDir, 'dist'), join(runtimeDir, 'styles'), { recursive: true });
  for (const file of ['LICENSE', 'NOTICE']) cpSync(join(stylesDir, file), join(runtimeDir, 'styles', file));
}

function writePreview(importMap) {
  cpSync(join(site, 'preview', 'runner.js'), join(runtimeDir, 'runner.js'));
  cpSync(join(site, 'preview', 'preview.css'), join(runtimeDir, 'preview.css'));
  const html = `<!doctype html>
<html lang="ar" dir="rtl" data-hw-theme="dga" data-hw-mode="light" data-hw-density="comfortable">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Hawiyah preview</title>
<link rel="stylesheet" href="./runtime/styles/fonts.css">
<link rel="stylesheet" href="./runtime/styles/styles.css">
<link rel="stylesheet" href="./runtime/preview.css">
<script type="importmap">${JSON.stringify(importMap)}</script>
<script type="module" src="./runtime/runner.js"></script>
</head>
<body>
<div id="stage"><div id="app"></div></div>
</body>
</html>
`;
  writeFileSync(join(publicDir, 'preview.html'), html);
}

// GitHub Pages serves 404.html for every missing address. The earlier guide had
// one page per component, guide and template, under /<base>/<ar|en>/; links to
// those pages still exist. A component or template page opens it in the editor,
// a guide page opens its Markdown file on GitHub, and every other
// address of the earlier guide opens this guide, in the language of the address.
// Any other missing address shows a short message with a link.
function writeNotFound() {
  const base = process.env.HAWIYAH_BASE_PATH ?? '/';
  const docs = Object.fromEntries(['guides'].map((kind) => [
    kind,
    readdirSync(join(repo, 'docs', kind)).filter((name) => name.endsWith('.md')).sort(),
  ]));
  const script = `(() => {
  const base = ${JSON.stringify(base)};
  const docs = ${JSON.stringify(docs)};
  const path = location.pathname.startsWith(base) ? location.pathname.slice(base.length) : '';
  const match = /^(ar|en)(?:[/]|$)(?:(components|guides|templates)[/]([a-z0-9-]+))?/.exec(path);
  if (!match) return;
  const [, lang, kind, id] = match;
  try { localStorage.setItem('hawiyah.ui', lang); } catch {}
  let target = base;
  if (kind === 'components') target = base + '#component/' + id;
  else if (kind === 'templates') target = base + '#component/template-' + id;
  else if (kind) {
    const file = [id + (lang === 'ar' ? '.ar' : '') + '.md', id + '.md'].find((name) => docs[kind].includes(name));
    if (file) target = 'https://github.com/MohamedEmbarak/hawiyah/blob/main/docs/' + kind + '/' + file;
  }
  location.replace(target);
})();`;
  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>هوية · الصفحة غير موجودة</title>
<script>${script}</script>
</head>
<body>
<p>هذه الصفحة غير موجودة. <a href="${base}">افتح دليل هوية</a>.</p>
<p lang="en" dir="ltr">This page does not exist. <a href="${base}">Open the Hawiyah guide</a>.</p>
</body>
</html>
`;
  writeFileSync(join(publicDir, '404.html'), html);
}

async function main() {
  const started = Date.now();
  rmSync(runtimeDir, { recursive: true, force: true });
  mkdirSync(runtimeDir, { recursive: true });
  buildExamples();
  const importMap = await bundleModules();
  await bundleCompilers();
  copyStyles();
  writePreview(importMap);
  writeNotFound();
  const version = JSON.parse(readFileSync(join(packageDir('@hawiyah/styles'), 'package.json'), 'utf8')).version;
  console.log(`runtime: @hawiyah ${version}, ${SPECIFIERS.length} modules, ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

await main();
