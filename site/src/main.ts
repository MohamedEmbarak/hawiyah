import './styles/guide.css';
import { createCodeEditor } from './code-editor';
import { compile, CompileFailure, whenCompilerLoads } from './compile/client';
import {
  BLOB, docHref, escapeHtml, FRAMEWORK_NAME, FRAMEWORKS, REPO, rich, texts,
  type Framework, type Lang, type Texts,
} from './i18n';
import { PreviewBridge, type PreviewEnv } from './preview-bridge';
import { installCommand, MAIN_FILE, SETUP } from './setup';

/* ------------------------------------------------------------------ data */

interface ExampleMeta { id: string; title: Record<Lang, string>; width?: number }
interface ComponentMeta { id: string; name: string; nameAr: string; category: string; examples: ExampleMeta[] }
interface Catalog { version: string; categories: Record<Lang, Record<string, string>>; components: ComponentMeta[] }
interface FileData { source: string; compiled?: string; css?: string }
interface ComponentData {
  id: string;
  intro: Record<Lang, string | null>;
  notes: Record<string, Record<Lang, string | null>>;
  examples: Record<string, Record<Lang, Partial<Record<Framework, FileData>>>>;
}

const BASE = import.meta.env.BASE_URL;

// The page's own hw- behavior comes from the same @hawiyah/vanilla module the
// preview frame runs (index.html preloads it), so it is downloaded once.
type Enhance = typeof import('@hawiyah/vanilla').enhance;
let enhance: Enhance = () => () => {};
async function loadVanilla() {
  // An absolute URL: the dev server would otherwise treat a public file as source.
  const url = new URL(`${BASE}runtime/modules/hawiyah__vanilla.js`, window.location.href).href;
  const vanilla = (await import(/* @vite-ignore */ url)) as typeof import('@hawiyah/vanilla');
  enhance = vanilla.enhance;
}

const componentCache = new Map<string, Promise<ComponentData>>();

function loadComponent(id: string): Promise<ComponentData> {
  let value = componentCache.get(id);
  if (!value) {
    value = fetch(`${BASE}data/examples/${id}.json`).then((response) => {
      if (!response.ok) throw new Error(`${id}: ${response.status}`);
      return response.json() as Promise<ComponentData>;
    });
    value.catch(() => componentCache.delete(id));
    componentCache.set(id, value);
  }
  return value;
}

/* ------------------------------------------------------------------ state */

type Dir = 'rtl' | 'ltr';
type Mode = 'light' | 'dark';
type Density = 'comfortable' | 'compact' | 'mobile';
type Step = 'install' | 'styles' | 'component' | 'direction' | 'theme';

interface State {
  ui: Lang;
  component: string;
  example: string;
  framework: Framework;
  lang: Lang;
  dir: Dir;
  mode: Mode;
  density: Density;
  file: 'main' | 'setup';
  step: Step | null;
}

const stored = (key: string) => {
  try {
    return localStorage.getItem(`hawiyah.${key}`);
  } catch {
    return null;
  }
};
const store = (key: string, value: string) => {
  try {
    localStorage.setItem(`hawiyah.${key}`, value);
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
};

const initialUi: Lang = stored('ui') === 'en' ? 'en' : 'ar';
const state: State = {
  ui: initialUi,
  component: 'button',
  example: '',
  framework: (FRAMEWORKS as readonly string[]).includes(stored('framework') ?? '') ? (stored('framework') as Framework) : 'react',
  lang: initialUi,
  dir: initialUi === 'ar' ? 'rtl' : 'ltr',
  mode: 'light',
  density: 'comfortable',
  file: 'main',
  step: null,
};

/** Edited sources, by component, example, framework and language. */
const edits = new Map<string, string>();
const editKey = () => `${state.component}/${state.example}/${state.framework}/${state.lang}`;

let catalog: Catalog;
let T: Texts = texts(state.ui);

/* ------------------------------------------------------------------ dom */

const $ = <E extends Element = HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector(selector) as E;
const guide = $('.guide');
const tail = $('#tail');
const bench = $('.bench');
const pickComponent = $<HTMLSelectElement>('#pick-component');
const pickExample = $<HTMLSelectElement>('#pick-example');
const docsLink = $<HTMLAnchorElement>('#docs-link');
const files = $('#files');
const status = $('#status');
const copyButton = $<HTMLButtonElement>('#copy');
const resetButton = $<HTMLButtonElement>('#reset');
const runError = $('#run-error');
const halo = $('#halo');
const frame = $<HTMLIFrameElement>('#preview');
const stageFrame = $('#stage-frame');
const desktop = window.matchMedia('(min-width: 64rem)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ------------------------------------------------------------------ text */

function translateStatic() {
  const root = document.documentElement;
  root.lang = state.ui;
  root.dir = state.ui === 'ar' ? 'rtl' : 'ltr';
  document.title = T.title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', T.description);
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) {
    const value = (T as unknown as Record<string, unknown>)[el.dataset.t!];
    if (typeof value === 'string') el.textContent = value;
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-t-aria]')) {
    const value = (T as unknown as Record<string, unknown>)[el.dataset.tAria!];
    if (typeof value !== 'string') continue;
    el.setAttribute('aria-label', value);
    // Icon-only buttons also show their name on hover.
    if (el.classList.contains('hw-icon-button')) el.title = value;
  }
  const switcher = $('#ui-lang');
  switcher.setAttribute('lang', state.ui === 'ar' ? 'en' : 'ar');
  switcher.setAttribute('aria-label', T.switchLangLabel);
  $('#ui-lang-text').textContent = T.switchLang;
  $('#version').textContent = T.version(catalog?.version ?? '0.3.0');
  $<HTMLAnchorElement>('#theme-chip').href = docHref('docs/guides/theming.md', state.ui);
  $('#theme-chip').setAttribute('aria-label', T.themeLabel);
  // Arrows point along the reading direction of the guide.
  $('#prev .hw-icon').setAttribute('data-icon', state.ui === 'ar' ? 'arrow-right-02' : 'arrow-left-02');
  $('#next .hw-icon').setAttribute('data-icon', state.ui === 'ar' ? 'arrow-left-02' : 'arrow-right-02');
}

/* ------------------------------------------------------------------ guide column */

const count = () => catalog.components.length;
const current = () => catalog.components.find((c) => c.id === state.component)!;
const componentName = (c: ComponentMeta) => (state.ui === 'ar' ? c.nameAr : c.name);
const external = (href: string, label: string, extra = '') =>
  `<a class="hw-link" href="${href}" target="_blank" rel="noopener"${extra}>${escapeHtml(label)}<span class="visually-hidden"> ${escapeHtml(T.external)}</span></a>`;

function frameworkRadios(name: string) {
  return FRAMEWORKS.map((f) => `<label lang="en"><input type="radio" name="${name}" value="${f}"${f === state.framework ? ' checked' : ''}>${FRAMEWORK_NAME[f]}</label>`).join('');
}

function stepBlock(index: number, id: Step, title: string, body: string) {
  return `<li class="step" data-step="${id}" id="step-${id}">
    <span class="step-mark" aria-hidden="true">${index}</span>
    <div class="step-body">
      <h2 class="step-title"><span class="visually-hidden">${escapeHtml(T.stepLabel(index))}: </span>${escapeHtml(title)}</h2>
      ${body}
    </div>
  </li>`;
}

function renderGuide() {
  const c = current();
  const setup = SETUP[state.framework];
  const guides = Object.entries(T.guides)
    .map(([id, label]) => `<li>${external(docHref(`docs/guides/${id}.md`, state.ui), label)}</li>`)
    .join('');
  guide.innerHTML = `
    <header class="intro">
      <h1 class="intro-title" id="guide-title">${escapeHtml(T.heading)}</h1>
      <p class="intro-lead">${escapeHtml(T.lead)}</p>
    </header>
    <ol class="steps">
      ${stepBlock(1, 'install', T.s1, `
        <p>${rich(T.s1Body)}</p>
        <fieldset class="hw-toggle-group step-frameworks" data-hw="toggle-group">
          <legend class="hw-label">${escapeHtml(T.s1Framework)}</legend>
          ${frameworkRadios('guide-framework')}
        </fieldset>
        <div class="command">
          <code class="command-text" dir="ltr" id="command-text">${escapeHtml(installCommand(state.framework, catalog.version))}</code>
          <button class="hw-button hw-icon-button" type="button" data-variant="ghost" data-size="sm" data-copy="command" aria-label="${escapeHtml(T.copyLabel(T.commandLabel))}"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button>
        </div>
        <p class="step-note" id="requires">${escapeHtml(T.s1Requires[state.framework])}</p>`)}
      ${stepBlock(2, 'styles', T.s2, `
        <p>${rich(T.s2Body)}</p>
        <figure class="snippet">
          <figcaption dir="ltr" id="setup-name">${escapeHtml(setup.name)}</figcaption>
          <pre dir="ltr"><code id="setup-code">${escapeHtml(setup.source.split('\n').filter((line) => line.includes('styles.css')).join('\n'))}</code></pre>
        </figure>
        <button class="hw-button" type="button" data-variant="outline" data-size="sm" data-show="styles"><span class="hw-icon" data-icon="source-code" aria-hidden="true"></span>${escapeHtml(T.showInEditor)}</button>`)}
      ${stepBlock(3, 'component', T.s3, `
        <p>${rich(T.s3Body(count()))}</p>
        <p class="step-current">${escapeHtml(T.s3Current)} <strong id="current-name">${escapeHtml(componentName(c))}</strong>${state.ui === 'ar' ? '،' : ','}
          <span id="current-docs">${external(docHref(`docs/components/${c.id}.md`, state.ui), T.s3Docs)}</span></p>
        <button class="hw-button" type="button" data-variant="outline" data-size="sm" data-show="component"><span class="hw-icon" data-icon="grid-view" aria-hidden="true"></span>${escapeHtml(T.showInEditor)}</button>`)}
      ${stepBlock(4, 'direction', T.s4, `
        <p>${rich(T.s4Body)}</p>
        <figure class="snippet">
          <pre dir="ltr"><code>&lt;section lang="ar" dir="rtl"&gt;…&lt;/section&gt;
&lt;section lang="en" dir="ltr"&gt;…&lt;/section&gt;</code></pre>
        </figure>
        <button class="hw-button" type="button" data-variant="primary" data-size="sm" data-action="flip"><span class="hw-icon" data-icon="arrow-data-transfer-vertical" aria-hidden="true"></span>${escapeHtml(T.s4Action)}</button>`)}
      ${stepBlock(5, 'theme', T.s5, `
        <p>${rich(T.s5Body)}</p>
        <figure class="snippet">
          <pre dir="ltr"><code>&lt;main data-hw-theme="dga"
      data-hw-mode="light"
      data-hw-density="comfortable"&gt;…&lt;/main&gt;</code></pre>
        </figure>
        <div class="step-actions">
          <button class="hw-button" type="button" data-variant="primary" data-size="sm" data-action="mode"><span class="hw-icon" data-icon="${state.mode === 'dark' ? 'sun-03' : 'moon-02'}" aria-hidden="true"></span><span class="mode-action-text">${escapeHtml(state.mode === 'dark' ? T.s5ActionLight : T.s5Action)}</span></button>
          ${external(docHref('docs/guides/theming.md', state.ui), T.s5Theming)}
        </div>`)}
    </ol>`;
  tail.innerHTML = `
    <section class="more" aria-labelledby="more-title">
      <h2 class="more-title" id="more-title"><span class="hw-icon" data-icon="github" aria-hidden="true"></span>${escapeHtml(T.docsHeading)}</h2>
      <p>${escapeHtml(T.docsBody)}</p>
      <ul class="more-links">
        ${guides}
        <li>${external(`${REPO}/tree/main/docs/components`, T.allComponents)}</li>
        <li>${external(`${BLOB}CHANGELOG.md`, T.changelog)}</li>
      </ul>
    </section>
    <footer class="foot">
      <p>${escapeHtml(T.compliance)}</p>
      <p>${escapeHtml(T.license(catalog.version))}</p>
    </footer>`;
  enhance(guide);
  enhance(tail);
  placeTail();
  markActiveStep(state.step);
}

/** Keeps the reading order the visual order: the tail closes the guide column, or follows the editor. */
function placeTail() {
  if (desktop.matches) guide.append(tail);
  else bench.after(tail);
}

/** Updates the parts of the guide that follow the editor, without rebuilding it. */
function syncGuide() {
  const c = current();
  const setup = SETUP[state.framework];
  const command = $('#command-text', guide);
  if (command) command.textContent = installCommand(state.framework, catalog.version);
  const requires = $('#requires', guide);
  if (requires) requires.textContent = T.s1Requires[state.framework];
  const setupName = $('#setup-name', guide);
  if (setupName) setupName.textContent = setup.name;
  const setupCode = $('#setup-code', guide);
  if (setupCode) setupCode.textContent = setup.source.split('\n').filter((line) => line.includes('styles.css')).join('\n');
  const name = $('#current-name', guide);
  if (name) name.textContent = componentName(c);
  const docs = $('#current-docs', guide);
  if (docs) docs.innerHTML = external(docHref(`docs/components/${c.id}.md`, state.ui), T.s3Docs);
  for (const input of guide.querySelectorAll<HTMLInputElement>('input[name="guide-framework"]')) input.checked = input.value === state.framework;
  const modeButton = $('[data-action="mode"]', guide);
  if (modeButton) {
    modeButton.querySelector('.hw-icon')?.setAttribute('data-icon', state.mode === 'dark' ? 'sun-03' : 'moon-02');
    $('.mode-action-text', modeButton).textContent = state.mode === 'dark' ? T.s5ActionLight : T.s5Action;
  }
}

/* ------------------------------------------------------------------ toolbar */

function radios(groupId: string, name: string, options: { value: string; label: string; lang?: string; aria?: string; icon?: string }[], selected: string) {
  const group = $(`#${groupId}`);
  for (const old of group.querySelectorAll('label')) old.remove();
  for (const option of options) {
    const label = document.createElement('label');
    if (option.lang) label.lang = option.lang;
    if (option.aria) label.title = option.aria;
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = option.value;
    input.checked = option.value === selected;
    if (option.aria) input.setAttribute('aria-label', option.aria);
    label.append(input);
    if (option.icon) {
      const icon = document.createElement('span');
      icon.className = 'hw-icon';
      icon.dataset.icon = option.icon;
      icon.setAttribute('aria-hidden', 'true');
      label.append(icon);
    }
    label.append(option.label);
    group.append(label);
  }
}

function renderToolbar() {
  radios('group-framework', 'framework', FRAMEWORKS.map((f) => ({ value: f, label: FRAMEWORK_NAME[f], lang: 'en' })), state.framework);
  radios('group-lang', 'lang', [
    { value: 'ar', label: T.langAr, lang: 'ar' },
    { value: 'en', label: T.langEn, lang: 'en' },
  ], state.lang);
  radios('group-dir', 'dir', [
    { value: 'rtl', label: T.rtl, lang: 'en', aria: T.rtlLabel },
    { value: 'ltr', label: T.ltr, lang: 'en', aria: T.ltrLabel },
  ], state.dir);
  radios('group-mode', 'mode', [
    { value: 'light', label: T.light, icon: 'sun-03' },
    { value: 'dark', label: T.dark, icon: 'moon-02' },
  ], state.mode);
  radios('group-density', 'density', [
    { value: 'comfortable', label: T.comfortable },
    { value: 'compact', label: T.compact },
    { value: 'mobile', label: T.mobile },
  ], state.density);
  renderComponentOptions();
  renderExampleOptions();
}

function renderComponentOptions() {
  const groups = new Map<string, ComponentMeta[]>();
  for (const c of catalog.components) {
    if (!groups.has(c.category)) groups.set(c.category, []);
    groups.get(c.category)!.push(c);
  }
  pickComponent.innerHTML = [...groups.entries()]
    .map(([category, list]) => `<optgroup label="${escapeHtml(catalog.categories[state.ui][category] ?? category)}">${list
      .slice()
      .sort((a, b) => componentName(a).localeCompare(componentName(b), state.ui))
      .map((c) => `<option value="${c.id}">${escapeHtml(state.ui === 'ar' ? `${c.nameAr} (${c.name})` : c.name)}</option>`)
      .join('')}</optgroup>`)
    .join('');
  pickComponent.value = state.component;
}

function renderExampleOptions() {
  pickExample.innerHTML = current().examples
    .map((e) => `<option value="${e.id}">${escapeHtml(e.title[state.ui])}</option>`)
    .join('');
  pickExample.value = state.example;
}

/** Components in the order of the list, for the previous and next buttons. */
function orderedIds() {
  return [...pickComponent.querySelectorAll('option')].map((o) => o.value);
}

function syncToolbar() {
  pickComponent.value = state.component;
  pickExample.value = state.example;
  const c = current();
  docsLink.href = docHref(`docs/components/${c.id}.md`, state.ui);
  docsLink.setAttribute('aria-label', T.docsLabel(componentName(c)));
  for (const [name, value] of [['framework', state.framework], ['lang', state.lang], ['dir', state.dir], ['mode', state.mode], ['density', state.density]] as const) {
    for (const input of bench.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)) input.checked = input.value === value;
  }
  const example = c.examples.find((e) => e.id === state.example);
  frame.title = T.previewTitle(componentName(c), example?.title[state.ui] ?? '');
}

/* ------------------------------------------------------------------ code pane */

const editor = createCodeEditor($('#code-host'), (source) => {
  if (state.file !== 'main') return;
  edits.set(editKey(), source);
  resetButton.hidden = false;
  scheduleRun();
});

function renderFiles() {
  const main = MAIN_FILE[state.framework];
  const setup = SETUP[state.framework];
  files.innerHTML = `
    <button type="button" role="tab" class="file-tab" id="file-main" data-file="main" aria-selected="${state.file === 'main'}" tabindex="${state.file === 'main' ? 0 : -1}" lang="en">${main.name}${edits.has(editKey()) ? `<span class="edited-dot" title="${escapeHtml(T.edited)}"><span class="visually-hidden"> (${escapeHtml(T.edited)})</span></span>` : ''}</button>
    <button type="button" role="tab" class="file-tab" id="file-setup" data-file="setup" aria-selected="${state.file === 'setup'}" tabindex="${state.file === 'setup' ? 0 : -1}" lang="en" title="${escapeHtml(T.setup)}">${setup.name}</button>`;
  $('#code-host').setAttribute('aria-labelledby', state.file === 'main' ? 'file-main' : 'file-setup');
}

async function showCode() {
  renderFiles();
  if (state.file === 'setup') {
    const setup = SETUP[state.framework];
    editor.show(setup.source, setup.language, true, `${setup.name}, ${T.setup}`);
    resetButton.hidden = true;
    return;
  }
  const data = await loadComponent(state.component);
  const file = data.examples[state.example]?.[state.lang]?.[state.framework];
  const main = MAIN_FILE[state.framework];
  const source = edits.get(editKey()) ?? file?.source ?? '';
  editor.show(source, main.language, false, main.name);
  resetButton.hidden = !edits.has(editKey());
}

function selectFile(file: 'main' | 'setup', focus = false) {
  if (state.file === file) return;
  state.file = file;
  void showCode().then(() => {
    if (focus) $<HTMLButtonElement>(`#file-${file}`).focus();
    placeHalo();
  });
}

/* ------------------------------------------------------------------ preview */

let lastRun = 0;
let runTimer: number | undefined;

function setStatus(kind: 'running' | 'ready' | 'error' | 'loading', text: string) {
  status.dataset.kind = kind;
  status.textContent = text;
}

function showError(message: string, line = 0) {
  $('#run-error-title').textContent = line ? `${T.failed} · ${T.line(line)}` : T.failed;
  $('#run-error-text').textContent = message;
  runError.hidden = false;
  setStatus('error', T.failedShort);
}

function clearError() {
  runError.hidden = true;
}

const env = (): PreviewEnv => ({
  lang: state.lang,
  dir: state.dir,
  mode: state.mode,
  density: state.density,
  theme: 'dga',
  width: current().examples.find((e) => e.id === state.example)?.width ?? null,
});

const preview = new PreviewBridge(frame, {
  ran(id, ms) {
    if (id !== lastRun) return;
    clearError();
    setStatus('ready', `${T.ready} · ${ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`}`);
  },
  error(id, message) {
    if (id !== lastRun) return;
    showError(message);
  },
});

whenCompilerLoads(() => setStatus('loading', T.compilerLoading));

async function run() {
  const ticket = ++runSequence;
  // A newer run makes any frame result still on its way stale.
  lastRun = 0;
  setStatus('running', T.running);
  let data: ComponentData;
  try {
    data = await loadComponent(state.component);
  } catch {
    showError(T.loadFailed);
    return;
  }
  if (ticket !== runSequence) return;
  const file = data.examples[state.example]?.[state.lang]?.[state.framework];
  if (!file) return;
  const edited = edits.get(editKey());
  let payload: { code?: string; css?: string; html?: string };
  try {
    if (state.framework === 'vanilla') payload = { html: edited ?? file.source };
    else if (edited === undefined && file.compiled) payload = { code: file.compiled, css: file.css };
    else payload = await compile(state.framework, edited ?? file.source);
  } catch (error) {
    if (ticket !== runSequence) return;
    if (error instanceof CompileFailure) showError(error.message, error.line);
    else showError(error instanceof Error ? error.message : String(error));
    return;
  }
  if (ticket !== runSequence) return;
  stageFrame.dataset.width = String(env().width ?? '');
  const id = await preview.run({ framework: state.framework, ...payload }, env());
  if (ticket === runSequence) lastRun = id;
}
let runSequence = 0;

function scheduleRun() {
  window.clearTimeout(runTimer);
  runTimer = window.setTimeout(() => void run(), 450);
}

/* ------------------------------------------------------------------ selection */

function writeHash() {
  const hash = `#component/${state.component}/${state.example}/${state.framework}`;
  if (window.location.hash !== hash) history.replaceState(null, '', hash);
}

function readHash() {
  const match = /^#component\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?(?:\/(vanilla|react|vue|angular))?/.exec(window.location.hash);
  if (!match) return false;
  const c = catalog.components.find((x) => x.id === match[1]);
  if (!c) return false;
  state.component = c.id;
  state.example = c.examples.some((e) => e.id === match[2]) ? match[2] : c.examples[0].id;
  if (match[3]) state.framework = match[3] as Framework;
  return true;
}

async function selectComponent(id: string, example?: string) {
  const c = catalog.components.find((x) => x.id === id);
  if (!c) return;
  state.component = id;
  state.example = example && c.examples.some((e) => e.id === example) ? example : c.examples[0].id;
  renderExampleOptions();
  syncToolbar();
  syncGuide();
  writeHash();
  state.file = 'main';
  await showCode();
  void run();
  prefetchNeighbours();
}

function prefetchNeighbours() {
  const ids = orderedIds();
  const at = ids.indexOf(state.component);
  for (const offset of [-1, 1]) {
    const id = ids[(at + offset + ids.length) % ids.length];
    if (id) void loadComponent(id).catch(() => {});
  }
}

function step(offset: number) {
  const ids = orderedIds();
  const at = ids.indexOf(state.component);
  void selectComponent(ids[(at + offset + ids.length) % ids.length]);
}

function setFramework(framework: Framework) {
  if (state.framework === framework) return;
  state.framework = framework;
  store('framework', framework);
  syncToolbar();
  syncGuide();
  writeHash();
  void showCode().then(() => placeHalo());
  void run();
}

function setLang(lang: Lang) {
  if (state.lang === lang) return;
  state.lang = lang;
  state.dir = lang === 'ar' ? 'rtl' : 'ltr';
  syncToolbar();
  void showCode();
  void run();
}

function setEnv(patch: Partial<Pick<State, 'dir' | 'mode' | 'density'>>) {
  Object.assign(state, patch);
  syncToolbar();
  syncGuide();
  void preview.env(env());
}

/* ------------------------------------------------------------------ steps and halo */

const STEP_TARGETS: Record<Step, string[]> = {
  install: ['[data-target="framework"]'],
  styles: ['[data-target="files"]'],
  component: ['[data-target="component"]', '[data-target="example"]'],
  direction: ['[data-target="lang"]', '[data-target="dir"]'],
  theme: ['[data-target="mode"]', '[data-target="density"]'],
};

function placeHalo() {
  $('#theme-chip').classList.toggle('is-hinted', state.step === 'theme');
  if (!state.step || !desktop.matches) {
    halo.classList.remove('is-on');
    return;
  }
  const targets = STEP_TARGETS[state.step].map((s) => bench.querySelector(s)).filter(Boolean) as HTMLElement[];
  if (targets.length === 0) return;
  const box = bench.getBoundingClientRect();
  const rects = targets.map((t) => t.getBoundingClientRect());
  const left = Math.min(...rects.map((r) => r.left)) - box.left - 6;
  const top = Math.min(...rects.map((r) => r.top)) - box.top - 6;
  const right = Math.max(...rects.map((r) => r.right)) - box.left + 6;
  const bottom = Math.max(...rects.map((r) => r.bottom)) - box.top + 6;
  const appearing = !halo.classList.contains('is-on');
  // A halo that appears takes its place first and then fades in; one that is on glides.
  if (appearing) halo.style.transition = 'none';
  halo.style.transform = `translate(${left}px, ${top}px)`;
  halo.style.width = `${right - left}px`;
  halo.style.height = `${bottom - top}px`;
  if (appearing) {
    void halo.offsetWidth;
    halo.style.transition = '';
  }
  halo.classList.add('is-on');
  if (haloStep !== state.step && !reduceMotion.matches) {
    halo.animate(
      [{ outlineOffset: '10px', outlineColor: ring(0) }, { outlineOffset: '2px', outlineColor: ring(35) }, { outlineOffset: '2px', outlineColor: ring(0) }],
      { duration: 900, delay: appearing ? 0 : 380, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
  }
  haloStep = state.step;
}
let haloStep: Step | null = null;

/** The brand green at a given strength, resolved from the theme for the halo's pulse. */
function ring(percent: number) {
  const primary = getComputedStyle(document.documentElement).getPropertyValue('--hw-color-primary').trim() || 'currentColor';
  return `color-mix(in srgb, ${primary} ${percent}%, transparent)`;
}

function markActiveStep(next: Step | null) {
  const steps = [...guide.querySelectorAll<HTMLElement>('.step')];
  const at = steps.findIndex((el) => el.dataset.step === next);
  steps.forEach((el, i) => el.classList.toggle('is-done', at > 0 && i < at));
  for (const el of steps) {
    const on = el.dataset.step === next;
    el.classList.toggle('is-active', on);
    if (on) el.setAttribute('aria-current', 'step');
    else el.removeAttribute('aria-current');
  }
}

function activateStep(next: Step | null) {
  if (state.step === next) return;
  const previous = state.step;
  state.step = next;
  markActiveStep(next);
  // Step 2 is about the entry file: show it while the step is in view, unless the reader is typing.
  if (!editor.focused()) {
    if (next === 'styles') selectFile('setup');
    else if (previous === 'styles') selectFile('main');
  }
  placeHalo();
}

/** The step being read is the last one whose top has passed this line of the reading view. */
const READING_LINE = 0.4;

function trackStep() {
  const steps = [...guide.querySelectorAll<HTMLElement>('.step')];
  if (steps.length === 0) return;
  const viewTop = desktop.matches ? guide.getBoundingClientRect().top : 0;
  const viewHeight = desktop.matches ? guide.clientHeight : window.innerHeight;
  const line = viewTop + viewHeight * READING_LINE;
  let active: HTMLElement | undefined;
  for (const el of steps) if (el.getBoundingClientRect().top <= line) active = el;
  // Above the line there is no step yet: the first one is next, once it is on screen.
  if (!active && steps[0].getBoundingClientRect().top < viewTop + viewHeight) active = steps[0];
  activateStep((active?.dataset.step as Step | undefined) ?? null);
}

function observeSteps() {
  trackStep();
}

/** On a narrow screen the editor is below the guide: bring it into view first. */
function toEditor(then: () => void) {
  if (desktop.matches) {
    then();
    return;
  }
  bench.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  window.setTimeout(then, reduceMotion.matches ? 0 : 450);
}

/* ------------------------------------------------------------------ copy */

async function copyText(text: string, done: (ok: boolean) => void) {
  try {
    await navigator.clipboard.writeText(text);
    done(true);
  } catch {
    done(false);
  }
}

function flashCopied(button: HTMLElement, textEl: HTMLElement | null, ok: boolean) {
  const icon = button.querySelector('.hw-icon');
  icon?.setAttribute('data-icon', ok ? 'tick-02' : 'alert-02');
  if (textEl) textEl.textContent = ok ? T.copied : T.copy;
  button.classList.add('is-confirmed');
  setStatus(ok ? 'ready' : 'error', ok ? T.copied : T.copyFailed);
  window.setTimeout(() => {
    icon?.setAttribute('data-icon', 'copy-01');
    if (textEl) textEl.textContent = T.copy;
    button.classList.remove('is-confirmed');
  }, 1600);
}

/* ------------------------------------------------------------------ events */

function wire() {
  pickComponent.addEventListener('change', () => void selectComponent(pickComponent.value));
  pickExample.addEventListener('change', () => void selectComponent(state.component, pickExample.value));
  $('#prev').addEventListener('click', () => step(-1));
  $('#next').addEventListener('click', () => step(1));

  bench.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.type !== 'radio') return;
    if (input.name === 'framework') setFramework(input.value as Framework);
    if (input.name === 'lang') setLang(input.value as Lang);
    if (input.name === 'dir') setEnv({ dir: input.value as Dir });
    if (input.name === 'mode') setEnv({ mode: input.value as Mode });
    if (input.name === 'density') setEnv({ density: input.value as Density });
  });

  guide.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.name === 'guide-framework') setFramework(input.value as Framework);
  });

  guide.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('button');
    if (!button) return;
    if (button.dataset.copy === 'command') {
      void copyText(installCommand(state.framework, catalog.version), (ok) => flashCopied(button, null, ok));
    }
    if (button.dataset.show === 'styles') toEditor(() => {
      activateStep('styles');
      selectFile('setup', true);
    });
    if (button.dataset.show === 'component') toEditor(() => {
      activateStep('component');
      pickComponent.focus();
    });
    if (button.dataset.action === 'flip') toEditor(() => {
      activateStep('direction');
      setEnv({ dir: state.dir === 'rtl' ? 'ltr' : 'rtl' });
    });
    if (button.dataset.action === 'mode') toEditor(() => {
      activateStep('theme');
      setEnv({ mode: state.mode === 'dark' ? 'light' : 'dark' });
    });
  });

  files.addEventListener('click', (event) => {
    const tab = (event.target as HTMLElement).closest<HTMLElement>('[data-file]');
    if (tab) selectFile(tab.dataset.file as 'main' | 'setup', true);
  });
  files.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    selectFile(state.file === 'main' ? 'setup' : 'main', true);
  });

  copyButton.addEventListener('click', () => {
    void copyText(editor.value(), (ok) => flashCopied(copyButton, $('#copy-text'), ok));
  });
  resetButton.addEventListener('click', () => {
    edits.delete(editKey());
    void showCode();
    void run();
  });

  $('#ui-lang').addEventListener('click', () => {
    state.ui = state.ui === 'ar' ? 'en' : 'ar';
    store('ui', state.ui);
    T = texts(state.ui);
    translateStatic();
    renderToolbar();
    syncToolbar();
    renderGuide();
    observeSteps();
    setLang(state.ui);
    void showCode();
    placeHalo();
  });

  guide.addEventListener('scroll', trackStep, { passive: true });
  window.addEventListener('scroll', trackStep, { passive: true });
  new ResizeObserver(() => placeHalo()).observe(bench);
  desktop.addEventListener('change', () => {
    placeTail();
    observeSteps();
    placeHalo();
  });
  window.addEventListener('hashchange', () => {
    if (readHash()) void selectComponent(state.component, state.example);
  });
}

/* ------------------------------------------------------------------ start */

async function start() {
  const [loaded] = await Promise.all([
    fetch(`${BASE}data/catalog.json`).then((r) => r.json() as Promise<Catalog>),
    loadVanilla(),
  ]);
  catalog = loaded;
  if (!readHash()) state.example = current().examples[0].id;
  translateStatic();
  enhance(document.getElementById('site-header')!);
  renderToolbar();
  enhance(bench);
  syncToolbar();
  renderGuide();
  wire();
  observeSteps();
  writeHash();
  await showCode();
  await run();
  prefetchNeighbours();
  document.documentElement.classList.add('is-ready');
}

void start();
