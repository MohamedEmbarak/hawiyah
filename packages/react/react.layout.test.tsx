// @vitest-environment node
import { resolve } from 'node:path';
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import ts from 'typescript';
import { afterEach, expect, it, vi } from 'vitest';
import { layoutAttributes, layoutCases } from '../core/test/fixtures/layout-cases';
import * as library from './src/index.js';

afterEach(() => vi.restoreAllMocks());

const render = (node: Parameters<typeof renderToString>[0]) => layoutAttributes(renderToString(node));

it.each(layoutCases.map((entry, index) => [index, entry.layout, entry] as const))('[LAYOUT-32][LAYOUT-33][LAYOUT-60] layout case %i: %s writes the same attributes as in Vue and Angular', (_, name, { props, attributes: { class: className, ...attributes } = {}, written }) => {
  const Layout = library[name] as ComponentType<object>;
  expect(render(<Layout {...props} {...attributes} {...(className && { className })} />)).toEqual([written]);
});

it('[LAYOUT-32] a layout is the element in `as`, and a Section is a section of its own', () => {
  const tag = (node: Parameters<typeof renderToString>[0]) => /^<([a-z]+)/.exec(renderToString(node))![1];
  for (const as of ['div', 'section', 'article', 'header', 'footer', 'nav', 'aside', 'main', 'form', 'fieldset', 'ul', 'ol', 'dl'] as const) {
    expect([tag(<library.Stack as={as} />), tag(<library.GridItem as={as} />)]).toEqual([as, as]);
  }
  expect([tag(<library.Stack />), tag(<library.Section />), tag(<library.Section as="article" />)]).toEqual(['div', 'section', 'article']);
  // A box without a meaning of its own gets the role with the name; the role of the application stays.
  expect(render(<library.Section as="div" label="Summary" />)).toEqual([{ class: 'hw-section', role: 'region', 'aria-label': 'Summary' }]);
  expect(render(<library.Section as="div" label="Summary" role="group" />)).toEqual([{ class: 'hw-section', role: 'group', 'aria-label': 'Summary' }]);
});

it('[LAYOUT-32] the style of the application stands beside the custom properties and wins', () => {
  expect(renderToString(<library.Stack gap={2} style={{ '--hw-layout-gap': '3px', color: 'red' } as object} />)).toBe('<div class="hw-stack" style="--hw-layout-gap:3px;color:red"></div>');
});

it('[LAYOUT-35][LAYOUT-62] reports props that cannot work together', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  renderToString(<><library.Stack dividers /><library.Inline dividers wrap={false} /><library.Columns template="main-aside" /></>);
  expect(warn).not.toHaveBeenCalled();
  renderToString(<><library.Stack dividers wrap={{ md: true }} /><library.Inline dividers wrap /><library.Columns template="aside-main" columns={3} /></>);
  expect(warn.mock.calls.map(([message]) => String(message).split(' with ')[0])).toEqual(['Hawiyah: Stack does not wrap', 'Hawiyah: Inline does not wrap', 'Hawiyah: Columns has two columns']);
});

it('[LAYOUT-32] `ref` and the attributes have the type of the element in `as`', () => {
  const fixture = resolve(import.meta.dirname, 'fixtures/layout-types.tsx');
  const program = ts.createProgram([fixture], { strict: true, noEmit: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], skipLibCheck: true, isolatedModules: true });
  expect(ts.getPreEmitDiagnostics(program).map(({ file, start, messageText }) => `${file && start !== undefined ? file.getLineAndCharacterOfPosition(start).line + 1 : 0} ${ts.flattenDiagnosticMessageText(messageText, ' ')}`)).toEqual([]);
}, 120_000);

it('exports the layouts as functions that React can name', () => {
  expect(createElement(library.GridItem).type).toBe(library.GridItem);
});
