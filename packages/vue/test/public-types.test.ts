// @vitest-environment jsdom
// What an application can type: the members of a template ref, the slots, the fields of an entry and the lists of the events.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import ts from 'typescript';
import { h, render, type Component } from 'vue';
import { afterEach, expect, it, vi } from 'vitest';
import * as library from '@hawiyah/vue';

afterEach(() => vi.restoreAllMocks());
const control = ['element', 'focus'], overlay = ['close', 'show'];
/** The members each component passes to expose(); a component that is not listed exposes none. */
const exposed: Record<string, string[]> = {
  ...Object.fromEntries(['Button', 'Checkbox', 'DateFields', 'DatePicker', 'FileDropzone', 'FileUpload', 'IdentifierField', 'NumberField', 'PasswordField', 'PinInput', 'Radio', 'SearchField', 'Select', 'Slider', 'Switch', 'TagInput', 'TextField', 'Textarea'].map(name => [name, control])),
  ...Object.fromEntries(['Calendar', 'Card', 'CheckboxGroup', 'Collapsible', 'ConfirmationPanel', 'CopyButton', 'ErrorSummary', 'Feedback', 'FilterGroup', 'IconButton', 'Link', 'MultiSelect', 'PageHeader', 'RadioGroup', 'RangeSlider', 'Rating', 'ResultsView', 'Tabs', 'ToggleGroup', 'TreeView'].map(name => [name, control])),
  ...Object.fromEntries(['Combobox', 'Menu', 'Popover'].map(name => [name, [...overlay, ...control].sort()])), ...Object.fromEntries(['Dialog', 'Drawer', 'NavigationDrawer'].map(name => [name, ['close', 'element', 'show']])),
};
/** A value for each required prop, which is enough for every component to render. */
const values = new Map<unknown, unknown>([[Array, []], [Function, String], [Number, 1], [Object, {}], [String, 'x']]), named: Record<string, string> = { locale: 'en-GB', format: 'iban' };
/** The errors of TypeScript in a module that is written here, with the first word after `export type` or `export const` of its line. */
function errors(source: string): string[] {
  const file = resolve('packages/vue/test/types.generated.ts').replaceAll('\\', '/'), lines = source.split('\n');
  const options: ts.CompilerOptions = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], types: [], skipLibCheck: true };
  const host = ts.createCompilerHost(options), { fileExists, readFile, getSourceFile } = host;
  host.fileExists = name => name === file || fileExists(name); host.readFile = name => name === file ? source : readFile(name);
  host.getSourceFile = (name, ...rest) => name === file ? ts.createSourceFile(name, source, ts.ScriptTarget.ES2022, true) : getSourceFile(name, ...rest);
  return ts.getPreEmitDiagnostics(ts.createProgram([file], options, host)).map(({ file: found, start, messageText }) => `${lines[found && start !== undefined ? found.getLineAndCharacterOfPosition(start).line : 0]?.match(/^export (?:type|const) (\w+)/)?.[1] ?? 'module'}: ${ts.flattenDiagnosticMessageText(messageText, ' ').slice(0, 200)}`);
}
const required = (component: { props?: Record<string, { type?: unknown; required?: boolean }> }) => Object.fromEntries(Object.entries(component.props ?? {}).filter(([, prop]) => prop?.required).map(([name, prop]) => [name, named[name] ?? values.get([prop.type].flat()[0])]));

it('[SURFACE-05] the instance type of a component has every member that the component exposes', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  // createHawiyah is a function: it is no component.
  const found = Object.fromEntries(Object.entries(library).filter(([, value]) => typeof value !== 'function').flatMap(([name, component]) => {
    const node = h(component as Component, required(component as Parameters<typeof required>[0])), container = document.createElement('div'); render(node, container);
    const members = Object.keys(node.component!.exposed ?? {}).sort(); render(null, container); return members.length ? [[name, members]] : [];
  }));
  expect(found).toEqual(exposed);
  // The compiler reads the same list: a name that is not a member of the instance type is an error.
  expect(errors(`import type * as library from '@hawiyah/vue';\n${Object.entries(found).map(([name, members]) => `export type ${name} = Pick<InstanceType<typeof library.${name}>, ${(members as string[]).map(member => `'${member}'`).join(' | ')}>;`).join('\n')}\n`)).toEqual([]);
}, 120_000);

it('[SURFACE-09] no component offers a prop that means something only for another one of its family', () => {
  const has = (component: unknown, name: string) => name in (component as { props: object }).props;
  expect([has(library.Select, 'options'), has(library.Checkbox, 'indeterminate'), has(library.AppShell, 'as')]).toEqual([true, true, true]);
  expect([has(library.TextField, 'options'), has(library.Textarea, 'options'), has(library.Radio, 'indeterminate'), has(library.Switch, 'indeterminate'), has(library.PageHeader, 'as')]).toEqual([false, false, false, false, false]);
});

// The API table of a component page is written from the declaration. The reader of the guide follows a wrapper type through
// its first type argument; an intersection written in place at the export would leave the page without a table.
it('[SURFACE-12] the guide reads the props of every component from its declaration', async () => {
  const { vueMembers } = await import('../../../guide/scripts/api-tables/declarations-vue.mjs');
  const entry = resolve('packages/vue/dist/index.d.ts'), program = ts.createProgram([entry], { strict: true, noEmit: true, skipLibCheck: true, types: [], target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler });
  const checker = program.getTypeChecker(), entrySymbol = checker.getSymbolAtLocation(program.getSourceFile(entry)!)!;
  const context = { ts, program, checker, modules: { vue: { exports: new Map(checker.getExportsOfModule(entrySymbol).map(item => [item.name, item])) } } };
  // createHawiyah is the plugin of the application, not a component.
  const { createHawiyah, ...components } = library; expect(createHawiyah).toBeTypeOf('function');
  const read = Object.fromEntries(Object.keys(components).map(name => { const { problems, members } = vueMembers(context, name) as { problems?: string[]; members: { name: string; kind: string }[] }; return [name, problems?.length ? problems : members.filter(member => member.kind === 'prop').map(member => member.name).sort()]; }));
  // The listener of a declared event is in the table as the event.
  const props = ({ props = {}, emits = {} }: { props?: object; emits?: object | string[] }) => { const listeners = (Array.isArray(emits) ? emits : Object.keys(emits)).map((event: string) => `on${event[0]!.toUpperCase()}${event.slice(1)}`); return Object.keys(props).filter(prop => !listeners.includes(prop)).sort(); };
  expect(read).toEqual(Object.fromEntries(Object.entries(components).map(([name, component]) => [name, props(component as Parameters<typeof props>[0])])));
}, 120_000);

/** Hands its slots on as a whole, so it declares those of the component that draws them. */
const handedOn: Record<string, string> = { Drawer: 'Dialog' };
it('[SURFACE-13] a component declares every slot that it draws and no other, so a template knows their names', () => {
  const source = (name: string) => String((library as unknown as Record<string, { setup?: unknown }>)[handedOn[name] ?? name]!.setup ?? '');
  // The frame of a field (field.ts) draws the text of a choice from the default slot, which the component hands to it.
  const drawnBy = (setup: string) => [...[...setup.matchAll(/\bslots(?:\.(\w+)|\[`(cell-)\$\{)/g)].map(([, slot, cell]) => cell ? '`cell-${string}`' : `'${slot}'`), ...setup.includes('choice: true') ? [`'default'`] : []];
  const drawn = Object.keys(library).map(name => [name, [...new Set(drawnBy(source(name)))]] as const).filter(([, names]) => names.length);
  expect(drawn.length).toBeGreaterThan(50);
  // Without the option a component accepts every name.
  expect(errors(`import type * as library from '@hawiyah/vue';
type Names<Slots> = string extends keyof Slots ? 'every name' : keyof Slots;
type Same<A, B> = [A] extends [B] ? [B] extends [A] ? true : A : A;
${drawn.map(([name, names]) => `export const ${name}: Same<Names<InstanceType<typeof library.${name}>['$slots']>, ${names.join(' | ')}> = true;`).join('\n')}
`)).toEqual([]);
}, 120_000);

it('[SURFACE-14] an event stands in `emits` or as a listener prop, never as both', () => {
  // Vue does not update a component for a changed listener of an event in `emits`. A component that asks the prop whether
  // a listener is bound, to show its button, would miss one that is bound or removed later.
  const both = Object.entries(library as unknown as Record<string, { emits?: object; props?: object }>).flatMap(([name, { emits, props }]) => Object.keys(emits ?? {}).filter(event => `on${event[0]!.toUpperCase()}${event.slice(1)}` in (props ?? {})).map(event => `${name}: ${event}`));
  // The rich cookie consent takes this one out (task v1-rich-portal).
  expect(both.filter(entry => entry !== 'CookieConsent: preferences')).toEqual([]);
});

it('[SURFACE-06][SURFACE-11] a strict template takes a list event into a list the application may change, the native attributes that reach a control, and the own fields of an entry in a slot and a function, or any field of an empty list; a template ref calls the exposed methods', () => {
  const cli = createRequire(import.meta.url).resolve('vue-tsc/bin/vue-tsc.js');
  let report = ''; try { execFileSync(process.execPath, [cli, '--noEmit', '--pretty', 'false', '-p', resolve('packages/vue/test/fixtures/public-types/tsconfig.json')], { encoding: 'utf8' }); } catch (error) { report = String((error as { stdout?: string }).stdout ?? error); }
  expect(report).toBe('');
}, 120_000);
