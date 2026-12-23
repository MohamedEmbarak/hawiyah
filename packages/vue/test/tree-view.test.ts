import { afterEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, shallowReactive } from 'vue';
import type { App, VNode } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { TreeView } from '../src/index.js';
import type { TreeNode } from '../src/index.js';
import { lineOf, rowOf, testTreeView, treeOf, treeTexts } from '../../core/test/fixtures/tree-view.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
const place = () => { const container = document.createElement('div'); document.body.append(container); return container; };
const show = (render: () => VNode) => { const container = place(), app = createApp({ render }); apps.push(app); app.mount(container); return container; };
const settled = async () => { await nextTick(); await nextTick(); };
/** `multiple` of a test is known at run time only. */
const tree = (props: Record<string, unknown>, slots?: Record<string, unknown>) => h(TreeView as never, { ...treeTexts, ...props }, slots as never);

testTreeView(async ({ all: _all, retry, value, ...given }) => {
  const values: unknown[] = [], opened: string[][] = [], retries: string[] = [], props = shallowReactive<Record<string, unknown>>({ expanded: [], ...given, modelValue: value ?? (given.multiple ? [] : ''), defaultValue: value });
  const container = show(() => h('form', [tree({ ...props, ...(retry && { onRetry: (id: string) => { retries.push(id); } }), 'onUpdate:modelValue': (next: unknown) => { values.push(next); props.modelValue = next; }, 'onUpdate:expanded': (next: string[]) => { opened.push(next); props.expanded = next; } })])); await settled();
  return { tree: container.querySelector<HTMLElement>('ul')!, values, opened, retries, update: async ({ all: _shown, retry: _retry, ...next }) => { Object.assign(props, next); await settled(); }, run: async step => { step(); await settled(); } };
});

it('[tree-multiple-selection] an uncontrolled tree keeps its own choice, and the focus stays where the application puts it', async () => {
  const container = show(() => h('div', [h('button', { id: 'next' }, 'Next'), tree({ multiple: true, items: treeOf('a(b c)'), defaultExpanded: ['a'], defaultValue: ['a'], 'onUpdate:modelValue': () => container.querySelector<HTMLElement>('#next')!.focus() })])), list = container.querySelector<HTMLElement>('[role=tree]')!;
  expect(lineOf(list)).toBe('a+ b+ c+'); rowOf(list, 'b').click(); await settled(); expect(lineOf(list)).toBe('a~ b- c+'); expect(document.activeElement!.id).toBe('next');
});

it('[tree-node-content] the slot item displays a node, with its place and its state, and type-ahead still reads the label', async () => {
  const seen: Record<string, unknown> = {}, item = (context: { item: TreeNode; index: number; level: number; expanded: boolean; selected: boolean }) => { const { item, ...rest } = context; seen[item.id] = rest; return h('b', `Page ${item.label}`); };
  const container = show(() => tree({ items: treeOf('a(b c) d-'), defaultExpanded: ['a'], defaultValue: 'c' }, { item })), rows = [...container.querySelectorAll<HTMLElement>('[role=treeitem]')];
  expect(seen).toEqual({ a: { index: 0, level: 1, expanded: true, selected: false }, b: { index: 0, level: 2, expanded: false, selected: false }, c: { index: 1, level: 2, expanded: false, selected: true }, d: { index: 1, level: 1, expanded: false, selected: false } });
  expect(rows.map(row => document.getElementById(row.getAttribute('aria-labelledby')!)!.innerHTML)).toEqual(['A', 'B', 'C', 'D'].map(label => `<b>Page ${label}</b>`)); expect(rows[0]!.querySelector('button')!.getAttribute('aria-label')).toBe('Close A');
  rows[0]!.focus(); rows[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', bubbles: true, cancelable: true })); await settled(); expect(document.activeElement).toBe(rows[3]);
  // A branch with some checked nodes is not selected.
  const mixed = show(() => tree({ multiple: true, items: treeOf('a(b c)'), defaultValue: ['b'] }, { item })); expect(seen['a']).toEqual({ index: 0, level: 1, expanded: false, selected: false }); expect(lineOf(mixed.querySelector<HTMLElement>('ul')!)).toBe('page a~');
});

it('[tree-async-children] the texts of children that load are asked for with the first such node, and the other try with its listener', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), missing = () => warn.mock.calls.map(([message]) => /requires "(\w+)"(?: when (.*?))?\./.exec(String(message))!.slice(1)), none = { loadingMessage: undefined, errorMessage: undefined, retryLabel: undefined };
  show(() => tree({ ...none, items: treeOf('a(b)'), onRetry: () => {} })); expect(missing()).toEqual([]); show(() => tree({ ...none, items: [{ id: 'a', label: 'A', hasChildren: true }] })); expect(missing()).toEqual([['loadingMessage', 'a node has hasChildren or status'], ['errorMessage', 'a node has hasChildren or status']]);
  warn.mockClear(); show(() => tree({ ...none, items: [{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B', status: 'error' }] }], onRetry: () => {} })); expect(missing()).toEqual([['retryLabel', 'a retry listener is bound']]);
});

it('renders boxes, a row that loads and the fields of a form on the server, and hydrates without a mismatch', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), errors = vi.spyOn(console, 'error').mockImplementation(() => {}), items = [...treeOf('a(b c)'), { id: 'd', label: 'D', icon: 'home-01', hasChildren: true, status: 'loading' }];
  for (const props of [{ multiple: true, name: 'sections', items, defaultExpanded: ['a', 'd'], defaultValue: ['b'] }, { name: 'section', items: [] }]) {
    const make = () => createSSRApp({ render: () => tree(props) }), container = place(); container.innerHTML = await renderToString(make()); const list = container.querySelector('ul')!, before = list.outerHTML, app = make(); apps.push(app); app.mount(container); await nextTick(); expect(container.querySelector('ul')).toBe(list); expect(list.outerHTML).toBe(before);
  }
  expect(lineOf(document.querySelector<HTMLElement>('[role=tree]')!)).toBe('a~ b+ c- d- [Loading]'); expect([...warn.mock.calls, ...errors.mock.calls]).toEqual([]);
});
