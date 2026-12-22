// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { beforeAll, expect, it } from 'vitest';
import { toneIcons } from '../src/index.js';
import { groupClasses } from '../src/internal.js';

const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));
// The built stylesheet holds every rule of the package, whatever file it stands in.
const styles = (name: string) => readFileSync(path(`../../styles/dist/${name}`), 'utf8');
let program: ts.Program;
beforeAll(() => {
  program = ts.createProgram([path('./fixtures/shared-types.ts')], { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], skipLibCheck: true, verbatimModuleSyntax: true, isolatedModules: true, noUncheckedIndexedAccess: true, types: [] });
});
/** The text literals of a union type. */
function names(file: string, type: string): string[] {
  const source = program.getSourceFiles().find(entry => entry.fileName.endsWith(`/core/src/${file}`))!, checker = program.getTypeChecker();
  const found = checker.getTypeAtLocation(source.statements.find((node): node is ts.TypeAliasDeclaration => ts.isTypeAliasDeclaration(node) && node.name.text === type)!);
  return (found as ts.UnionType).types.filter(entry => entry.isStringLiteral()).map(entry => (entry as ts.StringLiteralType).value).sort();
}

it('[SHARED-TYPE-01] the shared types accept and refuse what fixtures/shared-types.ts says', () => {
  const diagnostics = ts.getPreEmitDiagnostics(program).map(diagnostic => `${diagnostic.file?.fileName.split('/').pop() ?? ''}:${diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1 : 0} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
  expect(diagnostics).toEqual([]);
}, 60_000);

it('[SHARED-TYPE-02] IconName names every icon of the stylesheet and no other: a new icon is added in packages/core/src/icons.ts', () => {
  const ruled = [...new Set([...styles('styles.css').matchAll(/\[data-icon=['"]([^'"]+)['"]\]\s*\{\s*--hw-icon-image/g)].map(match => match[1]!))].sort();
  expect(names('icons.ts', 'IconName')).toEqual(ruled);
  const { icons } = JSON.parse(styles('assets/icons/provenance.json')) as { icons: { name: string }[] };
  expect(icons.length).toBeGreaterThan(60); expect(ruled).toEqual(expect.arrayContaining(icons.map(icon => icon.name)));
});

it('[SHARED-TYPE-03] TypeScale names the sizes of the class hw-type', () => {
  const sizes = [...new Set([...styles('styles.css').matchAll(/\.hw-type\[data-scale=['"]?([^'"\]]+)['"]?\]/g)].map(match => match[1]!))].sort();
  expect(sizes).toHaveLength(14); expect(names('type-scale.ts', 'TypeScale')).toEqual(sizes);
});

it('[SHARED-TYPE-04] toneIcons names a packaged icon for each tone', () => {
  expect(toneIcons).toEqual({ info: 'information-circle', success: 'checkmark-circle-02', warning: 'alert-02', danger: 'cancel-circle', neutral: 'minus-sign-circle' });
  for (const icon of Object.values(toneIcons)) expect(existsSync(path(`../../styles/dist/assets/icons/${icon}.svg`)), icon).toBe(true);
});

it('[SHARED-TYPE-05] groupClasses names the elements that stand for several controls, and no Fieldset', () => {
  expect([...groupClasses].sort()).toEqual(['hw-calendar', 'hw-checkbox-group', 'hw-chip-group', 'hw-choice-card-group', 'hw-date-fields', 'hw-date-range-picker', 'hw-date-time-picker', 'hw-multi-select', 'hw-radio-group', 'hw-range-calendar', 'hw-range-slider', 'hw-rating', 'hw-time-picker', 'hw-toggle-group']);
  expect(groupClasses).not.toContain('hw-fieldset');
});
