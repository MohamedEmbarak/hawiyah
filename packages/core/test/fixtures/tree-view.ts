// The four adapters show the same tree, so their tests share these checks. Each test file mounts its own adapter.
import { expect, it } from 'vitest';
import { filterTree } from '../../src/index.js';
import type { IconName } from '../../src/index.js';

export interface TreeNodeGiven {
  id: string; label: string; disabled?: boolean; selectable?: boolean; icon?: IconName; hasChildren?: boolean; status?: 'loading' | 'error';
  children?: readonly TreeNodeGiven[]; allChildren?: readonly TreeNodeGiven[];
}
/** What the application gives. It holds the value and the open branches, and follows every report. */
export interface TreeGiven {
  items: readonly TreeNodeGiven[];
  /** Every node, where a search has left only `items`. */
  all?: readonly TreeNodeGiven[];
  multiple?: boolean; cascade?: boolean; value?: string | readonly string[]; expanded?: readonly string[]; disabled?: boolean; name?: string;
  /** Whether the application listens to another try. */
  retry?: boolean;
}
export interface MountedTree {
  tree: HTMLElement;
  /** What the component reported. */
  values: unknown[]; opened: string[][]; retries: string[];
  /** What the application gives next. */
  update(next: Partial<TreeGiven>): Promise<void>;
  /** Runs `step` and lets the page and the adapter show what came of it. */
  run(step: () => void): Promise<void>;
}
export const treeTexts = { label: 'Sections', emptyMessage: 'No sections', loadingMessage: 'Loading', errorMessage: 'The list could not be loaded.', retryLabel: 'Try again', getExpandLabel: 'Open {label}', getCollapseLabel: 'Close {label}' };

/** A tree in one line: `a(b c!(d) e-)`. An exclamation mark is a disabled node, a minus sign one that only groups. The label is the id in capitals. */
export function treeOf(text: string): TreeNodeGiven[] {
  const tokens = text.match(/[a-z]+[!-]*|[()]/g) ?? [];
  const read = (): TreeNodeGiven[] => {
    const nodes: TreeNodeGiven[] = [];
    for (let token = tokens.shift(); token && token !== ')'; token = tokens.shift()) {
      const id = token.replace(/[!-]/g, ''), node: TreeNodeGiven = { id, label: id.toUpperCase(), ...(token.includes('!') && { disabled: true }), ...(token.includes('-') && { selectable: false }) };
      if (tokens[0] === '(') { tokens.shift(); node.children = read(); }
      nodes.push(node);
    }
    return nodes;
  };
  return read();
}

const rowsOf = (tree: HTMLElement) => [...tree.querySelectorAll<HTMLElement>('[role="treeitem"]')].filter(row => !row.hidden);
const wordsOf = (row: Element | null) => row?.querySelector('.hw-tree-label')?.textContent ?? '';
export const rowOf = (tree: HTMLElement, id: string) => rowsOf(tree).find(row => wordsOf(row) === id.toUpperCase())!;
/** The rows in view in one line: `a~ b+ c- [Loading] d* e` is a mixed, a checked and a clear box, a row that says something, a selected row and one without a state. */
export const lineOf = (tree: HTMLElement) => rowsOf(tree).map(row => {
  if (row.classList.contains('hw-tree-status')) return `[${wordsOf(row)}]`;
  const checked = row.getAttribute('aria-checked'); return `${wordsOf(row).toLowerCase()}${checked ? { true: '+', mixed: '~', false: '-' }[checked] : row.getAttribute('aria-selected') === 'true' ? '*' : ''}`;
}).join(' ');
const inFocus = () => wordsOf(document.activeElement?.closest('[role="treeitem"]') ?? null).toLowerCase();
const tabStops = (tree: HTMLElement) => [...tree.querySelectorAll<HTMLElement>('[tabindex="0"]')].map(row => wordsOf(row).toLowerCase());
const toggleOf = (row: HTMLElement) => row.querySelector<HTMLButtonElement>(':scope > button.hw-tree-toggle');
/** What the page has just said to a screen reader. */
const said = async () => { await new Promise(done => { setTimeout(done, 350); }); return document.querySelector('[data-hw-announcer][role="status"]')?.textContent ?? ''; };
/** Waits for what an earlier test has still to say, and takes it away. */
const quiet = async () => { await said(); for (const region of document.querySelectorAll('[data-hw-announcer]')) region.textContent = ''; };

/** The checks of what a tree does in every adapter. */
export function testTreeView(mount: (given: TreeGiven) => Promise<MountedTree>): void {
  const press = async ({ run }: MountedTree, key: string, init: KeyboardEventInit = {}) => { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }); await run(() => { document.activeElement!.dispatchEvent(event); }); return event; };
  const click = ({ tree, run }: MountedTree, id: string, inside = '') => run(() => { const row = rowOf(tree, id); (inside ? row.querySelector<HTMLElement>(inside)! : row).click(); });

  it('[tree-multiple-selection] every row that can be checked has a box between its toggle and its label', async () => {
    const { tree, values } = await mount({ items: treeOf('a(b c(d e!)) f- g'), multiple: true, expanded: ['a', 'c'], value: ['b'] });
    expect([tree.getAttribute('role'), tree.getAttribute('aria-multiselectable'), tree.querySelector('[aria-selected]')]).toEqual(['tree', 'true', null]); expect(lineOf(tree)).toBe('a~ b+ c- d- e- f g-'); expect(values).toEqual([]);
    for (const [id, parts] of [['a', ['hw-tree-toggle', 'hw-tree-checkbox', 'hw-tree-label']], ['b', ['hw-tree-checkbox', 'hw-tree-label']], ['f', ['hw-tree-label']]] as const) expect([...rowOf(tree, id).children].map(part => part.classList[0]), id).toEqual(parts);
    expect([...tree.querySelectorAll('.hw-tree-checkbox')].every(box => box.localName === 'span' && box.getAttribute('aria-hidden') === 'true' && !box.childNodes.length)).toBe(true);
    const single = await mount({ items: treeOf('a'), value: 'a' }); expect(lineOf(single.tree)).toBe('a*'); expect(single.tree.hasAttribute('aria-multiselectable')).toBe(false); expect(single.tree.querySelector('.hw-tree-checkbox, [aria-checked]')).toBeNull();
  });

  it('[tree-multiple-selection] a click, Space and Enter change a row with one report each, and the arrows only move', async () => {
    const mounted = await mount({ items: treeOf('a(b c) d'), multiple: true, expanded: ['a'] }), { tree, values, opened } = mounted;
    await click(mounted, 'b'); expect([values, lineOf(tree), inFocus()]).toEqual([[['b']], 'a~ b+ c- d-', 'b']);
    expect((await press(mounted, 'ArrowDown')).defaultPrevented).toBe(true); expect([values.length, inFocus()]).toEqual([1, 'c']);
    expect((await press(mounted, ' ')).defaultPrevented).toBe(true); expect([values.length, values.at(-1), lineOf(tree)]).toEqual([2, ['a', 'b', 'c'], 'a+ b+ c+ d-']);
    await press(mounted, 'Enter'); expect([values.length, values.at(-1), lineOf(tree)]).toEqual([3, ['b'], 'a~ b+ c- d-']);
    await click(mounted, 'd', '.hw-tree-checkbox'); expect([values.length, values.at(-1)]).toEqual([4, ['b', 'd']]);
    await click(mounted, 'a', '.hw-tree-toggle'); expect([values.length, opened, inFocus(), lineOf(tree)]).toEqual([4, [[]], 'a', 'a~ d+']);
  });

  it('[tree-multiple-selection] a branch is checked with what stands below it, and without cascade each row is its own', async () => {
    const mounted = await mount({ items: treeOf('a(b c!) d'), multiple: true, expanded: ['a'] }), { tree, values, update } = mounted;
    // The disabled row keeps its state, and the branch does not wait for it.
    await click(mounted, 'a'); expect([values.at(-1), lineOf(tree)]).toEqual([['a', 'b'], 'a+ b+ c- d-']); await click(mounted, 'a'); expect([values.at(-1), lineOf(tree)]).toEqual([[], 'a- b- c- d-']);
    await update({ cascade: false }); await click(mounted, 'a'); expect([values.at(-1), lineOf(tree)]).toEqual([['a'], 'a+ b- c- d-']); expect(values).toHaveLength(3);
  });

  it('[tree-multiple-selection] Shift takes rows along, and Control or Command with A takes all or clears them, one report each', async () => {
    const mounted = await mount({ items: treeOf('a b c! d e'), multiple: true }), { tree, values } = mounted;
    await click(mounted, 'a'); await press(mounted, 'ArrowDown', { shiftKey: true }); expect([inFocus(), values]).toEqual(['b', [['a'], ['a', 'b']]]); await press(mounted, 'End'); expect([inFocus(), values.length]).toEqual(['e', 2]);
    // From the last row that a press changed to the one in focus.
    await press(mounted, ' ', { shiftKey: true }); expect([values.length, values.at(-1), lineOf(tree)]).toEqual([3, ['a', 'b', 'd', 'e'], 'a+ b+ c- d+ e+']);
    expect((await press(mounted, 'a', { ctrlKey: true, code: 'KeyA' })).defaultPrevented).toBe(true); expect([values.length, values.at(-1)]).toEqual([4, []]); await press(mounted, 'a', { metaKey: true, code: 'KeyA' }); expect([values.length, values.at(-1)]).toEqual([5, ['a', 'b', 'd', 'e']]);
    await press(mounted, 'ArrowUp', { shiftKey: true }); expect([values.length, values.at(-1), inFocus()]).toEqual([6, ['a', 'b', 'e'], 'd']);
  });

  it('[tree-multiple-selection] Tab enters at the first checked row, and an id that is not in the tree stays after the others', async () => {
    const mounted = await mount({ items: treeOf('a b c'), multiple: true, value: ['x', 'c', 'b'] }), { tree, values } = mounted;
    expect([tabStops(tree), lineOf(tree), values]).toEqual([['b'], 'a- b+ c+', []]); await click(mounted, 'a'); expect(values).toEqual([['a', 'b', 'c', 'x']]);
  });

  it('[tree-multiple-selection] a disabled row, and every row of a disabled tree, keeps its state', async () => {
    const mounted = await mount({ items: treeOf('a! b'), multiple: true, value: ['a'] }), { tree, values, update } = mounted;
    await click(mounted, 'a'); expect([values, tabStops(tree)]).toEqual([[], ['b']]); await click(mounted, 'b'); await press(mounted, 'a', { ctrlKey: true, code: 'KeyA' }); expect(values).toEqual([['a', 'b'], ['a']]);
    await update({ disabled: true }); await click(mounted, 'b'); expect([values.length, tabStops(tree), tree.getAttribute('aria-disabled')]).toEqual([2, [], 'true']);
  });

  it('[tree-multiple-selection] the form has one field for each checked node, and a reset brings the first value back', async () => {
    const mounted = await mount({ items: treeOf('a(b c) d'), multiple: true, name: 'sections', value: ['b'] }), { tree, values, run, update } = mounted, form = tree.closest('form')!, sent = () => new FormData(form).getAll('sections');
    expect(sent()).toEqual(['b']); await click(mounted, 'a'); expect(sent()).toEqual(['a', 'b', 'c']); expect(tree.querySelector(':scope > :not(li)')).toBeNull(); expect(form.querySelectorAll('input:not([type="hidden"])')).toHaveLength(0);
    await run(() => form.reset()); expect([sent(), values.at(-1), values.length]).toEqual([['b'], ['b'], 2]); await update({ disabled: true }); expect(sent()).toEqual([]);
    const single = await mount({ items: treeOf('a b'), name: 'section', value: 'b' }), other = single.tree.closest('form')!; expect(new FormData(other).getAll('section')).toEqual(['b']); await click(single, 'a'); expect(new FormData(other).getAll('section')).toEqual(['a']);
  });

  it('[tree-node-selectable] a press on a node that only groups opens and closes it, and never reports a value', async () => {
    const mounted = await mount({ items: treeOf('a-(b) c-') }), { tree, values, opened } = mounted, group = () => rowOf(tree, 'a');
    expect([group().hasAttribute('aria-selected'), group().hasAttribute('aria-checked'), group().hasAttribute('aria-disabled'), toggleOf(group())!.getAttribute('aria-label')]).toEqual([false, false, false, 'Open A']);
    await click(mounted, 'a'); expect([opened, lineOf(tree), inFocus(), toggleOf(group())!.getAttribute('aria-label')]).toEqual([[['a']], 'a b c', 'a', 'Close A']);
    await press(mounted, 'Enter'); await press(mounted, ' '); expect(opened).toEqual([['a'], [], ['a']]);
    // It stays in the way of the keys, and without children a press does nothing.
    await press(mounted, 'c'); expect(inFocus()).toBe('c'); await press(mounted, 'Enter'); await click(mounted, 'c'); expect([opened.length, values]).toEqual([3, []]); await click(mounted, 'b'); expect([values, lineOf(tree)]).toEqual([['b'], 'a b* c']);
  });

  it('[tree-node-selectable] in a tree with several choices it has no box, and the branch above it counts what stands below', async () => {
    const mounted = await mount({ items: treeOf('x(a-(b c))'), multiple: true, expanded: ['x', 'a'] }), { tree, values } = mounted;
    expect(lineOf(tree)).toBe('x- a b- c-'); await click(mounted, 'b'); expect(lineOf(tree)).toBe('x~ a b+ c-'); await click(mounted, 'c'); expect([values, lineOf(tree)]).toEqual([[['b'], ['x', 'b', 'c']], 'x+ a b+ c+']);
  });

  const branch = (more: Partial<TreeNodeGiven> = { hasChildren: true }): TreeNodeGiven[] => [{ id: 'a', label: 'A', ...more }, { id: 'b', label: 'B' }], failure = `${treeTexts.errorMessage} ${treeTexts.retryLabel}`;
  it('[tree-async-children] a branch opens before its children are there, says that they load, and offers another try after an error', async () => {
    const mounted = await mount({ items: branch(), retry: true }), { tree, opened, retries, update } = mounted, row = () => rowOf(tree, 'a'), status = () => tree.querySelector<HTMLElement>('.hw-tree-status')!;
    expect([row().getAttribute('aria-expanded'), toggleOf(row())!.getAttribute('aria-label')]).toEqual(['false', 'Open A']); await mounted.run(() => row().focus()); await press(mounted, 'ArrowRight');
    expect([opened, row().getAttribute('aria-expanded'), lineOf(tree), row().hasAttribute('aria-busy')]).toEqual([[['a']], 'true', 'a b', false]);

    await update({ items: branch({ hasChildren: true, status: 'loading' }) }); expect([lineOf(tree), row().getAttribute('aria-busy')]).toEqual(['a [Loading] b', 'true']);
    expect([status().localName, status().className, status().previousElementSibling, status().getAttribute('aria-level'), status().getAttribute('aria-disabled'), status().tabIndex, status().style.getPropertyValue('--hw-tree-depth')]).toEqual(['li', 'hw-tree-item hw-tree-status', row(), '2', 'true', -1, '1']);
    expect([status().firstElementChild!.className, status().firstElementChild!.getAttribute('aria-hidden')]).toEqual(['hw-spinner', 'true']); expect(await said()).toBe('Loading'); expect(tree.querySelector('[role="status"], [aria-live]')).toBeNull();
    // The keys pass over the message.
    await press(mounted, 'ArrowDown'); expect(inFocus()).toBe('b');

    await update({ items: branch({ hasChildren: true, status: 'error' }) }); expect([lineOf(tree), row().hasAttribute('aria-busy'), status().hasAttribute('aria-disabled'), status().querySelector('.hw-spinner'), status().querySelector('.hw-tree-retry')!.textContent]).toEqual([`a [${failure}] b`, false, false, null, 'Try again']); expect(await said()).toBe(treeTexts.errorMessage);
    await press(mounted, 'ArrowUp'); expect([document.activeElement, status().tabIndex, tabStops(tree)]).toEqual([status(), 0, [failure.toLowerCase()]]);
    await press(mounted, 'Enter'); await press(mounted, ' '); await mounted.run(() => status().click()); expect([retries, opened.length]).toEqual([['a', 'a', 'a'], 1]);

    // The row in focus goes, and the focus goes to its branch.
    await update({ items: branch({ hasChildren: true, status: 'loading' }) }); expect([lineOf(tree), inFocus(), tabStops(tree)]).toEqual(['a [Loading] b', 'a', ['a']]);
    await update({ items: branch({ children: treeOf('c d') }) }); expect([lineOf(tree), inFocus(), row().hasAttribute('aria-busy')]).toEqual(['a c d b', 'a', false]); await press(mounted, 'ArrowRight'); expect(inFocus()).toBe('c');
    await update({ items: branch() }); expect([lineOf(tree), inFocus()]).toEqual(['a b', 'a']); await update({ items: branch({}) }); expect([row().hasAttribute('aria-expanded'), toggleOf(row())?.hidden ?? true]).toEqual([false, true]);
  });

  it('[tree-async-children] without a handler the row only says what happened, and one that is there at the start is not announced', async () => {
    await quiet(); const mounted = await mount({ items: branch({ hasChildren: true, status: 'error' }), expanded: ['a'] }), { tree, retries } = mounted; expect([lineOf(tree), tree.querySelector('.hw-tree-retry')]).toEqual([`a [${treeTexts.errorMessage}] b`, null]);
    expect(await said()).toBe(''); await mounted.run(() => rowOf(tree, 'a').focus()); await press(mounted, 'ArrowDown'); await press(mounted, 'Enter'); await mounted.run(() => tree.querySelector<HTMLElement>('.hw-tree-status')!.click()); expect(retries).toEqual([]);
  });

  it('[tree-empty-message] without nodes the same list has the text and is no tree', async () => {
    const mounted = await mount({ items: [], multiple: true }), { tree, update } = mounted, seen = () => [...tree.children].filter(child => !(child as HTMLElement).hidden).map(child => `${child.localName}.${child.className} ${child.textContent}`);
    const empty = () => { expect([tree.localName, tree.getAttribute('aria-label'), tree.hasAttribute('role'), tree.hasAttribute('aria-multiselectable'), tree.querySelector('[tabindex], [role="status"], [aria-live]')]).toEqual(['ul', 'Sections', false, false, null]); expect(seen()).toEqual(['li.hw-tree-empty No sections']); };
    empty(); await update({ items: treeOf('a b') }); expect(tree.isConnected).toBe(true); expect([tree.getAttribute('role'), tree.getAttribute('aria-multiselectable'), lineOf(tree), tabStops(tree), tree.querySelector('.hw-tree-empty')]).toEqual(['tree', 'true', 'a- b-', ['a'], null]); await update({ items: [] }); empty();
  });

  it('[tree-node-content] an icon stands before the label and has no name', async () => {
    const { tree } = await mount({ items: [{ ...treeOf('a(b)')[0]!, icon: 'home-01' }], multiple: true }), icon = rowOf(tree, 'a').querySelector(':scope > .hw-icon')!;
    expect([icon.getAttribute('data-icon'), icon.getAttribute('data-size'), icon.getAttribute('aria-hidden'), icon.previousElementSibling!.className, icon.nextElementSibling!.className]).toEqual(['home-01', 'sm', 'true', 'hw-tree-checkbox', 'hw-tree-label']);
  });

  it('[tree-filtering] a search opens the branches of a match and leaves out the rest, whose checks stay in the value', async () => {
    const all = treeOf('a(b c(d e)) f'), mounted = await mount({ items: all, all, multiple: true, value: ['d', 'f'] }), { tree, values, update } = mounted; expect(lineOf(tree)).toBe('a~ f+');
    const { items, expanded, count } = filterTree(all, 'D'); await update({ items, expanded }); expect([lineOf(tree), count]).toEqual(['a~ c~ d+', 1]);
    // The branch still knows its other nodes, so it is not checked because of the one that is left.
    await click(mounted, 'c'); expect([values.at(-1), lineOf(tree)]).toEqual([['f'], 'a- c- d-']); await click(mounted, 'd'); expect([values.at(-1), lineOf(tree)]).toEqual([['d', 'f'], 'a~ c~ d+']);
    await update({ items: all, expanded: ['a'] }); expect(lineOf(tree)).toBe('a~ b- c~ f+');
    // The row in focus is not among the matches: the focus stays in the tree, on the branch above it.
    await mounted.run(() => rowOf(tree, 'b').focus()); await update(filterTree(all, 'E')); expect([lineOf(tree), inFocus()]).toEqual(['a~ c~ e-', 'a']);
  });
}
