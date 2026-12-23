import { afterEach, expect, it, vi } from 'vitest';
import { createTreeView, enhance, getController } from '../src/index.js';
import type { TreeViewOptions } from '../src/index.js';
import { lineOf, rowOf, testTreeView, treeOf, treeTexts } from '../../core/test/fixtures/tree-view.js';
import type { TreeGiven, TreeNodeGiven } from '../../core/test/fixtures/tree-view.js';

const ends: Array<() => void> = [];
afterEach(() => { for (const end of ends.splice(0)) end(); document.body.replaceChildren(); vi.restoreAllMocks(); });

/** The nodes in the order of the list, each with its level. */
const flat = (nodes: readonly TreeNodeGiven[], level = 1): { node: TreeNodeGiven; level: number }[] => nodes.flatMap(node => [{ node, level }, ...flat(node.children ?? [], level + 1)]);
const idOf = (row: HTMLElement) => row.dataset.hwValue!;
/** What the application writes: one item for each node, in one flat list. A second call keeps the items that are there. */
function write(list: HTMLElement, { items, all = items, multiple, value = [], expanded = [] }: TreeGiven): void {
  const there = new Map([...list.querySelectorAll<HTMLElement>('[data-hw-value]')].map(row => [idOf(row), row])), left = new Set(flat(items).map(({ node }) => node.id)); let last: HTMLElement | undefined;
  for (const { node, level } of flat(all)) {
    const row = there.get(node.id) ?? document.createElement('li'), branch = Boolean(node.children?.length || node.hasChildren || node.status);
    if (!there.delete(node.id)) {
      Object.assign(row, { className: 'hw-tree-item', innerHTML: `${node.icon ? `<span class="hw-icon" data-icon="${node.icon}" data-size="sm" aria-hidden="true"></span>` : ''}<span class="hw-tree-label" data-hw-tree-label>${node.label}</span>` });
      row.setAttribute('role', 'treeitem'); row.dataset.hwValue = node.id; if (last) last.after(row); else list.prepend(row);
      if (value.includes(node.id)) row.setAttribute(multiple ? 'aria-checked' : 'aria-selected', 'true'); if (expanded.includes(node.id)) row.setAttribute('aria-expanded', 'true');
    }
    if (branch && !row.querySelector('button')) row.insertAdjacentHTML('afterbegin', '<button type="button" class="hw-tree-toggle" data-hw-tree-toggle><span class="hw-icon" data-icon="arrow-down-01" data-size="sm" aria-hidden="true"></span></button>');
    row.setAttribute('aria-level', String(level)); row.toggleAttribute('data-hw-filtered', !left.has(node.id)); row.toggleAttribute('data-hw-has-children', Boolean(node.hasChildren));
    for (const [name, text] of [['data-hw-selectable', node.selectable === false ? 'false' : undefined], ['data-hw-status', node.status], ['aria-disabled', node.disabled ? 'true' : undefined]] as const) if (text) row.setAttribute(name, text); else row.removeAttribute(name);
    last = row;
  }
  for (const row of there.values()) row.remove();
}
const authoredTexts = `data-hw-empty-message="${treeTexts.emptyMessage}" data-hw-loading-message="${treeTexts.loadingMessage}" data-hw-error-message="${treeTexts.errorMessage}" data-hw-expand-label="${treeTexts.getExpandLabel}" data-hw-collapse-label="${treeTexts.getCollapseLabel}"`;
function setup(given: TreeGiven, attributes = '', options: TreeViewOptions = {}) {
  const form = document.createElement('form'); form.innerHTML = `<ul class="hw-tree-view" data-hw="tree-view" aria-label="${treeTexts.label}" ${authoredTexts} ${attributes}></ul>`; document.body.append(form);
  const list = form.querySelector<HTMLElement>('ul')!; write(list, given); const before = list.outerHTML, details: unknown[] = []; list.addEventListener('hw:change', event => { details.push(event.detail); });
  const controller = createTreeView(list, options); ends.push(() => controller.destroy()); return { list, before, details, controller };
}

testTreeView(async given => {
  const { multiple, cascade, name, disabled, retry } = given, values: unknown[] = [], opened: string[][] = [], retries: string[] = [];
  let current = given; const options = (): TreeViewOptions => ({ cascade: current.cascade, onValueChange: next => { values.push(next); }, onExpandedChange: next => { opened.push(next); } });
  const attributes = [multiple && 'data-hw-multiple="true"', cascade === false && 'data-hw-cascade="false"', name && `data-hw-name="${name}"`, disabled && 'aria-disabled="true"', retry && `data-hw-retry-label="${treeTexts.retryLabel}"`].filter(Boolean).join(' ');
  const { list, controller: first } = setup(given, attributes, { ...options(), ...(Array.isArray(given.value) && { value: given.value }), ...(retry && { onRetry: (id: string) => { retries.push(id); } }) }); let controller = first;
  const settled = async () => { await Promise.resolve(); await Promise.resolve(); };
  return {
    tree: list, values, opened, retries, run: async step => { step(); await settled(); },
    update: async next => {
      current = { ...current, ...next };
      // The way of selecting is read at the start, so the application starts the controller again.
      if ('cascade' in next) { controller.destroy(); controller = createTreeView(list, options()); ends.push(() => controller.destroy()); }
      if (next.disabled) list.setAttribute('aria-disabled', 'true');
      if (next.items) { write(list, { ...current, value: [], expanded: [] }); controller.refresh(); } if (next.expanded) controller.setExpanded(next.expanded);
      await settled();
    },
  };
});

it('[tree-multiple-selection] the controller reads the checked items, reports lists, and gives the markup back', () => {
  const changed = vi.fn(), { list, controller, details, before } = setup({ items: treeOf('a(b c) d'), multiple: true, value: ['b'], expanded: ['a'] }, 'data-hw-multiple="true" data-hw-name="pages"', { onValueChange: changed }), sent = () => new FormData(list.closest('form')!).getAll('pages');
  expect([controller.value, controller.expanded, lineOf(list), sent()]).toEqual([['b'], ['a'], 'a~ b+ c- d-', ['b']]);
  controller.select('c'); expect(details).toEqual([{ value: ['a', 'b', 'c'] }]); expect(changed.mock.calls).toEqual([[['a', 'b', 'c']]]); expect(sent()).toEqual(['a', 'b', 'c']); (controller.value as string[]).push('x'); expect(controller.value).toEqual(['a', 'b', 'c']);
  controller.destroy(); controller.select('d'); controller.setExpanded([]); controller.refresh(); expect(list.outerHTML).toBe(before); expect(details).toHaveLength(1);
  // A box in the markup is used, so that the row does not move when the script starts.
  const own = setup({ items: treeOf('a') }, 'data-hw-multiple="true"'); own.controller.destroy(); own.list.querySelector('li')!.insertAdjacentHTML('afterbegin', '<span class="hw-tree-checkbox" aria-hidden="true"></span>'); const again = createTreeView(own.list); expect(own.list.querySelectorAll('.hw-tree-checkbox')).toHaveLength(1); again.destroy(); expect(own.list.querySelectorAll('.hw-tree-checkbox')).toHaveLength(1);
  const plain = setup({ items: treeOf('a b'), value: 'b' }); expect([plain.controller.value, plain.list.querySelector('input')]).toEqual(['b', null]);
});

it('[tree-multiple-selection] a read-only tree checks nothing, whatever the reader presses', () => {
  const { list, controller, details } = setup({ items: treeOf('a(b) c'), multiple: true, value: ['b'] }, 'data-hw-multiple="true" data-hw-readonly="true"'), row = rowOf(list, 'a'); row.focus();
  for (const init of [{ key: ' ' }, { key: 'Enter' }, { key: ' ', shiftKey: true }, { key: 'a', ctrlKey: true, code: 'KeyA' }]) row.dispatchEvent(new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true })); row.click(); controller.select('c');
  expect([controller.value, details]).toEqual([['a', 'b'], []]); row.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); expect(details).toEqual([{ expanded: ['a'] }]);
});

it('[tree-async-children] refresh() reads the items that the application has added, with the state in their markup', () => {
  const { list, controller, details, before } = setup({ items: [{ id: 'a', label: 'A', hasChildren: true }], multiple: true, expanded: ['a'] }, 'data-hw-multiple="true" data-hw-name="pages"');
  rowOf(list, 'a').insertAdjacentHTML('afterend', '<li role="treeitem" data-hw-value="b" aria-level="2" aria-expanded="true" aria-checked="true"><span data-hw-tree-label class="hw-tree-label">B</span></li><li role="treeitem" data-hw-value="c" aria-level="3"><span data-hw-tree-label class="hw-tree-label">C</span></li>');
  expect(lineOf(list)).toBe('a- b+ c'); controller.refresh(); expect([lineOf(list), controller.value, controller.expanded, details]).toEqual(['a+ b+ c+', ['a', 'b', 'c'], ['a', 'b'], []]);
  expect([rowOf(list, 'c').getAttribute('aria-posinset'), rowOf(list, 'c').style.getPropertyValue('--hw-tree-depth'), new FormData(list.closest('form')!).getAll('pages')]).toEqual(['1', '2', ['a', 'b', 'c']]);
  // What it cannot read it leaves as it is.
  rowOf(list, 'c').dataset.hwValue = 'b'; expect(() => controller.refresh()).toThrow('unique'); rowOf(list, 'c').dataset.hwValue = 'c'; expect(controller.value).toEqual(['a', 'b', 'c']);
  for (const id of ['b', 'c']) rowOf(list, id).remove(); controller.destroy(); expect(list.outerHTML).toBe(before);
});

it('[tree-async-children] a list that the application writes again keeps the focus on its row, and a focus elsewhere stays there', async () => {
  const { list, controller } = setup({ items: treeOf('a(b) c'), expanded: ['a'] }), outside = document.body.appendChild(document.createElement('button'));
  rowOf(list, 'b').focus(); const rows = list.innerHTML; list.innerHTML = rows; expect(document.activeElement).toBe(document.body); controller.refresh(); expect(document.activeElement).toBe(rowOf(list, 'b'));
  rowOf(list, 'b').remove(); outside.focus(); controller.refresh(); expect(document.activeElement).toBe(outside); rowOf(list, 'c').focus(); (document.activeElement as HTMLElement).blur(); await Promise.resolve(); rowOf(list, 'c').remove(); controller.refresh(); expect(document.activeElement).toBe(document.body);
});

it('[tree-async-children] hw:change carries the id for another try, which the row offers with its text or with onRetry', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), items: TreeNodeGiven[] = [{ id: 'a', label: 'A', status: 'error' }], press = (list: HTMLElement) => list.querySelector<HTMLElement>('.hw-tree-status')!.click();
  const authored = setup({ items, expanded: ['a'] }, 'data-hw-retry-label="Once more"'); press(authored.list); expect([lineOf(authored.list), authored.details]).toEqual([`a [${treeTexts.errorMessage} Once more]`, [{ retry: 'a' }]]);
  const silent = setup({ items, expanded: ['a'] }); press(silent.list); expect(silent.details).toEqual([]); expect(warn).not.toHaveBeenCalled();
  const retried = vi.fn(), unsaid = setup({ items, expanded: ['a'] }, '', { onRetry: retried }); expect(warn.mock.calls.map(([message]) => String(message))).toEqual([expect.stringMatching(/TreeView requires "retryLabel" when onRetry is given/)]); expect(unsaid.list.querySelector('.hw-tree-retry')).toBeNull();
});

it('[tree-filtering] setExpanded opens the branches of a search with one report, and enhance() hands out the controller', () => {
  document.body.innerHTML = `<ul class="hw-tree-view" data-hw="tree-view" aria-label="Pages" data-hw-empty-message="None" data-hw-expand-label="Open {label}" data-hw-collapse-label="Close {label}"></ul>`; const list = document.querySelector<HTMLElement>('ul')!; write(list, { items: treeOf('a(b(c)) d') }); ends.push(enhance(document));
  const controller = getController(list, 'tree-view')!, details: unknown[] = []; list.addEventListener('hw:change', event => { details.push(event.detail); });
  controller.setExpanded(['a', 'b', 'a']); controller.setExpanded(['a', 'b']); expect([lineOf(list), controller.expanded, details]).toEqual(['a b c d', ['a', 'b'], [{ expanded: ['a', 'b'] }]]);
  for (const row of list.querySelectorAll('[role=treeitem]')) row.setAttribute('data-hw-filtered', ''); controller.refresh(); expect([lineOf(list), list.hasAttribute('role'), list.querySelector('.hw-tree-empty')!.textContent]).toEqual(['', false, 'None']);
});
