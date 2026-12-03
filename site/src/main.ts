import './styles/guide.css';
import type { ComboboxController, DialogController } from '@hawiyah/vanilla';
import { createCodeEditor } from './code-editor';
import { compile, CompileFailure, whenCompilerLoads } from './compile/client';
import {
  BLOB, docHref, escapeHtml, FRAMEWORK_NAME, FRAMEWORKS, REPO, rich, texts,
  type Framework, type Lang, type Texts,
} from './i18n';
import { PreviewBridge, type PreviewEnv } from './preview-bridge';
import { installCommand, mainFile, scriptOf, setupFile, type Script, type SetupFile } from './setup';

/* ------------------------------------------------------------------ data */

interface ExampleMeta { id: string; title: Record<Lang, string>; width?: number }
interface ComponentMeta { id: string; name: string; nameAr: string; category: string; doc?: string; examples: ExampleMeta[] }
interface Catalog { version: string; categories: Record<Lang, Record<string, string>>; components: ComponentMeta[] }
/** A main file in TypeScript; js is its JavaScript version where removing the types changes more than the Vue script tag. */
interface FileData { source: string; js?: string; compiled?: string; css?: string }
interface ComponentData {
  id: string;
  intro: Record<Lang, string | null>;
  notes: Record<string, Record<Lang, string | null>>;
  examples: Record<string, Record<Lang, Partial<Record<Framework, FileData>>>>;
}

const BASE = import.meta.env.BASE_URL;
/** The guide opens on a whole page: the service page template. */
const DEFAULT_COMPONENT = 'template-service';
const TEMPLATES = 'templates';

// The page's own hw- behavior comes from the same @hawiyah/vanilla module the
// preview frame runs (index.html preloads it), so it is downloaded once.
type Vanilla = typeof import('@hawiyah/vanilla');
let vanilla: Vanilla;
async function loadVanilla() {
  // An absolute URL: the dev server would otherwise treat a public file as source.
  const url = new URL(`${BASE}runtime/modules/hawiyah__vanilla.js`, window.location.href).href;
  vanilla = (await import(/* @vite-ignore */ url)) as Vanilla;
}
const enhance = (root: HTMLElement) => vanilla.enhance(root);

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
const STEPS: readonly Step[] = ['install', 'styles', 'component', 'direction', 'theme'];

interface State {
  ui: Lang;
  component: string;
  example: string;
  framework: Framework;
  /** The language the code is shown in; Angular always shows TypeScript. */
  script: Script;
  lang: Lang;
  dir: Dir;
  mode: Mode;
  density: Density;
  file: 'main' | 'setup';
  /** The step the reader opened, or none. */
  step: Step | null;
  /** The preview's share of the width of the editor, beside the code, in percent. */
  split: number;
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

const SPLIT = { min: 25, max: 80, step: 5, initial: 50 };
const clampSplit = (value: number) => Math.min(SPLIT.max, Math.max(SPLIT.min, value));
const naturalDir = (lang: Lang): Dir => (lang === 'ar' ? 'rtl' : 'ltr');

const initialUi: Lang = stored('ui') === 'en' ? 'en' : 'ar';
const state: State = {
  ui: initialUi,
  component: DEFAULT_COMPONENT,
  example: '',
  framework: (FRAMEWORKS as readonly string[]).includes(stored('framework') ?? '') ? (stored('framework') as Framework) : 'react',
  script: stored('script') === 'js' ? 'js' : 'ts',
  lang: initialUi,
  dir: naturalDir(initialUi),
  mode: 'light',
  density: 'comfortable',
  file: 'main',
  step: null,
  split: clampSplit(Number(stored('split-columns')) || SPLIT.initial),
};

/** The language the code is shown in now: Angular is TypeScript only. */
const codeScript = () => scriptOf(state.framework, state.script);

/** Edited sources, by component, example, framework, code language and language. */
const edits = new Map<string, string>();
const editKey = () => `${state.component}/${state.example}/${state.framework}/${codeScript()}/${state.lang}`;

let catalog: Catalog;
let T: Texts = texts(state.ui);

/* ------------------------------------------------------------------ dom */

const $ = <E extends Element = HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector(selector) as E;
const guideDialog = $<HTMLDialogElement>('#guide');
const guideBody = $('#guide-body');
const guideToggle = $<HTMLButtonElement>('#guide-toggle');
const tail = $('#tail');
const bench = $('.bench');
const benchView = $('#bench-view');
const splitter = $('#splitter');
const pickBox = $('#pick-combobox');
const pickInput = $<HTMLInputElement>('#pick-input');
const pickList = $('.pick-list', pickBox);
const pickExample = $<HTMLSelectElement>('#pick-example');
const docsLink = $<HTMLAnchorElement>('#docs-link');
const settingsToggle = $<HTMLButtonElement>('#settings-toggle');
/** Touch screens get the larger size of the small editor buttons. */
const coarse = window.matchMedia('(pointer: coarse)');
const envCode = $('#env-code');
const files = $('#files');
const status = $('#status');
const copyButton = $<HTMLButtonElement>('#copy');
const copyAllButton = $<HTMLButtonElement>('#copy-all');
const resetButton = $<HTMLButtonElement>('#reset');
const runError = $('#run-error');
const runErrorLine = $<HTMLButtonElement>('#run-error-line');
const rings = $('#rings');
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
  $('#theme-chip').title = T.themeLabel;
  pickInput.placeholder = T.pickPlaceholder;
  // Arrows point along the reading direction of the guide.
  $('#prev .hw-icon').setAttribute('data-icon', state.ui === 'ar' ? 'arrow-right-02' : 'arrow-left-02');
  $('#next .hw-icon').setAttribute('data-icon', state.ui === 'ar' ? 'arrow-left-02' : 'arrow-right-02');
  $('#guide-count').textContent = T.guideCount(STEPS.length);
  // The list icon follows the reading direction of the guide.
  $('.hw-icon', guideToggle).setAttribute('data-icon', state.ui === 'ar' ? 'right-to-left-list-bullet' : 'left-to-right-list-bullet');
}

/* ------------------------------------------------------------------ guide */

const count = () => catalog.components.filter((c) => c.category !== TEMPLATES).length;
const templateCount = () => catalog.components.filter((c) => c.category === TEMPLATES).length;
const current = () => catalog.components.find((c) => c.id === state.component)!;
const componentName = (c: ComponentMeta) => (state.ui === 'ar' ? c.nameAr : c.name);
const componentDoc = (c: ComponentMeta) => docHref(c.doc ?? `docs/components/${c.id}.md`, state.ui);
const external = (href: string, label: string, extra = '') =>
  `<a class="hw-link" href="${href}" target="_blank" rel="noopener"${extra}>${escapeHtml(label)}<span class="visually-hidden"> ${escapeHtml(T.external)}</span></a>`;
const stepTitle = (id: Step) => ({ install: T.s1, styles: T.s2, component: T.s3, direction: T.s4, theme: T.s5 })[id];

function frameworkRadios(name: string) {
  return FRAMEWORKS.map((f) => `<label lang="en"><input type="radio" name="${name}" value="${f}"${f === state.framework ? ' checked' : ''}>${FRAMEWORK_NAME[f]}</label>`).join('');
}

/** One step of the accordion: a heading with its button, and the body it opens. */
function stepBlock(id: Step, body: string) {
  const index = STEPS.indexOf(id) + 1;
  return `<li class="step" data-step="${id}">
    <h2 class="step-head">
      <button type="button" class="step-trigger" id="step-${id}" aria-expanded="false" aria-controls="step-${id}-body">
        <span class="step-mark" aria-hidden="true">${index}</span>
        <span class="step-title"><span class="visually-hidden">${escapeHtml(T.stepLabel(index))}: </span>${escapeHtml(stepTitle(id))}</span>
        <span class="hw-icon step-chevron" data-icon="arrow-down-01" aria-hidden="true"></span>
      </button>
    </h2>
    <div class="step-body" id="step-${id}-body" role="region" aria-labelledby="step-${id}" hidden>
      ${body}
    </div>
  </li>`;
}

const setupLines = () => setupFile(state.framework, state.script).source.split('\n').filter((line) => line.includes('styles.css')).join('\n');

function renderGuide() {
  const c = current();
  const setup = setupFile(state.framework, state.script);
  guideBody.innerHTML = `
    <p class="guide-lead">${escapeHtml(T.lead)}</p>
    <ol class="steps">
      ${stepBlock('install', `
        <p>${rich(T.s1Body)}</p>
        <fieldset class="hw-toggle-group step-frameworks" data-hw="toggle-group">
          <legend class="hw-label">${escapeHtml(T.s1Framework)}</legend>
          ${frameworkRadios('guide-framework')}
        </fieldset>
        <div class="command">
          <code class="command-text" dir="ltr" id="command-text">${escapeHtml(installCommand(state.framework, catalog.version))}</code>
          <button class="hw-button hw-icon-button" type="button" data-variant="ghost" data-size="sm" data-copy="command" aria-label="${escapeHtml(T.copyLabel(T.commandLabel))}" title="${escapeHtml(T.copyLabel(T.commandLabel))}"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button>
        </div>
        <p class="step-note" id="requires">${rich(T.s1Requires[state.framework])}</p>`)}
      ${stepBlock('styles', `
        <p>${rich(T.s2Body)}</p>
        <figure class="snippet">
          <figcaption dir="ltr" id="setup-name">${escapeHtml(setup.name)}</figcaption>
          <pre dir="ltr"><code id="setup-code">${escapeHtml(setupLines())}</code></pre>
        </figure>
        <button class="hw-button" type="button" data-variant="secondary" data-size="sm" data-show="styles"><span class="hw-icon" data-icon="source-code" aria-hidden="true"></span>${escapeHtml(T.showInEditor)}</button>`)}
      ${stepBlock('component', `
        <p>${rich(T.s3Body(count(), templateCount()))}</p>
        <p class="step-current">${escapeHtml(T.s3Current)} <strong id="current-name">${escapeHtml(componentName(c))}</strong>${state.ui === 'ar' ? '،' : ','}
          <span id="current-docs">${external(componentDoc(c), T.s3Docs)}</span></p>
        <button class="hw-button" type="button" data-variant="secondary" data-size="sm" data-show="component"><span class="hw-icon" data-icon="search-01" aria-hidden="true"></span>${escapeHtml(T.showInEditor)}</button>`)}
      ${stepBlock('direction', `
        <p>${rich(T.s4Body)}</p>
        <figure class="snippet">
          <pre dir="ltr"><code>&lt;section lang="ar" dir="rtl"&gt;…&lt;/section&gt;
&lt;section lang="en" dir="ltr"&gt;…&lt;/section&gt;</code></pre>
        </figure>
        <button class="hw-button" type="button" data-variant="secondary" data-size="sm" data-action="flip"><span class="hw-icon" data-icon="arrow-data-transfer-vertical" aria-hidden="true"></span>${escapeHtml(T.s4Action)}</button>`)}
      ${stepBlock('theme', `
        <p>${rich(T.s5Body)}</p>
        <div class="step-actions">
          <button class="hw-button" type="button" data-variant="secondary" data-size="sm" data-action="mode"><span class="hw-icon" data-icon="${state.mode === 'dark' ? 'sun-03' : 'moon-02'}" aria-hidden="true"></span><span class="mode-action-text">${escapeHtml(state.mode === 'dark' ? T.s5ActionLight : T.s5Action)}</span></button>
          ${external(docHref('docs/guides/theming.md', state.ui), T.s5Theming)}
        </div>`)}
    </ol>`;
  enhance(guideBody);
  syncSteps();
}

function renderTail() {
  const guides = Object.entries(T.guides)
    .map(([id, label]) => `<li>${external(docHref(`docs/guides/${id}.md`, state.ui), label)}</li>`)
    .join('');
  tail.innerHTML = `
    <section class="more" aria-labelledby="more-title">
      <h2 class="more-title" id="more-title"><span class="hw-icon" data-icon="github" aria-hidden="true"></span>${escapeHtml(T.docsHeading)}</h2>
      <p>${escapeHtml(T.docsBody)}</p>
      <ul class="more-links">
        ${guides}
        <li>${external(`${REPO}/tree/main/docs/components`, T.allComponents)}</li>
        <li>${external(`${REPO}/tree/main/docs/templates`, T.allTemplates)}</li>
        <li>${external(`${BLOB}CHANGELOG.md`, T.changelog)}</li>
      </ul>
    </section>
    <footer class="foot">
      <p>${escapeHtml(T.compliance)}</p>
      <p>${escapeHtml(T.license(catalog.version))}</p>
    </footer>`;
  enhance(tail);
}

/** Updates the parts of the guide that follow the editor, without rebuilding it. */
function syncGuideContent() {
  const c = current();
  const setup = setupFile(state.framework, state.script);
  const command = $('#command-text', guideBody);
  if (command) command.textContent = installCommand(state.framework, catalog.version);
  const requires = $('#requires', guideBody);
  if (requires) requires.innerHTML = rich(T.s1Requires[state.framework]);
  const setupName = $('#setup-name', guideBody);
  if (setupName) setupName.textContent = setup.name;
  const setupCode = $('#setup-code', guideBody);
  if (setupCode) setupCode.textContent = setupLines();
  const name = $('#current-name', guideBody);
  if (name) name.textContent = componentName(c);
  const docs = $('#current-docs', guideBody);
  if (docs) docs.innerHTML = external(componentDoc(c), T.s3Docs);
  for (const input of guideBody.querySelectorAll<HTMLInputElement>('input[name="guide-framework"]')) input.checked = input.value === state.framework;
  const modeButton = $('[data-action="mode"]', guideBody);
  if (modeButton) {
    modeButton.querySelector('.hw-icon')?.setAttribute('data-icon', state.mode === 'dark' ? 'sun-03' : 'moon-02');
    $('.mode-action-text', modeButton).textContent = state.mode === 'dark' ? T.s5ActionLight : T.s5Action;
  }
}

/** Opens the chosen step and closes the others. */
function syncSteps() {
  for (const el of guideBody.querySelectorAll<HTMLElement>('.step')) {
    const open = el.dataset.step === state.step;
    el.classList.toggle('is-open', open);
    $('.step-trigger', el).setAttribute('aria-expanded', String(open));
    $('.step-body', el).hidden = !open;
  }
}

let guide: DialogController;

/** The guide is a drawer over the editor: a click outside it, Escape or its close button closes it. */
function openGuide() {
  if (guide.open) return;
  if (!state.step) chooseStep('install');
  guide.show(guideToggle);
}

/** Closes the guide, then does what the step's button asked, in the editor the reader now sees. */
function closeGuide(then?: () => void) {
  guide.close();
  then?.();
}

function guideChanged(open: boolean) {
  guideToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    rings.replaceChildren();
    return;
  }
  store('guide', 'seen');
  revealRings();
  // The button the guide came from shows where it lives.
  if (!reduceMotion.matches) {
    guideToggle.classList.remove('is-pointed');
    void guideToggle.offsetWidth;
    guideToggle.classList.add('is-pointed');
  }
}

/** Choosing a step puts the editor in the state the step explains and rings the controls it names. */
function chooseStep(next: Step | null) {
  const previous = state.step;
  state.step = next;
  syncSteps();
  // Step 2 is about the entry file: opening it shows that file in the editor.
  if (!editor.focused()) {
    if (next === 'styles') selectFile('setup');
    else if (previous === 'styles' && state.file === 'setup') selectFile('main');
  }
}

/* ------------------------------------------------------------------ component picker */

let picker: ComboboxController | null = null;

function optionHtml(c: ComponentMeta) {
  const alt = state.ui === 'ar' && c.nameAr !== c.name ? c.name : '';
  // The English name stays in the option's text, so a search in either language finds it.
  return `<li class="hw-option pick-option" data-hw-value="${c.id}"><span class="pick-name">${escapeHtml(componentName(c))}</span>${
    alt ? `<span class="visually-hidden"> · </span><span class="pick-alt" lang="en" dir="ltr">${escapeHtml(alt)}</span>` : ''
  }</li>`;
}

function renderPicker() {
  picker?.destroy();
  const groups = new Map<string, ComponentMeta[]>();
  for (const c of catalog.components) {
    if (!groups.has(c.category)) groups.set(c.category, []);
    groups.get(c.category)!.push(c);
  }
  pickList.innerHTML = [...groups.entries()]
    .map(([category, list], index) => {
      // Templates keep their order; components sort by their name in the guide's language.
      const sorted = category === TEMPLATES ? list : list.slice().sort((a, b) => componentName(a).localeCompare(componentName(b), state.ui));
      return `<li class="pick-group" role="group" aria-labelledby="pick-group-${index}">
        <span class="pick-group-label" id="pick-group-${index}" aria-hidden="true">${escapeHtml(catalog.categories[state.ui][category] ?? category)}</span>
        <ul class="pick-group-list" role="none">${sorted.map(optionHtml).join('')}</ul>
      </li>`;
    })
    .join('') + `<li class="pick-empty" aria-hidden="true" hidden>${escapeHtml(T.noMatch)}</li>`;
  picker = vanilla.createCombobox(pickBox, {
    value: state.component,
    getResultsMessage: (n) => T.results(n),
    onValueChange(value) {
      if (value && value !== state.component) void selectComponent(value);
    },
    onOpenChange(open) {
      syncPickerGroups();
      // Closed without a choice: show the current component again.
      if (!open && picker && !picker.value) queueMicrotask(() => picker?.select(state.component));
    },
    onQueryChange: () => syncPickerGroups(),
  });
}

/** A group heading shows while one of its options does; the empty note shows when none does. */
function syncPickerGroups() {
  let any = false;
  for (const group of pickList.querySelectorAll<HTMLElement>('.pick-group')) {
    const visible = group.querySelector('.hw-option:not([hidden])') !== null;
    group.hidden = !visible;
    any ||= visible;
  }
  $('.pick-empty', pickList).hidden = any;
}

/** Components in the order of the list, for the previous and next buttons. */
function orderedIds() {
  return [...pickList.querySelectorAll<HTMLElement>('[data-hw-value]')].map((o) => o.dataset.hwValue!);
}

/* ------------------------------------------------------------------ toolbar */

function radios(groupId: string, name: string, options: { value: string; label: string; lang?: string; aria?: string; title?: string; icon?: string }[], selected: string) {
  const group = $(`#${groupId}`);
  for (const old of group.querySelectorAll('label')) old.remove();
  for (const option of options) {
    const label = document.createElement('label');
    if (option.lang) label.lang = option.lang;
    if (option.title ?? option.aria) label.title = (option.title ?? option.aria)!;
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

/** TS and JS (TSX and JSX for React); Angular offers TypeScript only, and says so. */
function renderScriptGroup() {
  const jsx = state.framework === 'react';
  radios('group-script', 'script', [
    { value: 'ts', label: jsx ? 'TSX' : 'TS', lang: 'en', aria: 'TypeScript' },
    { value: 'js', label: jsx ? 'JSX' : 'JS', lang: 'en', aria: 'JavaScript' },
  ], codeScript());
  const tsOnly = state.framework === 'angular';
  const js = $<HTMLInputElement>('#group-script input[value="js"]');
  js.disabled = tsOnly;
  js.closest('label')!.title = tsOnly ? T.tsOnly : 'JavaScript';
  $('#group-script legend').textContent = tsOnly ? `${T.script}: ${T.tsOnly}` : T.script;
}

function renderToolbar() {
  radios('group-framework', 'framework', FRAMEWORKS.map((f) => ({ value: f, label: FRAMEWORK_NAME[f], lang: 'en' })), state.framework);
  renderScriptGroup();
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
    { value: 'mobile', label: T.mobile, title: T.mobileTitle },
  ], state.density);
  renderPicker();
  renderExampleOptions();
}

function renderExampleOptions() {
  pickExample.innerHTML = current().examples
    .map((e) => `<option value="${e.id}">${escapeHtml(e.title[state.ui])}</option>`)
    .join('');
  pickExample.value = state.example;
  // A single example needs no choice.
  pickExample.disabled = current().examples.length < 2;
}

function syncToolbar() {
  if (picker && picker.value !== state.component) picker.select(state.component);
  pickExample.value = state.example;
  const c = current();
  docsLink.href = componentDoc(c);
  docsLink.setAttribute('aria-label', T.docsLabel(componentName(c)));
  docsLink.title = T.docsLabel(componentName(c));
  for (const [name, value] of [['framework', state.framework], ['script', codeScript()], ['lang', state.lang], ['dir', state.dir], ['mode', state.mode], ['density', state.density]] as const) {
    for (const input of bench.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)) input.checked = input.value === value;
  }
  const example = c.examples.find((e) => e.id === state.example);
  frame.title = T.previewTitle(componentName(c), example?.title[state.ui] ?? '');
  renderEnvLine();
  renderSettingsSummary();
}

/** On a phone the preview settings fold behind one row; the row says what is set. */
function renderSettingsSummary() {
  const density = { comfortable: T.comfortable, compact: T.compact, mobile: T.mobile }[state.density];
  $('#settings-summary').textContent = [state.lang === 'ar' ? T.langAr : T.langEn, state.dir === 'rtl' ? T.rtl : T.ltr, state.mode === 'dark' ? T.dark : T.light, density].join(' · ');
}

function sizeForTouch() {
  for (const id of ['reset', 'copy', 'copy-all', 'copy-env']) $(`#${id}`).dataset.size = coarse.matches ? 'md' : 'sm';
}

/* ------------------------------------------------------------------ container line */

const envAttributes = () => [
  ['lang', state.lang], ['dir', state.dir], ['data-hw-theme', 'dga'], ['data-hw-mode', state.mode], ['data-hw-density', state.density],
] as const;
const envText = () => `<html ${envAttributes().map(([name, value]) => `${name}="${value}"`).join(' ')}>`;
let envShown = new Map<string, string>();

/** The attributes the preview's root element carries right now, written as code; a value that changes flashes. */
function renderEnvLine() {
  const attributes = envAttributes();
  envCode.innerHTML = `<span class="tk-punct">&lt;</span><span class="tk-tag">html</span>${attributes
    .map(([name, value]) => {
      const changed = envShown.size > 0 && envShown.get(name) !== value;
      return ` <span class="tk-attr">${name}</span><span class="tk-punct">=</span><span class="tk-string${changed ? ' is-changed' : ''}">"${value}"</span>`;
    })
    .join('')}<span class="tk-punct">&gt;</span>`;
  envShown = new Map(attributes);
}

/* ------------------------------------------------------------------ splitter */

function applySplit() {
  benchView.style.setProperty('--split-preview', `${state.split}fr`);
  benchView.style.setProperty('--split-code', `${100 - state.split}fr`);
  splitter.setAttribute('aria-valuenow', String(Math.round(state.split)));
  splitter.setAttribute('aria-valuetext', `${Math.round(state.split)}%`);
}

function setSplit(value: number, remember = true) {
  state.split = clampSplit(value);
  applySplit();
  if (remember) store('split-columns', String(Math.round(state.split)));
}

function wireSplitter() {
  let dragging = false;
  const rtl = () => document.documentElement.dir === 'rtl';
  splitter.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    dragging = true;
    splitter.setPointerCapture(event.pointerId);
    benchView.classList.add('is-resizing');
    event.preventDefault();
  });
  splitter.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const box = benchView.getBoundingClientRect();
    // The code is on the start side and the preview on the end side.
    const share = (rtl() ? event.clientX - box.left : box.right - event.clientX) / box.width;
    setSplit(share * 100, false);
  });
  const stop = () => {
    if (!dragging) return;
    dragging = false;
    benchView.classList.remove('is-resizing');
    store('split-columns', String(Math.round(state.split)));
  };
  splitter.addEventListener('pointerup', stop);
  splitter.addEventListener('pointercancel', stop);
  splitter.addEventListener('dblclick', () => setSplit(SPLIT.initial));
  splitter.addEventListener('keydown', (event) => {
    // Arrow keys move the splitter the way they point: toward the code, the preview grows.
    const toStart = rtl() ? 'ArrowRight' : 'ArrowLeft';
    const toEnd = rtl() ? 'ArrowLeft' : 'ArrowRight';
    const moves: Record<string, number> = {
      [toStart]: state.split + SPLIT.step,
      [toEnd]: state.split - SPLIT.step,
      Home: SPLIT.min,
      End: SPLIT.max,
      Enter: SPLIT.initial,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setSplit(moves[event.key]);
  });
}

/* ------------------------------------------------------------------ code pane */

const editor = createCodeEditor($('#code-host'), (source) => {
  if (state.file !== 'main') return;
  edits.set(editKey(), source);
  resetButton.hidden = false;
  scheduleRun();
});

const fileName = () => (state.file === 'main' ? mainFile(state.framework, state.script).name : setupFile(state.framework, state.script).name);

function renderFiles() {
  const main = mainFile(state.framework, state.script);
  const setup = setupFile(state.framework, state.script);
  files.innerHTML = `
    <button type="button" role="tab" class="file-tab" id="file-main" data-file="main" aria-selected="${state.file === 'main'}" tabindex="${state.file === 'main' ? 0 : -1}" lang="en">${main.name}${edits.has(editKey()) ? `<span class="edited-dot" title="${escapeHtml(T.edited)}"><span class="visually-hidden"> (${escapeHtml(T.edited)})</span></span>` : ''}</button>
    <button type="button" role="tab" class="file-tab" id="file-setup" data-file="setup" aria-selected="${state.file === 'setup'}" tabindex="${state.file === 'setup' ? 0 : -1}" lang="en" title="${escapeHtml(T.setup)}">${setup.name}</button>`;
  $('#code-host').setAttribute('aria-labelledby', state.file === 'main' ? 'file-main' : 'file-setup');
  const name = fileName();
  const copyText = $('#copy-text');
  copyText.replaceChildren(`${T.copy} `, Object.assign(document.createElement('bdi'), { textContent: name, className: 'copy-file' }));
  copyButton.setAttribute('aria-label', T.copyLabel(name));
  copyButton.title = T.copyLabel(name);
}

/** The example's own main file in the code language shown: in JavaScript, the same file without its types. */
function ownSource(file: FileData | undefined) {
  if (!file) return '';
  if (codeScript() === 'ts' || state.framework === 'vanilla') return file.source;
  return file.js ?? (state.framework === 'vue' ? file.source.replace('<script setup lang="ts">', '<script setup>') : file.source);
}

/** The source of the main file as it runs now: edited, or the example's own. */
async function mainSource() {
  const data = await loadComponent(state.component);
  return edits.get(editKey()) ?? ownSource(data.examples[state.example]?.[state.lang]?.[state.framework]);
}

async function showCode() {
  renderFiles();
  if (state.file === 'setup') {
    const setup = setupFile(state.framework, state.script);
    editor.show(setup.source, setup.language, true, `${setup.name}, ${T.setup}`);
    resetButton.hidden = true;
    return;
  }
  const main = mainFile(state.framework, state.script);
  editor.show(await mainSource(), main.language, false, main.name);
  resetButton.hidden = !edits.has(editKey());
  if (errorLine) editor.markError(errorLine);
}

function selectFile(file: 'main' | 'setup', focus = false) {
  if (state.file === file) return;
  state.file = file;
  void showCode().then(() => {
    if (focus) $<HTMLButtonElement>(`#file-${file}`).focus();
    placeRings();
  });
}

/* ------------------------------------------------------------------ status */

type StatusKind = 'running' | 'ready' | 'error' | 'loading';
let baseStatus: { kind: StatusKind; text: string; title: string } = { kind: 'loading', text: '', title: '' };
let statusTimer: number | undefined;

function paintStatus(kind: StatusKind, text: string, title: string) {
  status.dataset.kind = kind;
  status.textContent = text;
  status.title = title;
}

/** The lasting state of the editor: running, ready, error. */
function setStatus(kind: StatusKind, text: string, title = '') {
  baseStatus = { kind, text, title };
  window.clearTimeout(statusTimer);
  paintStatus(kind, text, title);
}

/** A passing message (copied, copy failed) that gives way to the lasting state. */
function flashStatus(kind: StatusKind, text: string) {
  window.clearTimeout(statusTimer);
  paintStatus(kind, text, '');
  statusTimer = window.setTimeout(() => paintStatus(baseStatus.kind, baseStatus.text, baseStatus.title), 2600);
}

/* ------------------------------------------------------------------ preview */

let lastRun = 0;
let runTimer: number | undefined;
/** The line of the current compile error in the main file, or 0. */
let errorLine = 0;

/**
 * A link or form in the example that the runner did not follow: a short note at
 * the corner of the preview, where the reader clicked, with the address it named.
 */
const frameNote = $('#frame-note');
let frameNoteTimer: number | undefined;

function noteLink(href: string) {
  const address = document.createElement('bdi');
  address.dir = 'ltr';
  address.textContent = href;
  frameNote.replaceChildren(T.linkInert, ...(href ? [' · ', address] : []));
  frameNote.dataset.shown = '';
  window.clearTimeout(frameNoteTimer);
  frameNoteTimer = window.setTimeout(() => delete frameNote.dataset.shown, 3500);
}

function showError(message: string, line = 0, source: 'compiler' | 'preview' = 'compiler') {
  errorLine = line;
  $('#run-error-title').textContent = line ? `${T.failed} · ${T.line(line)}` : T.failed;
  $('.run-error-lead').textContent = source === 'compiler' ? T.compilerSaid : T.runtimeSaid;
  $('#run-error-text').textContent = message;
  runErrorLine.hidden = !line;
  if (line) $('#run-error-line-text').textContent = T.goToLine(line);
  if (line && state.file === 'main') editor.markError(line);
  runError.hidden = false;
  setStatus('error', T.failedShort);
}

function clearError() {
  errorLine = 0;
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
    setStatus('ready', T.ready, T.timing(ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`));
  },
  error(id, message) {
    if (id !== lastRun) return;
    showError(message, 0, 'preview');
  },
  navigation(href) {
    noteLink(href);
  },
});

whenCompilerLoads(() => setStatus('loading', T.compilerLoading));

let runSequence = 0;

async function run() {
  const ticket = ++runSequence;
  // A newer run makes any frame result still on its way stale.
  lastRun = 0;
  setStatus('running', T.running);
  let data: ComponentData;
  try {
    data = await loadComponent(state.component);
  } catch {
    showError(T.loadFailed, 0, 'preview');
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
    // Unedited, both code languages run the same precompiled module: removing the types changes nothing at run time.
    else payload = await compile(state.framework, edited ?? ownSource(file), codeScript());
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

function scheduleRun() {
  window.clearTimeout(runTimer);
  runTimer = window.setTimeout(() => void run(), 450);
}

/* ------------------------------------------------------------------ selection */

function writeHash() {
  const hash = `#component/${state.component}/${state.example}/${state.framework}${codeScript() === 'js' ? '/js' : ''}`;
  if (window.location.hash !== hash) history.replaceState(null, '', hash);
}

function readHash() {
  const match = /^#component\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?(?:\/(vanilla|react|vue|angular))?(?:\/(js))?/.exec(window.location.hash);
  if (!match) return false;
  const c = catalog.components.find((x) => x.id === match[1]);
  if (!c) return false;
  state.component = c.id;
  state.example = c.examples.some((e) => e.id === match[2]) ? match[2] : c.examples[0].id;
  // A link that names the framework also says the code language: JavaScript when it ends in /js.
  if (match[3]) {
    state.framework = match[3] as Framework;
    state.script = match[4] ? 'js' : 'ts';
  }
  return true;
}

async function selectComponent(id: string, example?: string) {
  const c = catalog.components.find((x) => x.id === id);
  if (!c) return;
  const changed = state.component !== id;
  state.component = id;
  state.example = example && c.examples.some((e) => e.id === example) ? example : c.examples[0].id;
  // A new component starts in the natural direction of its language.
  if (changed) state.dir = naturalDir(state.lang);
  clearError();
  renderExampleOptions();
  syncToolbar();
  syncGuideContent();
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

function stepComponent(offset: number) {
  const ids = orderedIds();
  const at = ids.indexOf(state.component);
  void selectComponent(ids[(at + offset + ids.length) % ids.length]);
}

function setFramework(framework: Framework) {
  if (state.framework === framework) return;
  state.framework = framework;
  store('framework', framework);
  renderScriptGroup();
  clearError();
  syncToolbar();
  syncGuideContent();
  writeHash();
  void showCode().then(() => placeRings());
  void run();
}

function setScript(script: Script) {
  if (codeScript() === script) return;
  const editedBefore = edits.has(editKey());
  state.script = script;
  store('script', script);
  clearError();
  syncToolbar();
  syncGuideContent();
  writeHash();
  void showCode().then(() => placeRings());
  // Unedited code runs the same in both languages; an edit in either one has to run again.
  if (editedBefore || edits.has(editKey())) void run();
}

function setLang(lang: Lang) {
  if (state.lang === lang) return;
  state.lang = lang;
  state.dir = naturalDir(lang);
  clearError();
  syncToolbar();
  void showCode();
  void run();
}

function setEnv(patch: Partial<Pick<State, 'dir' | 'mode' | 'density'>>) {
  Object.assign(state, patch);
  syncToolbar();
  syncGuideContent();
  void preview.env(env());
}

/* ------------------------------------------------------------------ rings */

const STEP_TARGETS: Record<Step, string[]> = {
  install: ['[data-target="framework"]', '[data-target="script"]'],
  styles: ['[data-target="files"]'],
  component: ['[data-target="component"]', '[data-target="example"]'],
  direction: ['[data-target="lang"]', '[data-target="dir"]', '[data-target="env"]'],
  // The theme hint sits on the container line: its ring covers both.
  theme: ['[data-target="mode"]', '[data-target="density"]', '[data-target="env"]'],
};
let ringStep: Step | null = null;
let ringsShown = false;
let ringTimer: number | undefined;

/** When the guide closes on a step, rings point at the controls it explains for a few seconds. */
function revealRings() {
  window.clearTimeout(ringTimer);
  rings.classList.remove('is-leaving');
  ringsShown = state.step !== null && desktop.matches;
  placeRings();
  if (!ringsShown) return;
  ringTimer = window.setTimeout(() => {
    rings.classList.add('is-leaving');
    ringTimer = window.setTimeout(() => {
      ringsShown = false;
      rings.classList.remove('is-leaving');
      placeRings();
    }, 400);
  }, 4200);
}

/** One ring around each control the chosen step explains. */
function placeRings() {
  const step = ringsShown && state.step && desktop.matches && !guide?.open ? state.step : null;
  if (!step) {
    rings.replaceChildren();
    ringStep = null;
    return;
  }
  const targets = STEP_TARGETS[step]
    .map((selector) => bench.querySelector<HTMLElement>(selector))
    .filter((el): el is HTMLElement => el !== null && el.getClientRects().length > 0);
  const fresh = ringStep !== step;
  if (fresh) rings.replaceChildren();
  const box = bench.getBoundingClientRect();
  targets.forEach((target, index) => {
    let ring = rings.children[index] as HTMLElement | undefined;
    if (!ring) {
      ring = document.createElement('div');
      ring.className = 'ring';
      ring.style.animationDelay = `${index * 70}ms`;
      rings.append(ring);
    }
    const rect = target.getBoundingClientRect();
    // translate, not transform: the ring's entrance animates transform (its scale).
    ring.style.translate = `${rect.left - box.left - 4}px ${rect.top - box.top - 4}px`;
    ring.style.width = `${rect.width + 8}px`;
    ring.style.height = `${rect.height + 8}px`;
  });
  while (rings.children.length > targets.length) rings.lastElementChild!.remove();
  ringStep = step;
}

/* ------------------------------------------------------------------ copy */

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function confirmButton(button: HTMLElement, ok: boolean) {
  const icon = button.querySelector('.hw-icon');
  const original = icon?.getAttribute('data-icon') ?? 'copy-01';
  icon?.setAttribute('data-icon', ok ? 'tick-02' : 'alert-02');
  button.classList.add('is-confirmed');
  window.setTimeout(() => {
    icon?.setAttribute('data-icon', original);
    button.classList.remove('is-confirmed');
  }, 1600);
}

/** A file as one block of the copy-all text, headed by its name in that file's comment syntax. */
function headed(name: string, language: SetupFile['language'], source: string) {
  const head = language === 'html' || language === 'vue' ? `<!-- ${name} -->` : language === 'css' ? `/* ${name} */` : `// ${name}`;
  return `${head}\n${source.replace(/\s+$/, '')}\n`;
}

async function copyFile() {
  const ok = await copyText(editor.value());
  confirmButton(copyButton, ok);
  const broken = !runError.hidden && state.file === 'main';
  flashStatus(ok ? (broken ? 'error' : 'ready') : 'error', ok ? (broken ? T.copiedWithError : T.copiedFile(fileName())) : T.copyFailed);
}

async function copyAll() {
  const main = mainFile(state.framework, state.script);
  const setup = setupFile(state.framework, state.script);
  const text = [headed(main.name, main.language, await mainSource()), headed(setup.name, setup.language, setup.source)].join('\n');
  const ok = await copyText(text);
  confirmButton(copyAllButton, ok);
  const broken = !runError.hidden;
  flashStatus(ok ? (broken ? 'error' : 'ready') : 'error', ok ? (broken ? T.copiedWithError : T.copiedAll(2)) : T.copyFailed);
}

/* ------------------------------------------------------------------ events */

function isTyping(target: EventTarget | null) {
  return target instanceof Element && target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], .cm-editor') !== null;
}

function wire() {
  pickExample.addEventListener('change', () => void selectComponent(state.component, pickExample.value));
  $('#prev').addEventListener('click', () => stepComponent(-1));
  $('#next').addEventListener('click', () => stepComponent(1));
  // Focus selects the name, so typing starts a new search.
  pickInput.addEventListener('focus', () => pickInput.select());

  // "/" from anywhere outside a field goes to the component search.
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || isTyping(event.target)) return;
    event.preventDefault();
    pickInput.focus();
  });

  bench.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.type !== 'radio') return;
    if (input.name === 'framework') setFramework(input.value as Framework);
    if (input.name === 'script') setScript(input.value as Script);
    if (input.name === 'lang') setLang(input.value as Lang);
    if (input.name === 'dir') setEnv({ dir: input.value as Dir });
    if (input.name === 'mode') setEnv({ mode: input.value as Mode });
    if (input.name === 'density') setEnv({ density: input.value as Density });
  });

  guideBody.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.name === 'guide-framework') setFramework(input.value as Framework);
  });

  guideBody.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('button');
    if (!button) return;
    if (button.classList.contains('step-trigger')) {
      const id = button.closest<HTMLElement>('.step')!.dataset.step as Step;
      chooseStep(state.step === id ? null : id);
    }
    if (button.dataset.copy === 'command') {
      void copyText(installCommand(state.framework, catalog.version)).then((ok) => confirmButton(button, ok));
    }
    if (button.dataset.show === 'styles') closeGuide(() => selectFile('setup', true));
    if (button.dataset.show === 'component') closeGuide(() => pickInput.focus());
    if (button.dataset.action === 'flip') closeGuide(() => setEnv({ dir: state.dir === 'rtl' ? 'ltr' : 'rtl' }));
    if (button.dataset.action === 'mode') closeGuide(() => setEnv({ mode: state.mode === 'dark' ? 'light' : 'dark' }));
  });

  guideToggle.addEventListener('click', () => openGuide());
  settingsToggle.addEventListener('click', () => {
    settingsToggle.setAttribute('aria-expanded', String(settingsToggle.getAttribute('aria-expanded') !== 'true'));
  });
  coarse.addEventListener('change', sizeForTouch);
  sizeForTouch();
  guideToggle.addEventListener('animationend', () => guideToggle.classList.remove('is-pointed'));
  // The header's "Get started" link opens the guide.
  document.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest?.('a[href="#start"]');
    if (!link) return;
    event.preventDefault();
    openGuide();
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

  copyButton.addEventListener('click', () => void copyFile());
  copyAllButton.addEventListener('click', () => void copyAll());
  $('#copy-env').addEventListener('click', (event) => {
    const button = event.currentTarget as HTMLElement;
    void copyText(`${envText()}\n</html>\n`).then((ok) => confirmButton(button, ok));
  });
  resetButton.addEventListener('click', () => {
    edits.delete(editKey());
    clearError();
    void showCode().then(() => editor.focus());
    void run();
  });
  runErrorLine.addEventListener('click', () => {
    const line = errorLine;
    if (!line) return;
    const go = () => editor.goToLine(line);
    if (state.file === 'main') go();
    else {
      state.file = 'main';
      void showCode().then(go);
    }
  });

  $('#ui-lang').addEventListener('click', () => {
    state.ui = state.ui === 'ar' ? 'en' : 'ar';
    store('ui', state.ui);
    T = texts(state.ui);
    translateStatic();
    renderToolbar();
    renderGuide();
    renderTail();
    setLang(state.ui);
    syncToolbar();
    void showCode();
    placeRings();
  });

  wireSplitter();
  new ResizeObserver(() => placeRings()).observe(bench);
  // The editor takes the height the header leaves; the header's height changes with its content.
  const header = $('#site-header');
  new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`)).observe(header);
  desktop.addEventListener('change', () => placeRings());
  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#start') openGuide();
    else if (readHash()) void selectComponent(state.component, state.example);
  });
}

/* ------------------------------------------------------------------ start */

async function start() {
  const [loaded] = await Promise.all([
    fetch(`${BASE}data/catalog.json`).then((r) => r.json() as Promise<Catalog>),
    loadVanilla(),
  ]);
  catalog = loaded;
  if (!catalog.components.some((c) => c.id === state.component)) state.component = catalog.components[0].id;
  // A first visit, or the header's "Get started" address, opens on the guide;
  // a link to a component opens on that component.
  const asksForGuide = window.location.hash === '#start';
  const linked = readHash();
  if (!linked) state.example = current().examples[0].id;
  translateStatic();
  enhance(document.getElementById('site-header')!);
  renderToolbar();
  enhance(bench);
  syncToolbar();
  renderGuide();
  renderTail();
  applySplit();
  guide = vanilla.createDrawer(guideDialog, { onOpenChange: guideChanged });
  wire();
  writeHash();
  await showCode();
  await run();
  prefetchNeighbours();
  document.documentElement.classList.add('is-ready');
  if (asksForGuide || (!linked && !stored('guide'))) openGuide();
}

void start();
