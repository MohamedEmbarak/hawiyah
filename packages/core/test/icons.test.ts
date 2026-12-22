import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../src/index.js';
import { checkIcon, isDirectionalIcon } from '../src/internal.js';

const styles = resolve(import.meta.dirname, '../../styles/src');
const css = ['icons.css', 'riyal.css'].map(name => readFileSync(resolve(styles, name), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
/** The file that the stylesheet draws for each name. */
const rules = new Map([...css.matchAll(/\.hw-icon\[data-icon=['"]([^'"]+)['"]\]\s*\{\s*--hw-icon-image:\s*url\(['"]\.\/([^'"]+)['"]\);\s*\}/g)].map(([, name, file]) => [name!, file!]));

/** What an editor offers inside the first empty quotes of `source`, and what the compiler reports about it. */
function editor(source: string) {
  const file = resolve(import.meta.dirname, 'icon-name.generated.ts').replaceAll('\\', '/');
  const options: ts.CompilerOptions = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], types: [], skipLibCheck: true };
  const service = ts.createLanguageService({
    getCompilationSettings: () => options, getScriptFileNames: () => [file], getScriptVersion: () => '1', getCurrentDirectory: () => import.meta.dirname, getDefaultLibFileName: ts.getDefaultLibFilePath,
    getScriptSnapshot: name => { const text = name === file ? source : ts.sys.readFile(name); return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text); },
    fileExists: name => name === file || ts.sys.fileExists(name), readFile: name => name === file ? source : ts.sys.readFile(name), directoryExists: ts.sys.directoryExists,
  });
  return {
    offered: (service.getCompletionsAtPosition(file, source.indexOf("''") + 1, undefined)?.entries ?? []).map(entry => entry.name).sort(),
    errors: service.getSemanticDiagnostics(file).map(diagnostic => ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')),
  };
}

it('[ICON-01] an editor offers the packaged names of IconName, each of which has a file and a rule, and an own name is accepted', () => {
  const { offered, errors } = editor(`import type { IconName } from '../src/index.js';
export const packaged: IconName = '', own: IconName = 'own-icon', text: string = packaged;
// @ts-expect-error an icon has a name
export const none: IconName = 7;
`);
  const files = readdirSync(resolve(styles, 'assets/icons')).filter(file => file.endsWith('.svg')).map(file => file.slice(0, -4));
  expect(files.length).toBeGreaterThan(60);
  expect(offered).toEqual([...files, 'saudi-riyal'].sort()); expect(errors).toEqual([]);
  expect([...rules.keys()].sort()).toEqual(offered);
  for (const [name, file] of rules) { expect(file).toMatch(new RegExp(`/${name}\\.svg$`)); expect(existsSync(resolve(styles, file)), file).toBe(true); }
}, 60_000);

it('[ICON-02] the icons that turn without being asked are the arrows that the record of the artwork names', () => {
  const { icons } = JSON.parse(readFileSync(resolve(styles, 'assets/icons/provenance.json'), 'utf8')) as { icons: { name: string; directionalOptIn: boolean }[] };
  const turning = [...rules.keys()].filter(name => isDirectionalIcon(name)).sort();
  expect(turning).toEqual(icons.filter(({ directionalOptIn }) => directionalOptIn).map(({ name }) => name).sort());
  expect(turning).toEqual(['arrow-left-01', 'arrow-left-02', 'arrow-right-01', 'arrow-right-02', 'arrow-up-right-01']);
  expect(isDirectionalIcon('arrow-left-01', false)).toBe(false); expect(isDirectionalIcon('own-arrow', true)).toBe(true); expect(isDirectionalIcon('own-arrow')).toBe(false);
});

describe('the development check of the artwork', () => {
  // The browser cases read real styles (tests/host/icon.spec.ts); here a page says which icons have artwork.
  const view = document.defaultView!, root = document.documentElement;
  let width: number, sheet: boolean, artwork: string[], later: (() => void)[], warn: ReturnType<typeof vi.spyOn>, read: ReturnType<typeof vi.spyOn>;
  const messages = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]));
  const wait = () => { for (const run of later.splice(0)) run(); };
  function icon(name: string) { const node = document.createElement('span'); node.setAttribute('data-icon', name); document.body.append(node); return node; }
  beforeEach(() => {
    width = 1024; sheet = true; artwork = ['home-01']; later = []; resetTextWarnings();
    Object.defineProperty(root, 'clientWidth', { configurable: true, get: () => width });
    read = vi.spyOn(view, 'getComputedStyle').mockImplementation(node => ({ getPropertyValue: (name: string) => name === '--hw-icon-image' ? artwork.includes(node.getAttribute('data-icon')!) ? ' url(icon.svg)' : '' : name === 'mask-repeat' ? sheet ? 'no-repeat' : 'repeat' : '' }) as unknown as CSSStyleDeclaration);
    vi.spyOn(view, 'setTimeout').mockImplementation(((run: () => void) => { later.push(run); return 0; }) as unknown as typeof view.setTimeout);
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => { Reflect.deleteProperty(root, 'clientWidth'); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllEnvs(); });

  it('[ICON-03] names an icon without artwork once, a moment later, and says nothing about one that is drawn', () => {
    checkIcon('Icon', icon('home-01')); expect(later).toEqual([]);
    checkIcon('Icon', icon('hom-01')); checkIcon('Icon', icon('hom-01')); expect(later).toHaveLength(1); expect(messages()).toEqual([]);
    wait(); checkIcon('FeaturedIcon', icon('hom-01')); wait();
    expect(messages()).toEqual(['Hawiyah: Icon has no artwork for "hom-01". Use a packaged name, which the type IconName lists, or set --hw-icon-image for this name in a CSS rule of the application.']);
    // The reset of the warnings applies to this one too.
    resetTextWarnings(); checkIcon('hw-icon', icon('hom-01')); wait(); expect(messages()[1]).toMatch(/^Hawiyah: hw-icon has no artwork for "hom-01"\./);
  });
  it('[ICON-03] says once that the page has no styles for icons, whatever their names', () => {
    sheet = false;
    for (const name of ['menu-01', 'search-01']) checkIcon('Icon', icon(name));
    wait(); expect(messages()).toEqual(['Hawiyah: Icon finds no styles for icons on this page, so none is drawn. Import @hawiyah/styles/styles.css once in the application.']);
  });
  it('[ICON-03] waits for the page and for a late stylesheet, and forgets an icon that is gone or has another name', () => {
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    checkIcon('Icon', icon('late-01')); expect(later).toEqual([]);
    state.mockReturnValue('complete'); view.dispatchEvent(new Event('load')); expect(later).toHaveLength(1);
    artwork.push('late-01'); wait(); expect(messages()).toEqual([]);
    const gone = icon('gone-01'), renamed = icon('renamed-01'); checkIcon('Icon', gone); checkIcon('Icon', renamed);
    gone.remove(); renamed.setAttribute('data-icon', 'home-01'); wait(); expect(messages()).toEqual([]);
    checkIcon('Icon', icon('gone-01')); wait(); expect(messages()).toHaveLength(1);
  });
  it('[ICON-03] reads no style in a production build, for an icon outside the page, or on a page that is not laid out, as in a unit test', () => {
    checkIcon('Icon', null); checkIcon('Icon', document.createElement('span'));
    width = 0; checkIcon('Icon', icon('unit-01')); width = 1024;
    vi.stubEnv('NODE_ENV', 'production'); checkIcon('Icon', icon('unit-02')); vi.unstubAllEnvs();
    expect(read).not.toHaveBeenCalled(); expect(later).toEqual([]);
    checkIcon('Icon', icon('unit-01')); expect(later).toHaveLength(1);
  });
});
