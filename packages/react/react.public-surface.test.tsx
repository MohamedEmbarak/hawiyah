// @vitest-environment node
// What an application gets from the package: the types of its entry, and modules that a React server build accepts.
// tests/public-surface.test.ts holds the names of the components.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';

it('[SURFACE-07] every built module with a component or a hook is a client module, and the entry that re-exports them is not', () => {
  const directory = resolve(import.meta.dirname, 'dist'), modules = readdirSync(directory).filter(name => name.endsWith('.js'))
    .map(name => { const source = readFileSync(resolve(directory, name), 'utf8'); return { name, source, client: /^'use client';\r?\n/.test(source) }; });
  // A component needs the JSX runtime or createElement, and a hook needs React or a module of the package that has it.
  expect(modules.filter(({ source, client }) => !client && /from ['"]react(?:\/jsx-runtime)?['"]|\buse[A-Z]\w*\(/.test(source)).map(({ name }) => name)).toEqual([]);
  expect(modules.find(({ name }) => name === 'index.js')!.client).toBe(false);
  // Next.js refuses a re-export of all names in a client module.
  expect(modules.filter(({ source, client }) => client && /^export \* from/m.test(source)).map(({ name }) => name)).toEqual([]);
});

it('[SURFACE-08] the types of callbacks, refs and own fields of an entry are exported, base types and the role of a component message are not', () => {
  const fixture = resolve(import.meta.dirname, 'fixtures/public-types.tsx');
  const program = ts.createProgram([fixture], { strict: true, noEmit: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], skipLibCheck: true, isolatedModules: true });
  expect(ts.getPreEmitDiagnostics(program).map(diagnostic => `${diagnostic.file?.fileName.split('/').pop() ?? ''}:${diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1 : 0} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`)).toEqual([]);
  expect(readFileSync(fixture, 'utf8').match(/^\/\/ @ts-expect-error/gm)).toHaveLength(6);
}, 120_000);
