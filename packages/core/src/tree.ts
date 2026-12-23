// What the trees of the four adapters share: the rows in view, what a key or a press does, and which nodes are checked.
import type { Direction } from './direction.js';
import { sameValue } from './form-reset.js';
import { getNextEnabledIndex } from './listbox.js';
import { normalizeSearch } from './search.js';
import { isTypeaheadKey, type Typeahead } from './typeahead.js';

/** What a tree reads of a node, whatever else an adapter keeps in it. */
export interface TreeItem {
  id: string;
  disabled?: boolean;
  /** False for a branch that only groups: it opens and closes, and is never part of the value. */
  selectable?: boolean;
  /** There are children, and they are not loaded yet. It counts until `children` exists. */
  hasChildren?: boolean;
  status?: 'loading' | 'error';
  /** Some of its children are left out, as `filterTree` does. */
  partial?: boolean;
  children?: readonly TreeItem[];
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
  /** Its place among its siblings, from 1, and how many there are. */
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
    if (node.status) rows.push({ key: `\0${node.id}`, node, level: level + 1, parent: node.id, position: 1, count: 1, branch: false, open: false, status: node.status });
  });
  walk(nodes, 1);
  return rows;
}

/** Whether the keyboard reaches a row and a press on it does something. The message of a branch that loads is only read. */
export const isTreeRowAvailable = ({ node, status }: TreeRow): boolean => !node.disabled && status !== 'loading';

/** What a click on a row does, and Enter and Space on it: a branch that only groups opens and closes. */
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
  if (!row || !isTreeRowAvailable(row) || event.isComposing || event.altKey) return undefined;
  if (event.ctrlKey || event.metaKey) return multiple && !event.shiftKey && isLetterA(event) ? { type: 'all' } : undefined;
  const { key } = event, none: TreeCommand = { type: 'none' }, focus = (next: TreeRow | undefined): TreeCommand => next ? { type: 'focus', key: next.key } : none;
  if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
    const next = getNextEnabledIndex(index, key, rows.map(row => ({ disabled: !isTreeRowAvailable(row) })), 'ltr', 'vertical', false);
    if (next === index) return none;
    return multiple && event.shiftKey && key.startsWith('Arrow') ? { type: 'extend', key: rows[next]!.key } : focus(rows[next]);
  }
  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    if ((key === 'ArrowRight') === (direction === 'ltr')) return !row.branch ? none : !row.open ? { type: 'toggle' } : focus(rows.find(next => next.parent === row.key && isTreeRowAvailable(next)));
    return row.open ? { type: 'toggle' } : focus(rows.find(next => next.key === row.parent && isTreeRowAvailable(next)));
  }
  if (key === ' ' && multiple && event.shiftKey) return { type: 'range' };
  if (key === 'Enter' || key === ' ') return { type: 'press' };
  if (!isTypeaheadKey(event)) return undefined;
  const found = typeahead.next(key, rows.map(getText), index, position => !isTreeRowAvailable(rows[position]!));
  return found < 0 ? undefined : focus(rows[found]);
}

/** The ids that a list of rows stands for, from the one with the key `from` to the one with the key `to`. */
export function getTreeRange(rows: readonly TreeRow[], from: string | undefined, to: string): string[] {
  const end = rows.findIndex(row => row.key === to), start = rows.findIndex(row => row.key === from);
  return rows.slice(Math.min(start < 0 ? end : start, end), Math.max(start, end) + 1).filter(row => getTreePress(row, true) === 'check').map(row => row.key);
}

/** What the boxes of the tree show, and the value that says the same. */
export interface TreeSelection {
  /** For every node that can be checked. */
  states: ReadonlyMap<string, boolean | 'mixed'>;
  /** The checked nodes in document order, branches included, and after them the ids that are not in the tree. */
  value: string[];
}

const isSelectable = (node: TreeItem) => node.selectable !== false;
const childrenOf = (node: TreeItem) => node.children ?? [];
/** The nodes that a branch speaks for: what stands below it, without a disabled node and what stands below that one. */
function covered(node: TreeItem): TreeItem[] {
  return childrenOf(node).filter(child => !child.disabled).flatMap(child => [child, ...covered(child)]);
}
/** The nodes that decide what the boxes above them show: those that can be checked and have none below them. */
const isDeciding = (node: TreeItem) => isSelectable(node) && !covered(node).some(isSelectable);
const allNodes = (nodes: readonly TreeItem[]): TreeItem[] => nodes.flatMap(node => [node, ...allNodes(childrenOf(node))]);

/**
 * Which nodes of `nodes` are checked when the application holds `checked`.
 *
 * With `cascade` a branch follows the available nodes below it: checked when all of them are, mixed when some are. A disabled
 * node keeps its own state and does not count. The id of a branch alone, without one from below it, stands for all of it, so
 * an application can give the branch only, and children that are loaded later are checked with it. A mixed branch is not in
 * the value. Nor is a branch whose children are partly left out, unless the value names it, because nobody has checked them.
 */
export function getTreeSelection(nodes: readonly TreeItem[], checked: readonly string[], cascade: boolean): TreeSelection {
  const held = new Set(checked), states = new Map<string, boolean | 'mixed'>();
  const visit = (node: TreeItem, whole: boolean) => {
    const below = cascade ? covered(node).filter(isSelectable) : [];
    const all = whole || (isSelectable(node) && held.has(node.id) && !below.some(({ id }) => held.has(id)));
    // Its own box stands before those below it.
    if (isSelectable(node)) states.set(node.id, all || held.has(node.id));
    for (const child of childrenOf(node)) visit(child, cascade && !child.disabled && all && below.length > 0);
    if (!below.length || node.disabled || !isSelectable(node)) return;
    const deciding = below.filter(isDeciding), some = deciding.some(({ id }) => states.get(id)), every = deciding.every(({ id }) => states.get(id));
    states.set(node.id, every && (!node.partial || all || held.has(node.id)) ? true : some ? 'mixed' : false);
  };
  nodes.forEach(node => visit(node, false));
  const known = new Set(allNodes(nodes).map(({ id }) => id));
  return { states, value: [...[...states].flatMap(([id, state]) => state === true ? [id] : []), ...[...held].filter(id => !known.has(id))] };
}

/** Checks the nodes `ids`, or clears them, and what follows from it. A disabled node stays as it is. Returns `checked` itself
 * when nothing changes. */
function change(nodes: readonly TreeItem[], checked: readonly string[], ids: ReadonlySet<string>, on: boolean, cascade: boolean): readonly string[] {
  const before = getTreeSelection(nodes, checked, cascade), next = new Set(before.value);
  const write = (node: TreeItem) => { if (!isSelectable(node)) return; if (on) next.add(node.id); else next.delete(node.id); };
  /** Returns whether something below the node, or the node itself, was asked for. */
  const visit = (node: TreeItem): boolean => {
    const own = ids.has(node.id) && !node.disabled, below = cascade ? covered(node) : [];
    if (own) { for (const other of [node, ...below]) if (!cascade || isDeciding(other)) write(other); }
    const touched = childrenOf(node).map(visit).some(Boolean) || own;
    // The branches follow what is below them. One with children left out stays checked only while nothing below it is cleared.
    if (touched && cascade && !node.disabled) for (const other of [node, ...(own ? below : [])]) if (!isDeciding(other) && !(on && other.partial)) next.delete(other.id);
    return touched && !node.disabled;
  };
  nodes.forEach(visit);
  const { value } = getTreeSelection(nodes, [...next], cascade);
  return sameValue(value, before.value) ? checked : value;
}

/** The nodes that decide whether a press on `node` checks or clears. */
const decidedBy = (node: TreeItem, cascade: boolean) => { const below = cascade ? covered(node).filter(isDeciding) : []; return below.length ? below : [node]; };

/** The value after a press on the node `id`: it checks a branch with some of its nodes checked, and clears one with all. */
export function toggleTreeSelection(nodes: readonly TreeItem[], checked: readonly string[], id: string, cascade: boolean): readonly string[] {
  const node = allNodes(nodes).find(node => node.id === id); if (!node || node.disabled || !isSelectable(node)) return checked;
  const { states } = getTreeSelection(nodes, checked, cascade);
  return change(nodes, checked, new Set([id]), !decidedBy(node, cascade).every(({ id }) => states.get(id) === true), cascade);
}

/** The value after every node of `ids` is checked. */
export const checkTreeNodes = (nodes: readonly TreeItem[], checked: readonly string[], ids: readonly string[], cascade: boolean): readonly string[] => change(nodes, checked, new Set(ids), true, cascade);

/** The value after Control+A: every available node is checked, also in closed branches, or cleared when all of them were. */
export function toggleWholeTree(nodes: readonly TreeItem[], checked: readonly string[], cascade: boolean): readonly string[] {
  const root: TreeItem = { id: '', children: nodes }, available = cascade ? covered(root) : allNodes(nodes).filter(node => !node.disabled);
  const { states } = getTreeSelection(nodes, checked, cascade), deciding = available.filter(cascade ? isDeciding : isSelectable);
  return change(nodes, checked, new Set(available.map(({ id }) => id)), !deciding.every(({ id }) => states.get(id) === true), cascade);
}

export interface FilteredTree<T> {
  /** The nodes that match, with their branches and with everything below them. */
  items: T[];
  /** The branches to open so that every match is in view. */
  expanded: string[];
  /** How many nodes match. */
  count: number;
}

/**
 * The part of a tree that matches a search, for a SearchField above a TreeView. A node stays when it, a branch above it or a
 * node below it matches. The text is folded as in every search field of the library (normalizeSearch). Give `items` and
 * `expanded` to the tree while there is a query and your own `expanded` otherwise; an empty query returns all nodes and opens
 * nothing.
 *
 * A branch that loses some of its children is a copy with `partial: true`. A tree with `multiple` then never counts it as
 * checked as a whole, because the nodes that are left out keep their state. Children that are not loaded are not searched.
 */
export function filterTree<T extends { id: string; children?: readonly T[] }>(nodes: readonly T[], query: string, getText: (node: T) => string = node => String((node as { label?: unknown }).label ?? '')): FilteredTree<T> {
  const wanted = normalizeSearch(query), expanded: string[] = []; let count = 0;
  /** Undefined when nothing of the node stays. `inside`: a branch above it matches. */
  const visit = (node: T, inside: boolean): { node?: T; matches: boolean } => {
    const own = normalizeSearch(getText(node)).includes(wanted), place = expanded.length;
    if (own) count += 1;
    const children = node.children ?? [], found = children.map(child => visit(child, inside || own)), kept = found.flatMap(child => child.node ?? []);
    const below = found.some(child => child.matches);
    if (below && wanted) expanded.splice(place, 0, node.id);
    if (!inside && !own && !below) return { matches: false };
    return { matches: own || below, node: kept.length === children.length && kept.every((child, index) => child === children[index]) ? node : { ...node, children: kept, partial: true } };
  };
  return { items: nodes.flatMap(node => visit(node, false).node ?? []), expanded, count };
}
