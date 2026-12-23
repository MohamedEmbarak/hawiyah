import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTypeahead } from '../src/internal.js';
import { checkTreeNodes, createTreeStatusReader, filterTree, getTreeCommand, getTreeFallback, getTreePress, getTreeRange, getTreeRows, getTreeSelection, getTreeTabStop, hasTreeStatus, isTreeRowAvailable, toggleTreeSelection, toggleWholeTree, type TreeItem } from '../src/tree.js';

type Node = TreeItem & { label: string; children?: readonly Node[] };
/** A tree in one line: `a(b c!(d) e-)`. An exclamation mark is a disabled node, a minus sign one that only groups. */
function tree(text: string): Node[] {
  const tokens = text.match(/[a-z]+[!-]*|[()]/g) ?? [];
  const read = (): Node[] => {
    const nodes: Node[] = [];
    for (let token = tokens.shift(); token && token !== ')'; token = tokens.shift()) {
      const id = token.replace(/[!-]/g, ''), node: Node = { id, label: id.toUpperCase(), ...(token.includes('!') && { disabled: true }), ...(token.includes('-') && { selectable: false }) };
      if (tokens[0] === '(') { tokens.shift(); node.children = read(); }
      nodes.push(node);
    }
    return nodes;
  };
  return read();
}
const ids = (text: string) => text.split(' ').filter(Boolean);
/** The boxes in one line: `a~ b+ c-` is mixed, checked and clear. */
const boxes = (nodes: readonly Node[], value: readonly string[], cascade = true) => [...getTreeSelection(nodes, value, cascade).states].map(([id, state]) => `${id}${state === 'mixed' ? '~' : state ? '+' : '-'}`).join(' ');
const valueOf = (nodes: readonly Node[], value: string, cascade = true) => getTreeSelection(nodes, ids(value), cascade).value.join(' ');
afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); });

describe('the rows', () => {
  it('[tree-async-children] are the nodes whose branches are open, and one that says that children load or failed', () => {
    const nodes: Node[] = [{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B', hasChildren: true, status: 'loading' }, { id: 'c', label: 'C', hasChildren: true }] }, { id: 'd', label: 'D', hasChildren: true, status: 'error' }, { id: 'e', label: 'E', hasChildren: true, children: [] }];
    const shown = (...expanded: string[]) => getTreeRows(nodes, expanded).map(({ node, level, parent, position, count, branch, open, status }) => `${node.id}${status ? ` ${status}` : ''} ${level} ${parent ?? '-'} ${position}/${count}${branch ? open ? ' open' : ' closed' : ''}`);
    expect(shown()).toEqual(['a 1 - 1/3 closed', 'd 1 - 2/3 closed', 'e 1 - 3/3']);
    // A branch that waits for its children has a row of its own below it; one that nobody has asked for yet has none.
    expect(shown('a', 'b', 'c', 'd', 'e')).toEqual(['a 1 - 1/3 open', 'b 2 a 1/2 open', 'b loading 3 b 0/0', 'c 2 a 2/2 open', 'd 1 - 2/3 open', 'd error 2 d 0/0', 'e 1 - 3/3']);
    const rows = getTreeRows(nodes, ['a', 'b', 'd']); expect(new Set(rows.map(row => row.key)).size).toBe(rows.length); expect(rows.map(isTreeRowAvailable)).toEqual([true, true, false, true, true, true, true]);
    expect(rows.map(row => getTreePress(row, true))).toEqual(['check', 'check', undefined, 'check', 'check', 'retry', 'check']);
    expect([hasTreeStatus(nodes), hasTreeStatus(tree('a(b)')), hasTreeStatus([{ id: 'a', children: [{ id: 'b', hasChildren: true }] }])]).toEqual([true, false, true]);
  });
  it('[tree-node-selectable] a press opens a branch that only groups, and does nothing on such a node without children', () => {
    const rows = getTreeRows(tree('a-(b) c- d!(e) f'), []); expect(rows.map(row => getTreePress(row, false))).toEqual(['toggle', undefined, undefined, 'select']);
  });
  it('Tab enters at the row that had the focus, else at the first chosen one, else at the first', () => {
    const rows = getTreeRows(tree('a! b(c d) e'), ['b']), stop = (focused?: string, ...chosen: string[]) => getTreeTabStop(rows, focused, id => chosen.includes(id));
    expect([stop('d', 'e'), stop('gone', 'e', 'd'), stop(undefined, 'a'), stop('a')]).toEqual(['d', 'd', 'b', 'b']); expect(getTreeTabStop(getTreeRows(tree('a!'), []), 'a', () => true)).toBeUndefined();
  });
  it('[tree-async-children] the focus of a row that has gone goes to the nearest branch that is still there', () => {
    const before = getTreeRows(tree('a(b(c)) d'), ['a', 'b']), to = (text: string, key: string, ...open: string[]) => getTreeFallback(before, getTreeRows(tree(text), open), key);
    expect([to('a(b) d', 'c', 'a'), to('a(b(c)) d', 'c'), to('a(b!(c)) d', 'c', 'a'), to('a', 'd'), to('d', 'c')]).toEqual(['b', 'a', 'a', undefined, undefined]);
  });
  it('[tree-async-children] the message of a branch is said once when its row comes, and not one that was there at the start', () => {
    vi.useFakeTimers(); const read = createTreeStatusReader(), said = () => { vi.advanceTimersByTime(400); return [...document.querySelectorAll('body > *')].map(region => region.textContent).join(''); };
    const show = (...status: ['loading' | 'error' | undefined, 'loading' | 'error' | undefined]) => read(getTreeRows(status.map((status, index) => ({ id: String(index), hasChildren: true, status })), ['0', '1']), status => status === 'loading' ? 'Loading' : 'Failed');
    show('loading', undefined); expect(said()).toBe(''); show('loading', 'loading'); expect(said()).toBe('Loading'); vi.advanceTimersByTime(6000); show('loading', 'loading'); expect(said()).toBe('');
    show('loading', 'error'); expect(said()).toBe('Failed'); vi.advanceTimersByTime(6000); show('loading', undefined); expect(said()).toBe(''); show('loading', 'error'); expect(said()).toBe('Failed'); vi.advanceTimersByTime(6000);
  });
});

describe('the keys', () => {
  const nodes = tree('a(b(c) d!) e-(f) g!(h) i'), key = (at: string, press: string, { open = 'a b', multiple = false, direction = 'ltr' as 'ltr' | 'rtl', code = '' } = {}) => {
    const rows = getTreeRows(nodes, ids(open)), [name, ...held] = press.split('+').reverse(), command = getTreeCommand({ key: name === 'Space' ? ' ' : name!, code, altKey: held.includes('Alt'), ctrlKey: held.includes('Ctrl'), metaKey: held.includes('Meta'), shiftKey: held.includes('Shift'), isComposing: held.includes('IME') }, { rows, index: rows.findIndex(row => row.key === at), direction, multiple, typeahead: createTypeahead(), getText: row => row.node.id.toUpperCase() });
    return command && ('key' in command ? `${command.type} ${command.key}` : command.type);
  };
  it('move through the rows in view and stop at the ends', () => {
    expect(['ArrowDown', 'ArrowUp', 'Home', 'End'].map(name => key('b', name))).toEqual(['focus c', 'focus a', 'focus a', 'focus i']); expect([key('c', 'ArrowDown'), key('e', 'ArrowDown'), key('i', 'ArrowDown'), key('a', 'ArrowUp'), key('i', 'End')]).toEqual(['focus e', 'focus i', 'none', 'none', 'none']);
  });
  it('open, enter, close and leave a branch, in both directions of the text', () => {
    for (const [direction, forward, back] of [['ltr', 'ArrowRight', 'ArrowLeft'], ['rtl', 'ArrowLeft', 'ArrowRight']] as const) {
      expect(['a', 'b', 'c', 'e', 'i'].map(at => key(at, forward, { direction })), direction).toEqual(['focus b', 'focus c', 'none', 'toggle', 'none']); expect(['a', 'b', 'c', 'e', 'i'].map(at => key(at, back, { direction })), direction).toEqual(['toggle', 'toggle', 'focus b', 'none', 'none']);
    }
  });
  it('press, find by the first letter, and leave every other key to the browser', () => {
    expect([key('a', 'Enter'), key('a', 'Space'), key('a', 'Shift+Space'), key('a', 'i'), key('a', 'g'), key('a', 'x'), key('a', 'Tab'), key('a', 'Escape'), key('a', 'Ctrl+a'), key('a', 'Alt+ArrowDown'), key('a', 'Ctrl+ArrowDown'), key('a', 'IME+ArrowDown'), key('g', 'ArrowDown'), key('nobody', 'ArrowDown')])
      .toEqual(['press', 'press', 'press', 'focus i', undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
  });
  it('[tree-multiple-selection] with Shift the arrows take a row along and Space takes a range, and Control or Command and A take all', () => {
    const multiple = true; expect([key('b', 'Shift+ArrowDown', { multiple }), key('c', 'Shift+ArrowDown', { multiple }), key('b', 'Shift+End', { multiple }), key('i', 'Shift+ArrowDown', { multiple }), key('b', 'Shift+Space', { multiple }), key('b', 'Space', { multiple })]).toEqual(['extend c', 'focus e', 'focus i', 'none', 'range', 'press']);
    expect([key('b', 'Ctrl+a', { multiple }), key('b', 'Meta+A', { multiple }), key('b', 'Ctrl+ش', { multiple, code: 'KeyA' }), key('b', 'Ctrl+q', { multiple, code: 'KeyA' }), key('b', 'Ctrl+a', { multiple, code: 'KeyQ' }), key('b', 'Ctrl+Shift+a', { multiple })]).toEqual(['all', 'all', 'all', undefined, 'all', undefined]);
  });
  it('[tree-multiple-selection] a range goes from the last row that a press changed to the one in focus, in both directions', () => {
    const rows = getTreeRows(nodes, ids('a b')); expect(getTreeRange(rows, 'b', 'i')).toEqual(['b', 'c', 'i']); expect(getTreeRange(rows, 'i', 'a')).toEqual(['a', 'b', 'c', 'i']); expect(getTreeRange(rows, undefined, 'c')).toEqual(['c']); expect(getTreeRange(rows, 'gone', 'c')).toEqual(['c']);
  });
});

describe('[tree-multiple-selection] the boxes', () => {
  it.each([
    ['a branch follows its nodes', 'a(b c(d e)) f', 'd', 'a~ b- c~ d+ e- f-', 'd'],
    ['it is checked when all of them are', 'a(b c(d e)) f', 'd e', 'a~ b- c+ d+ e+ f-', 'c d e'],
    ['up to the top', 'a(b c(d e)) f', 'e d b', 'a+ b+ c+ d+ e+ f-', 'a b c d e'],
    ['a branch alone stands for all of it', 'a(b c(d e)) f', 'a', 'a+ b+ c+ d+ e+ f-', 'a b c d e'],
    ['but not beside one of its nodes', 'a(b c(d e)) f', 'a b', 'a~ b+ c- d- e- f-', 'b'],
    ['a disabled node keeps its state and does not count', 'a(b c!)', 'b', 'a+ b+ c-', 'a b'],
    ['neither when it is checked', 'a(b c!)', 'c', 'a- b- c+', 'c'],
    ['a branch alone does not reach it', 'a(b c!)', 'a', 'a+ b+ c-', 'a b'],
    ['a disabled branch stands for itself only', 'a(b!(c) d)', 'b', 'a- b+ c- d-', 'b'],
    ['what is below it follows no branch above', 'a(b!(c) d)', 'a', 'a+ b- c- d+', 'a d'],
    ['a branch without an available node is its own', 'a(b! c!) d', 'a b', 'a+ b+ c- d-', 'a b'],
    ['a node that only groups has no box and is no value', 'a(b-(c d) e)', 'b c d', 'a~ c+ d+ e-', 'c d'],
    ['and hands the check on', 'a(b-(c d) e)', 'a', 'a+ c+ d+ e+', 'a c d e'],
    ['an id from elsewhere stays, after the others', 'a(b) c', 'x c y', 'a- b- c+', 'c x y'],
  ])('%s', (_, text, value, shown, normal) => { const nodes = tree(text); expect(boxes(nodes, ids(value))).toBe(shown); expect(valueOf(nodes, value)).toBe(normal); expect(valueOf(nodes, normal)).toBe(normal); });

  it('without a cascade each node is by itself', () => { const nodes = tree('a(b c-(d))'); expect(boxes(nodes, ids('d a c'), false)).toBe('a+ b- d+'); expect(valueOf(nodes, 'd x a c', false)).toBe('a d x'); });

  it('a press checks a branch until all of it is checked, and clears it then', () => {
    const nodes = tree('a(b c(d e!)) f'), press = (value: string, id: string, cascade = true) => toggleTreeSelection(nodes, ids(value), id, cascade).join(' ');
    expect([press('', 'a'), press('b', 'a'), press('a b c d', 'a'), press('a b c d', 'd'), press('a', 'b'), press('d x', 'c'), press('e', 'c'), press('c d e', 'c')]).toEqual(['a b c d', 'a b c d', '', 'b', 'c d', 'x', 'c d e', 'e']);
    expect([press('', 'a', false), press('a b', 'a', false), press('d', 'c', false)]).toEqual(['a', 'b', 'c d']);
    // Nothing changes on a disabled node, on one that only groups, and on one that is not there.
    const held = ['b', 'a']; expect(toggleTreeSelection(nodes, held, 'e', true)).toBe(held); expect(toggleTreeSelection(tree('a-(b)'), held, 'a', true)).toBe(held); expect(toggleTreeSelection(nodes, held, 'nobody', true)).toBe(held);
  });
  it('a range is checked, never cleared, and the whole tree is checked or cleared', () => {
    const nodes = tree('a(b c!(d)) e-(f) g!'), held = ids('a b'); expect(checkTreeNodes(nodes, ids('g'), ['b', 'f', 'g', 'c'], true)).toEqual(ids('a b f g')); expect(checkTreeNodes(nodes, held, ['a', 'b'], true)).toBe(held); expect(checkTreeNodes(nodes, held, [], true)).toBe(held);
    expect(toggleWholeTree(nodes, ids('x b'), true)).toEqual(ids('a b f x')); expect(toggleWholeTree(nodes, ids('a b f g x'), true)).toEqual(ids('g x')); expect(toggleWholeTree(nodes, ids('b'), false)).toEqual(ids('a b f')); expect(toggleWholeTree(nodes, ids('a b f'), false)).toEqual([]); const none: string[] = []; expect(toggleWholeTree(tree('a! b-'), none, true)).toBe(none);
  });
  it('children that are loaded later are checked with their branch', () => {
    const value = toggleTreeSelection([{ id: 'a', hasChildren: true }], [], 'a', true); expect(value).toEqual(['a']); expect(boxes(tree('a(b c)'), value)).toBe('a+ b+ c+');
  });
});

describe('[tree-filtering] the search', () => {
  const nodes: Node[] = [{ id: 'hr', label: 'People', children: [{ id: 'pay', label: 'أجور' }, { id: 'leave', label: 'Leave', children: [{ id: 'sick', label: 'Sick leave' }, { id: 'year', label: 'Annual' }] }] }, { id: 'it', label: 'Réseau', children: [{ id: 'net', label: 'Network' }] }, { id: 'legal', label: 'Legal' }];
  const show = (items: readonly Node[]): string => items.map(node => node.id + (node.children ? `(${show(node.children)})` : '')).join(' ');
  const search = (query: string) => { const { items, expanded, count } = filterTree(nodes, query); return [show(items), expanded.join(' '), count]; };
  it('keeps a node, the branches above it and what is below it, opens those branches, and counts the matches', () => {
    expect(search('sick')).toEqual(['hr(leave(sick))', 'hr leave', 1]); expect(search('leave')).toEqual(['hr(leave(sick year))', 'hr leave', 2]); expect(search('people')).toEqual(['hr(pay leave(sick year))', '', 1]); expect(search('e')).toEqual(['hr(pay leave(sick year)) it(net) legal', 'hr leave it', 6]); expect(search('nothing')).toEqual(['', '', 0]);
  });
  it('reads the words as every search of the library does', () => { expect(search('  RESEAU ')).toEqual(['it(net)', '', 1]); expect(search('اجور')).toEqual(['hr(pay)', 'hr', 1]); expect(filterTree(nodes, 'NET', node => node.id).items[0]!.id).toBe('it'); });
  it('returns the nodes themselves without a query, and where nothing is left out', () => {
    const { items, expanded, count } = filterTree(nodes, ' '); expect(items.every((node, index) => node === nodes[index])).toBe(true); expect([expanded, count]).toEqual([[], 8]); expect(filterTree(nodes, 'net').items[0]).toBe(nodes[1]);
    // A label that is no text is not searched: React passes a function.
    expect(filterTree([{ id: 'a', label: { toString: () => 'object' } }], 'object').count).toBe(0);
  });
  it('a branch is never checked for the nodes that are left of it alone, and those left out keep their state', () => {
    const { items } = filterTree(nodes, 'sick'), checked = toggleTreeSelection(items, [], 'hr', true); expect(checked).toEqual(['sick']); expect(boxes(items, checked)).toBe('hr~ pay- leave~ sick+ year-');
    expect(toggleTreeSelection(items, ['year', 'legal'], 'sick', true)).toEqual(['leave', 'sick', 'year', 'legal']); expect(toggleTreeSelection(items, ['hr'], 'sick', true)).toEqual(['pay', 'year']); expect(toggleWholeTree(items, ['pay'], true)).toEqual(['pay', 'sick']);
    // A search in the result of a search still knows all nodes.
    expect(filterTree(filterTree(nodes, 'leave').items, 'sick').items[0]!.allChildren).toBe(nodes[0]!.children);
  });
});
