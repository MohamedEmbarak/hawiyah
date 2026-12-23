// What the trees of the four adapters share: the rows in view, what a key or a press does, and which nodes are checked.
import { announce } from './announce.js';
import type { Direction } from './direction.js';
import { sameValue } from './form-reset.js';
import { getNextEnabledIndex } from './listbox.js';
import { normalizeSearch } from './search.js';
import { isTypeaheadKey, type Typeahead } from './typeahead.js';

/** What a tree reads of a node, whatever else an adapter keeps in it. */
export interface TreeItem {
  id: string;
  disabled?: boolean;
  /** False for a node that only groups: it opens and closes, and is never part of the value. */
  selectable?: boolean;
  /** There are children, and they are not loaded yet. It counts until `children` exists. */
  hasChildren?: boolean;
  status?: 'loading' | 'error';
  children?: readonly TreeItem[];
  /** Every child, where `children` holds only those that a search has left, as `filterTree` writes it. */
  allChildren?: readonly TreeItem[];
}

/** A line of the tree: a node, or the one under an open branch that says that its children load or could not be loaded. */
export interface TreeRow<T extends TreeItem = TreeItem> {
  /** Its name among the rows. For a node its id. */
  key: string;
  /** The node, or the branch whose children are missing. */
  node: T;
  level: number;
  /** The key of the branch above. */
  parent?: string;
  /** Its place among its siblings, from 1, and how many there are. A row with a `status` is none of them. */
  position: number;
  count: number;
  /** Whether it opens and closes, and whether it is open. */
  branch: boolean;
  open: boolean;
  /** Only the row that stands for missing children has one. */
  status?: 'loading' | 'error';
}

/** Whether a node has a toggle: it has children, or some that load or can be loaded. */
export const isTreeBranch = (node: TreeItem): boolean => Boolean(node.status || (node.children ? node.children.length : node.hasChildren));

/** The rows in view, from top to bottom: every node whose branches above it are all open. */
export function getTreeRows<T extends TreeItem>(nodes: readonly T[], expanded: readonly string[]): TreeRow<T>[] {
  const rows: TreeRow<T>[] = [], open = new Set(expanded);
  const walk = (children: readonly T[], level: number, parent?: string) => children.forEach((node, index) => {
    const branch = isTreeBranch(node), row: TreeRow<T> = { key: node.id, node, level, parent, position: index + 1, count: children.length, branch, open: branch && open.has(node.id) };
    rows.push(row);
    if (!row.open) return;
    walk((node.children ?? []) as readonly T[], level + 1, node.id);
    if (node.status) rows.push({ key: `${node.status}\0${node.id}`, node, level: level + 1, parent: node.id, position: 0, count: 0, branch: false, open: false, status: node.status });
  });
  walk(nodes, 1);
  return rows;
}

/** Whether the keyboard reaches a row and a press on it does something. The message of a branch that loads is only read. */
export const isTreeRowAvailable = ({ node, status }: TreeRow): boolean => status ? status === 'error' : !node.disabled;

/** What a click on a row does, and Enter and Space on it: a node that only groups opens and closes. */
export function getTreePress(row: TreeRow, multiple: boolean): 'select' | 'check' | 'toggle' | 'retry' | undefined {
  if (!isTreeRowAvailable(row)) return undefined;
  if (row.status) return 'retry';
  if (row.node.selectable === false) return row.branch ? 'toggle' : undefined;
  return multiple ? 'check' : 'select';
}

/** The row where Tab enters the tree: the one that had the focus last, else the first chosen one, else the first. */
export function getTreeTabStop(rows: readonly TreeRow[], focused: string | undefined, isChosen: (id: string) => boolean): string | undefined {
  const available = rows.filter(isTreeRowAvailable);
  return (available.find(row => row.key === focused) ?? available.find(row => !row.status && isChosen(row.node.id)) ?? available[0])?.key;
}

/** Where the focus goes when its row is gone: to the nearest branch above it that is still there. */
export function getTreeFallback(before: readonly TreeRow[], after: readonly TreeRow[], key: string): string | undefined {
  const parents = new Map(before.map(row => [row.key, row.parent])), there = new Set(after.filter(isTreeRowAvailable).map(row => row.key));
  let branch = parents.get(key);
  while (branch !== undefined && !there.has(branch)) branch = parents.get(branch);
  return branch;
}

/** Whether a tree needs the texts for children that load or could not be loaded. */
export const hasTreeStatus = (nodes: readonly TreeItem[]): boolean => nodes.some(node => Boolean(node.hasChildren || node.status) || hasTreeStatus(node.children ?? []));

/** Says the message of a branch that loads, or could not be loaded, once: when its row comes into view, and not for one that
 * was there at the first call. Call it after every change of the rows. */
export function createTreeStatusReader(): (rows: readonly TreeRow[], getMessage: (status: 'loading' | 'error') => string | undefined) => void {
  let known: Set<string> | undefined;
  return (rows, getMessage) => {
    const present = rows.filter(row => row.status);
    for (const { key, status } of present) if (known && !known.has(key)) announce(getMessage(status!) ?? '');
    known = new Set(present.map(row => row.key));
  };
}

/** `focus` goes to a row; `extend` goes there and checks or clears it; `toggle` opens or closes the row in focus; `press` is
 * a click on it; `range` checks every row from the last one that a press changed; `all` checks the whole tree or clears it. A
 * `none` belongs to the tree and changes nothing. */
export type TreeCommand = { type: 'focus' | 'extend'; key: string } | { type: 'toggle' | 'press' | 'range' | 'all' | 'none' };
export interface TreeKeyOptions {
  rows: readonly TreeRow[];
  /** The row in focus. */
  index: number;
  direction: Direction;
  multiple: boolean;
  typeahead: Typeahead;
  /** The visible words of a row. */
  getText(row: TreeRow): string;
}

/** Control+A is the key with this letter on it, also where the keyboard writes an Arabic letter with it. */
const isLetterA = (event: { key: string; code?: string }) => /^[a-z]$/i.test(event.key) ? event.key.toLowerCase() === 'a' : event.code === 'KeyA';

/** What a key does in the tree. Undefined for a key that is not the tree's: its default action stays. */
export function getTreeCommand(event: Pick<KeyboardEvent, 'key' | 'code' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'isComposing'>, { rows, index, direction, multiple, typeahead, getText }: TreeKeyOptions): TreeCommand | undefined {
  const row = rows[index];
  if (!row || event.isComposing || event.altKey) return undefined;
  if (event.ctrlKey || event.metaKey) return multiple && !event.shiftKey && isLetterA(event) ? { type: 'all' } : undefined;
  // From a row that became unavailable while it had the focus, the keys still lead away.
  const { key } = event, available = isTreeRowAvailable(row), none: TreeCommand = { type: 'none' }, focus = (next: TreeRow | undefined): TreeCommand => next ? { type: 'focus', key: next.key } : none;
  if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
    const next = getNextEnabledIndex(index, key, rows.map(row => ({ disabled: !isTreeRowAvailable(row) })), 'ltr', 'vertical', false);
    if (next === index) return none;
    return multiple && event.shiftKey && key.startsWith('Arrow') && getTreePress(rows[next]!, true) === 'check' ? { type: 'extend', key: rows[next]!.key } : focus(rows[next]);
  }
  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    if ((key === 'ArrowRight') === (direction === 'ltr')) return !row.branch ? none : row.open ? focus(rows.find(next => next.parent === row.key && isTreeRowAvailable(next))) : { type: available ? 'toggle' : 'none' };
    return row.open && available ? { type: 'toggle' } : focus(rows.find(next => next.key === row.parent && isTreeRowAvailable(next)));
  }
  if (key === ' ' && multiple && event.shiftKey) return { type: 'range' };
  if (key === 'Enter' || key === ' ') return { type: 'press' };
  if (!isTypeaheadKey(event)) return undefined;
  const found = typeahead.next(key, rows.map(getText), index, position => !isTreeRowAvailable(rows[position]!));
  return found < 0 ? undefined : focus(rows[found]);
}

/** The nodes that can be checked from the row `from`, the last one that a press changed, to the row `to`. */
export function getTreeRange(rows: readonly TreeRow[], from: string | undefined, to: string): string[] {
  const end = rows.findIndex(row => row.key === to), start = rows.findIndex(row => row.key === from), first = start < 0 ? end : Math.min(start, end);
  return rows.slice(first, Math.max(start, end) + 1).filter(row => getTreePress(row, true) === 'check').map(row => row.key);
}

/** What the boxes of the tree show, and the value that says the same. */
export interface TreeSelection {
  /** For every node that can be checked. */
  states: ReadonlyMap<string, boolean | 'mixed'>;
  /** The checked nodes in document order, branches included, and after them the ids that are not in the tree. */
  value: string[];
  /** The branches whose box follows from the nodes below them. */
  branches: ReadonlySet<string>;
}
const isSelectable = (node: TreeItem) => node.selectable !== false;
const shownChildren = (node: TreeItem) => node.children ?? [];
const everyChild = (node: TreeItem) => node.allChildren ?? node.children ?? [];

/**
 * Which nodes are checked when the application holds `checked`.
 *
 * With `cascade` a branch follows the available nodes below it, also those that a search has left out: checked when all of
 * them are, mixed when some are. A disabled node keeps its own state, and neither it nor what stands below it counts for the
 * branches above. A mixed branch is not in the value. The id of a branch without one from below it stands for all of it, so
 * an application can give the branch alone, and children that are loaded later are checked with it.
 */
export function getTreeSelection(nodes: readonly TreeItem[], checked: readonly string[], cascade: boolean): TreeSelection {
  const held = new Set(checked), known = new Set<string>(), states = new Map<string, boolean | 'mixed'>(), branches = new Set<string>();
  // Of the available nodes below a node: whether one can be checked, and whether the application holds one.
  const below = new Map<TreeItem, { some: boolean; held: boolean }>();
  const look = (node: TreeItem) => {
    const found = { some: false, held: false }; below.set(node, found);
    for (const child of everyChild(node)) {
      const inner = look(child), own = isSelectable(child); if (child.disabled) continue;
      found.some ||= own || inner.some; found.held ||= (own && held.has(child.id)) || inner.held;
    }
    return found;
  };
  /** `whole`: a branch above it stands for it. Returns whether some, and whether all, of the nodes that decide are checked. */
  const visit = (node: TreeItem, whole: boolean): [some: boolean, every: boolean] => {
    const own = isSelectable(node), inner = below.get(node)!, follows = cascade && inner.some && !node.disabled, on = whole || (own && held.has(node.id));
    known.add(node.id); if (own) states.set(node.id, on);
    let some = false, every = true;
    for (const child of everyChild(node)) {
      const [one, all] = visit(child, on && follows && !inner.held && !child.disabled);
      if (!child.disabled) { some ||= one; every &&= all; }
    }
    if (own && !follows) return [on, on];
    if (own) { branches.add(node.id); states.set(node.id, every || (some && 'mixed')); }
    return [some, every];
  };
  nodes.forEach(node => { look(node); visit(node, false); });
  return { states, branches, value: [...[...states].filter(([, state]) => state === true).map(([id]) => id), ...[...held].filter(id => !known.has(id))] };
}

/** The value after `targets` are checked, or cleared when nothing says `on` and all of them are checked. It is `checked`
 * itself when nothing changes, so that nothing is reported. */
function write(nodes: readonly TreeItem[], checked: readonly string[], targets: readonly TreeItem[], cascade: boolean, on?: boolean): readonly string[] {
  const { states, value, branches } = getTreeSelection(nodes, checked, cascade);
  /** The nodes that a press on `node` changes: itself, or for a branch those below it that are shown. */
  const deciding = (node: TreeItem): TreeItem[] => {
    if (!cascade) return isSelectable(node) ? [node] : [];
    if (isSelectable(node) && !branches.has(node.id)) return [node];
    const find = (children: readonly TreeItem[]) => children.filter(child => !child.disabled).flatMap(deciding), shown = find(shownChildren(node));
    return shown.length ? shown : find(everyChild(node));
  };
  const changed = targets.flatMap(deciding), checks = on ?? !changed.every(({ id }) => states.get(id) === true), next = new Set(value);
  branches.forEach(id => next.delete(id));
  for (const { id } of changed) if (checks) next.add(id); else next.delete(id);
  const after = getTreeSelection(nodes, [...next], cascade).value;
  return sameValue(after, value) ? checked : after;
}
const shownNodes = (nodes: readonly TreeItem[]): TreeItem[] => nodes.flatMap(node => [node, ...shownNodes(shownChildren(node))]);
const availableNodes = (nodes: readonly TreeItem[]): TreeItem[] => nodes.filter(node => !node.disabled).flatMap(node => [node, ...availableNodes(shownChildren(node))]);

/** The value after a press on the node `id`: it checks a branch of which some nodes are checked, and clears one with all. */
export function toggleTreeSelection(nodes: readonly TreeItem[], checked: readonly string[], id: string, cascade: boolean): readonly string[] {
  return write(nodes, checked, shownNodes(nodes).filter(node => node.id === id && !node.disabled && isSelectable(node)), cascade);
}
/** The value after every one of the nodes `ids` is checked. */
export function checkTreeNodes(nodes: readonly TreeItem[], checked: readonly string[], ids: readonly string[], cascade: boolean): readonly string[] {
  const wanted = new Set(ids);
  return write(nodes, checked, shownNodes(nodes).filter(node => wanted.has(node.id) && !node.disabled), cascade, true);
}
/** The value after Control+A: every available node is checked, also in a closed branch, or cleared when all of them were. A
 * disabled branch closes off what stands below it. */
export function toggleWholeTree(nodes: readonly TreeItem[], checked: readonly string[], cascade: boolean): readonly string[] {
  return write(nodes, checked, cascade ? nodes.filter(node => !node.disabled) : availableNodes(nodes), cascade);
}

export interface FilteredTree<T> {
  /** The nodes that match, with the branches above them and everything below them. */
  items: T[];
  /** The branches to open, so that every match is in view. */
  expanded: string[];
  /** How many nodes match. */
  count: number;
}

const labelText = (node: object): string => { const { label } = node as { label?: unknown }; return typeof label === 'string' || typeof label === 'number' ? String(label) : ''; };

/**
 * The part of a tree that matches a search, for a SearchField above a TreeView. A node stays when it, a branch above it or a
 * node below it matches. The words are folded as in every search of the library (`normalizeSearch`). Give `items` and
 * `expanded` to the tree while there is a query, and your own `expanded` otherwise: an empty query returns all nodes and
 * opens nothing. Children that are not loaded are not searched.
 *
 * A branch that loses some of its children is a copy that keeps the full list in `allChildren`. A tree with `multiple` counts
 * them, so a branch is never checked as a whole because of those that a search has left.
 */
export function filterTree<T extends { id: string; children?: readonly T[] }>(nodes: readonly T[], query: string, getText: (node: T) => string = labelText): FilteredTree<T> {
  const wanted = normalizeSearch(query), expanded: string[] = []; let count = 0;
  /** `inside`: a branch above it matches. */
  const visit = (node: T, inside: boolean): { kept?: T; matches: boolean } => {
    const own = normalizeSearch(getText(node)).includes(wanted), place = expanded.length, children = node.children ?? [];
    if (own) count += 1;
    const found = children.map(child => visit(child, inside || own)), below = found.some(child => child.matches);
    if (below && wanted) expanded.splice(place, 0, node.id);
    if (!inside && !own && !below) return { matches: false };
    const kept = found.flatMap(child => child.kept ?? []), same = kept.length === children.length && kept.every((child, index) => child === children[index]);
    return { matches: own || below, kept: same ? node : { ...node, children: kept, allChildren: (node as { allChildren?: readonly T[] }).allChildren ?? children } };
  };
  return { items: nodes.flatMap(node => visit(node, false).kept ?? []), expanded, count };
}
