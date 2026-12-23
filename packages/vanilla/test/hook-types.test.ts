// @vitest-environment node
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import * as vanilla from '../src/index.js';
import { hookMarkup } from './fixtures/hook-markup.js';

const fixture = fileURLToPath(new URL('./fixtures/hook-types.ts', import.meta.url)), entry = fileURLToPath(new URL('../src/index.ts', import.meta.url));
const program = ts.createProgram([fixture, entry], { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], skipLibCheck: true, verbatimModuleSyntax: true, isolatedModules: true, noUncheckedIndexedAccess: true, types: [] });
const pascal = (name: string) => name.replace(/(?:^|-)(.)/gu, (_, letter: string) => letter.toUpperCase());

describe('types of the hooks', () => {
  it('[TYPED-EVENT-01] [TYPED-EVENT-02] [TYPED-EVENT-03] [GET-CONTROLLER-02] listeners, details, the events of the package and the map of the controllers have the types of the fixture', () => {
    const diagnostics = ts.getPreEmitDiagnostics(program).map(diagnostic => `${diagnostic.file?.fileName.split('/').pop() ?? ''}:${diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1 : 0} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
    expect(diagnostics).toEqual([]);
  });

  const checker = program.getTypeChecker(), source = program.getSourceFile(entry)!;
  const exported = new Map(checker.getExportsOfModule(checker.getSymbolAtLocation(source)!).map(symbol => [symbol.name, symbol]));
  const names = checker.getDeclaredTypeOfSymbol(exported.get('HwControllerMap')!).getProperties().map(property => property.name);

  it('[TYPED-EVENT-04] every factory has its hook, and every controller that reports has the type of its detail', () => {
    expect(names.map(name => `create${pascal(name)}`).sort()).toEqual(Object.keys(vanilla).filter(name => name.startsWith('create')).sort());
    const missing: string[] = [];
    for (const name of names) {
      const options = exported.get(`${pascal(name)}Options`);
      const reports = options && checker.getDeclaredTypeOfSymbol(checker.getAliasedSymbol(options)).getProperties().some(property => /^on[A-Z]/u.test(property.name));
      if (!!reports !== exported.has(`${pascal(name)}ChangeDetail`)) missing.push(`${pascal(name)}ChangeDetail`);
    }
    expect(missing).toEqual([]);
  });

  it('[HOOK-TABLE-01] the table of the hooks stands in the built entry as the guides read it, and the tests have markup for each', () => {
    const built = ts.transpileModule(source.text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: true } }).outputText;
    // The expressions of guide/scripts and site/scripts, which look for the names in dist/index.js.
    const table = /const factories = \{([\s\S]*?)\n\};/u.exec(built)?.[1] ?? '';
    expect([...table.matchAll(/(?:^|[\s,{])(?:'([a-z-]+)'|([a-z]+)):/gu)].map(match => match[1] ?? match[2])).toEqual(names);
    expect(Object.keys(hookMarkup).sort()).toEqual([...names].sort());
  });
}, 120_000);
