// @vitest-environment node
import { resolve } from 'node:path';
import { renderToString } from '@vue/server-renderer';
import ts from 'typescript';
import { createSSRApp, h, type Component } from 'vue';
import { afterEach, expect, it, vi } from 'vitest';
import { layoutAttributes, layoutCases } from '../../core/test/fixtures/layout-cases';
import * as library from '../src/index.js';

afterEach(() => vi.restoreAllMocks());

const server = (component: Component, props: object = {}, slot?: () => string) => renderToString(createSSRApp({ render: () => h(component, props, slot) }));
const render = async (component: Component, props: object = {}) => layoutAttributes(await server(component, props));

it.each(layoutCases.map((entry, index) => [index, entry.layout, entry] as const))('[LAYOUT-32][LAYOUT-33][LAYOUT-60] layout case %i: %s writes the same attributes as in React and Angular', async (_, name, { props, attributes, written }) => {
  expect(await render(library[name], { ...props, ...attributes })).toEqual([written]);
});

it('[LAYOUT-32] a layout is the element in `as`, and a Section is a section of its own', async () => {
  const tag = async (component: Component, as?: string) => /^<([a-z]+)/.exec(await server(component, as ? { as } : {}))![1];
  for (const as of ['div', 'section', 'article', 'header', 'footer', 'nav', 'aside', 'main', 'form', 'fieldset', 'ul', 'ol', 'dl']) {
    expect([await tag(library.Stack, as), await tag(library.GridItem, as)]).toEqual([as, as]);
  }
  expect([await tag(library.Stack), await tag(library.Section), await tag(library.Section, 'article')]).toEqual(['div', 'section', 'article']);
  // A box without a meaning of its own gets the role with the name; the role of the application stays.
  expect(await render(library.Section, { as: 'div', label: 'Summary' })).toEqual([{ class: 'hw-section', role: 'region', 'aria-label': 'Summary' }]);
  expect(await render(library.Section, { as: 'div', label: 'Summary', role: 'group' })).toEqual([{ class: 'hw-section', role: 'group', 'aria-label': 'Summary' }]);
});

it('[LAYOUT-32] the style of the application stands beside the custom properties and wins, and a free space has no content', async () => {
  expect(await server(library.Stack, { gap: 2, style: { '--hw-layout-gap': '3px', color: 'red' } })).toBe('<div class="hw-stack" style="--hw-layout-gap:3px;color:red;"></div>');
  expect(await server(library.Spacer, {}, () => 'text')).toBe('<div class="hw-spacer" style="" aria-hidden="true"></div>');
});

it('[LAYOUT-35][LAYOUT-62] reports props that cannot work together', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  await server(library.Stack, { dividers: true }); await server(library.Inline, { dividers: true, wrap: false }); await server(library.Columns, { template: 'main-aside' });
  expect(warn).not.toHaveBeenCalled();
  await server(library.Stack, { dividers: true, wrap: { md: true } }); await server(library.Inline, { dividers: true, wrap: true }); await server(library.Columns, { template: 'aside-main', columns: 3 });
  expect(warn.mock.calls.map(([message]) => String(message).split(' with ')[0])).toEqual(['Hawiyah: Stack does not wrap', 'Hawiyah: Inline does not wrap', 'Hawiyah: Columns has two columns']);
});

it('[LAYOUT-34] a bare `wrap` is true and a missing one writes nothing', async () => {
  const wrap = async (props: object) => /--hw-layout-wrap:(\w+)/.exec(await server(library.Stack, props))?.[1];
  expect([await wrap({ wrap: '' }), await wrap({ wrap: false }), await wrap({})]).toEqual(['wrap', 'nowrap', undefined]);
});

it('[LAYOUT-32] the props of each layout and the attributes of its element have types', () => {
  const fixture = resolve('packages/vue/test/fixtures/layout-types.ts');
  const program = ts.createProgram([fixture], { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], types: [], skipLibCheck: true, isolatedModules: true });
  expect(ts.getPreEmitDiagnostics(program).map(({ file, start, messageText }) => `${file && start !== undefined ? file.getLineAndCharacterOfPosition(start).line + 1 : 0} ${ts.flattenDiagnosticMessageText(messageText, ' ')}`)).toEqual([]);
}, 240_000);
