// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { NgtscProgram } from '@angular/compiler-cli';
import ts from 'typescript';
import { expect, it } from 'vitest';

it('[angular-provider-types] what provideHawiyah can give is no longer required in an application template, and the rest is', () => {
  const fixture = fileURLToPath(new URL('./fixtures/required-locale.ts', import.meta.url));
  const options = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'], skipLibCheck: true, experimentalDecorators: true, types: [], strictTemplates: true };
  const program = new NgtscProgram([fixture], options, ts.createCompilerHost(options));
  const text = (diagnostic: ts.Diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ').split('.')[0];
  // The fixture type-checks as TypeScript and resolves the built package: the only findings are those of the second template.
  expect([...program.getTsOptionDiagnostics(), ...program.getTsSyntacticDiagnostics(), ...program.getTsSemanticDiagnostics()].map(text)).toEqual([]);
  // The two fixture components share one import list; an unused import (NG8113) is not the subject here.
  expect(program.getNgSemanticDiagnostics().filter(diagnostic => Math.abs(diagnostic.code) % 10000 !== 8113).map(text)).toEqual([
    `Type '(count: number) => string' is not assignable to type 'string | ((tag: string) => string) | undefined'`,
    `Required input 'invalidMessage' from component HwDatePickerComponent must be specified`,
    `Required inputs 'incompleteMessage', 'invalidMessage' from component HwDateFieldsComponent must be specified`,
    `Required input 'emptyMessage' from component HwDataTableComponent must be specified`,
    `Required input 'title' from component HwDialogComponent must be specified`,
  ]);
}, 120_000);
