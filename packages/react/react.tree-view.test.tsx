import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { TreeView } from './src/index.js';
import type { TreeViewProps } from './src/index.js';
import { lineOf, rowOf, testTreeView, treeOf, treeTexts } from '../core/test/fixtures/tree-view.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: Root[] = [];
afterEach(() => { for (const root of roots.splice(0)) act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
const place = () => { const container = document.createElement('div'); document.body.append(container); return container; };
const show = (node: ReactNode) => { const container = place(), root = createRoot(container); roots.push(root); act(() => root.render(node)); return container; };
/** `multiple` of a test is known at run time only. */
const AnyTree = TreeView as unknown as (props: Record<string, unknown>) => ReactNode;

testTreeView(async ({ all: _all, retry, ...given }) => {
  const container = place(), root = createRoot(container), values: unknown[] = [], opened: string[][] = [], retries: string[] = []; roots.push(root);
  let props: Record<string, unknown> = { ...given, value: given.value ?? (given.multiple ? [] : ''), defaultValue: given.value, expanded: given.expanded ?? [] };
  const draw = () => root.render(<form><AnyTree {...treeTexts} {...props} {...(retry && { onRetry: (id: string) => { retries.push(id); } })} onValueChange={(value: unknown) => { values.push(value); props = { ...props, value }; draw(); }} onExpandedChange={(expanded: string[]) => { opened.push(expanded); props = { ...props, expanded }; draw(); }} /></form>);
  act(draw);
  return { tree: container.querySelector<HTMLElement>('ul')!, values, opened, retries, update: async ({ all: _shown, retry: _retry, ...next }) => { props = { ...props, ...next }; await act(async () => draw()); }, run: async step => { await act(async () => step()); } };
});

it('[tree-multiple-selection] an uncontrolled tree keeps its own choice, and the focus stays where the application puts it', async () => {
  const container = show(<><button id="next">Next</button><TreeView {...treeTexts} multiple items={treeOf('a(b c)')} defaultExpanded={['a']} defaultValue={['a']} onValueChange={() => container.querySelector<HTMLElement>('#next')!.focus()} /></>), tree = container.querySelector<HTMLElement>('[role=tree]')!;
  expect(lineOf(tree)).toBe('a+ b+ c+'); await act(async () => rowOf(tree, 'b').click()); expect(lineOf(tree)).toBe('a~ b- c+'); expect(document.activeElement!.id).toBe('next');
});

it('[tree-node-content] a label can be any element: its words name the row and type-ahead finds them', async () => {
  const items = [{ id: 'a', label: 'Services' }, { id: 'b', label: <><b>Per</b>mits <small>3</small></> }], container = show(<TreeView {...treeTexts} items={items} />), [first, second] = container.querySelectorAll<HTMLElement>('[role=treeitem]');
  expect(document.getElementById(second!.getAttribute('aria-labelledby')!)!.innerHTML).toBe('<b>Per</b>mits <small>3</small>'); await act(async () => first!.focus()); await act(async () => { first!.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true, cancelable: true })); }); expect(document.activeElement).toBe(second);
});

it('[tree-async-children] the texts of children that load are asked for with the first such node, and the other try with its handler', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), missing = () => warn.mock.calls.map(([message]) => /requires "(\w+)"(?: when (.*?))?\./.exec(String(message))!.slice(1)), { loadingMessage: _loading, errorMessage: _error, retryLabel: _retry, ...texts } = treeTexts;
  renderToString(<TreeView {...texts} items={treeOf('a(b)')} onRetry={() => {}} />); expect(missing()).toEqual([]); renderToString(<TreeView {...texts} items={[{ id: 'a', label: 'A', hasChildren: true }]} />); expect(missing()).toEqual([['loadingMessage', 'a node has hasChildren or status'], ['errorMessage', 'a node has hasChildren or status']]);
  warn.mockClear(); renderToString(<TreeView {...texts} items={[{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B', status: 'error' }] }]} onRetry={() => {}} />); expect(missing()).toEqual([['retryLabel', 'onRetry is given']]); warn.mockClear();
  const { emptyMessage: _empty, ...rest } = treeTexts, unsaid = place(); unsaid.innerHTML = renderToString(<TreeView {...(rest as typeof treeTexts)} items={[]} />); expect(missing()).toEqual([['emptyMessage', undefined]]); expect(unsaid.innerHTML).toBe('<ul class="hw-tree-view" aria-label="Sections"></ul>');
});

it('renders boxes, a row that loads and the fields of a form on the server, and hydrates without a mismatch', async () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {}), warnings = vi.spyOn(console, 'warn').mockImplementation(() => {}), items = [...treeOf('a(b c)'), { id: 'd', label: 'D', icon: 'home-01' as const, hasChildren: true, status: 'loading' as const }];
  for (const node of [<TreeView {...treeTexts} multiple name="sections" items={items} defaultExpanded={['a', 'd']} defaultValue={['b']} />, <TreeView {...treeTexts} name="section" items={[]} />]) {
    const container = place(); container.innerHTML = renderToString(node); const tree = container.querySelector('ul')!, before = tree.outerHTML; await act(async () => { roots.push(hydrateRoot(container, node)); }); expect(container.querySelector('ul')).toBe(tree); expect(tree.outerHTML).toBe(before);
  }
  expect(lineOf(document.querySelector<HTMLElement>('[role=tree]')!)).toBe('a~ b+ c- d- [Loading]'); expect([...errors.mock.calls, ...warnings.mock.calls]).toEqual([]);
});

// The type of the value follows `multiple`, and the text for an empty tree is asked for.
export const right: TreeViewProps[] = [{ label: 'Sections', emptyMessage: 'None', items: [], value: 'a', onValueChange: value => value.trim() }, { label: 'Sections', emptyMessage: 'None', items: [], multiple: true, cascade: false, value: ['a'] as readonly string[], onValueChange: value => { value.push('b'); } }];
// @ts-expect-error a tree with several choices holds a list.
export const single: TreeViewProps = { label: 'Sections', emptyMessage: 'None', items: [], multiple: true, value: 'a' };
// @ts-expect-error only a tree with several choices can cascade.
export const cascading: TreeViewProps = { label: 'Sections', emptyMessage: 'None', items: [], cascade: true };
// @ts-expect-error the text of an empty tree is missing.
export const silent: TreeViewProps = { label: 'Sections', items: [] };
