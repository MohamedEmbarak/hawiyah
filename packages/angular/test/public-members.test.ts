// What an application can call and bind on the classes of the package. tests/public-surface.txt holds the names of the
// classes; this file holds their members: inputs, outputs, form hooks and the methods the README documents.
import '@angular/compiler';
import { resolve } from 'node:path';
import { NgtscProgram } from '@angular/compiler-cli';
import { reflectComponentType, type Type } from '@angular/core';
import ts from 'typescript';
import { expect, it } from 'vitest';
import * as library from '@hawiyah/angular';
import { valueControls } from './fixtures/scenarios';

const compiler = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'], skipLibCheck: true, types: [] };
const message = (diagnostic: ts.Diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ').split('.')[0]!;

/** Public members besides inputs, outputs, the interfaces of Angular Forms and the hooks of Angular. */
const methods: Record<string, string[]> = {
  HwIdSource: ['next'],
  // HW_FIELD: what a field offers to the control inside it.
  HwFieldComponent: ['descriptionIds', 'invalid', 'labelId'],
  // Every form control, and the other components that have a control or a title to focus.
  ...Object.fromEntries([...valueControls, 'HwButtonDirective', 'HwLinkDirective', 'HwIconButtonComponent', 'HwCopyButtonComponent', 'HwCardComponent', 'HwFeedbackComponent', 'HwTabsComponent', 'HwCollapsibleComponent', 'HwFilterGroupComponent',
    'HwPageHeaderComponent', 'HwResultsViewComponent', 'HwConfirmationPanelComponent', 'HwErrorSummaryComponent', 'HwDialogCloseComponent'].map(name => [name, ['focus']])),
  HwDialogComponent: ['close', 'show'], HwDrawerComponent: ['close', 'show'], HwNavigationDrawerComponent: ['close', 'show'], HwDialogRootDirective: ['close', 'show'], HwDrawerRootDirective: ['close', 'show'], HwConfirmDialogComponent: ['close', 'confirm', 'show'],
  HwPopoverComponent: ['close', 'focus', 'show', 'toggle'], HwMenuComponent: ['close', 'focus', 'show', 'toggle'], HwPortalHeaderComponent: ['close'],
};
const hooks = ['writeValue', 'registerOnChange', 'registerOnTouched', 'setDisabledState', 'validate', 'registerOnValidatorChange'];

it('[SURFACE-02] a class offers its inputs, its outputs, the form hooks and the documented methods, and no handler, element or state of its template', () => {
  const file = resolve('packages/angular/dist/types/hawiyah-angular.d.ts'), program = ts.createProgram([file], compiler), checker = program.getTypeChecker();
  const found: Record<string, string[]> = {};
  for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(file)!)!)) {
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol; if (!(target.flags & ts.SymbolFlags.Class)) continue;
    const type = (library as unknown as Record<string, Type<unknown> & { ɵdir?: { inputs: Record<string, string | string[]>; outputs: Record<string, string> } }>)[symbol.name]!;
    const component = reflectComponentType(type), bound = new Set(component ? [...component.inputs, ...component.outputs].map(entry => entry.propName) : [...Object.values(type.ɵdir?.inputs ?? {}).map(input => [input].flat()[0]!), ...Object.keys(type.ɵdir?.outputs ?? {})]);
    const own = checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(target)).filter(member => !(ts.getCombinedModifierFlags(member.valueDeclaration!) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected))).map(member => member.name);
    const rest = own.filter(name => !bound.has(name) && !hooks.includes(name) && !/^ng[A-Z]/.test(name)).sort(); if (rest.length) found[symbol.name] = rest;
  }
  expect(found).toEqual(methods);
}, 120_000);

it('[SURFACE-03] a list input takes a read-only list and reports a list the application may change; a member of the template is a compile error', () => {
  const options = { ...compiler, experimentalDecorators: true, strictTemplates: true }, fixture = resolve(import.meta.dirname, 'fixtures/public-types.ts');
  const program = new NgtscProgram([fixture], options, ts.createCompilerHost(options));
  expect([...program.getTsOptionDiagnostics(), ...program.getTsSyntacticDiagnostics()].map(message)).toEqual([]);
  expect(program.getNgSemanticDiagnostics().map(message)).toEqual([]);
  expect(program.getTsSemanticDiagnostics().map(message)).toEqual([
    `Property 'state' is protected and only accessible within class 'HwComboboxComponent' and its subclasses`,
    `Property 'input' is private and only accessible within class 'HwTextFieldComponent'`,
    `Property 'select' is protected and only accessible within class 'HwTabsComponent' and its subclasses`,
    // Members that only another class of the package uses are not in the declarations.
    `Property 'dialog' does not exist on type 'HwDialogComponent'`,
    `Property 'panelId' does not exist on type 'HwTabComponent'`,
    `Property 'triggerKey' does not exist on type 'HwMenuComponent'`,
  ]);
}, 240_000);

it('[SURFACE-10] an input with a fixed set of values takes only these, as in React and Vue', () => {
  const options = { ...compiler, experimentalDecorators: true, strictTemplates: true }, fixture = resolve(import.meta.dirname, 'fixtures/closed-sets.ts');
  const program = new NgtscProgram([fixture], options, ts.createCompilerHost(options));
  expect([...program.getTsOptionDiagnostics(), ...program.getTsSyntacticDiagnostics(), ...program.getTsSemanticDiagnostics()].map(message)).toEqual([]);
  expect(program.getNgSemanticDiagnostics().map(diagnostic => /^Type '"?(\w+)"?' is not assignable/.exec(message(diagnostic))?.[1])).toEqual(['round', 'xl', 'large', '7']);
}, 240_000);
