import ts from 'typescript';
import { expect, it } from 'vitest';

// expectTypeOf and @ts-expect-error prove nothing at run time, and no build compiles a test file. The state-names
// tests use both for the names that are gone, so they are compiled here. Angular: renamed-inputs.test.ts.
it('[TYPE-01] the type assertions of the state-names tests hold', () => {
  const files = ['packages/react/react.state-names.test.tsx', 'packages/vue/test/state-names.test.ts', 'packages/vanilla/test/state-names.test.ts'];
  const program = ts.createProgram(files, { strict: true, noEmit: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], skipLibCheck: true, isolatedModules: true, noUncheckedIndexedAccess: true, types: ['node'] });
  const diagnostics = files.map(file => program.getSourceFile(file)!).flatMap(source => [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)]
    .map(diagnostic => `${source.fileName}:${source.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line + 1} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`));
  expect(diagnostics).toEqual([]);
}, 120_000);
